// room.js: the campus that everybody shares, one Durable Object. It knows who is connected, where they are, and tells each
// visitor about the people nearby. It keeps nothing: what it knows of a visitor hangs on the connection and goes with it.
//
// People who moved are collected and sent together, once per beat (SEND_MS). The beat runs only while something changes. Without it the
// object can hibernate (Cloudflare unloads it and keeps the connections); it then finds everybody again in the attachments.
import { VERSION, SEND_MS, PING, PONG, CLOSE, WHY, readMessage, cleanText } from '../../src/live_format.js';
import { giveName, orStars } from './names.js';
import { createPairs, newPair } from './pairs.js';
import { judge, newTalk, newRoomTalk } from './talk.js';

export const MAX_PEOPLE = 100;
const NEAR = 300, NEAR_MAX = 40;    // metres, and the most people that one visitor is told about
const SLOW_MS = 3000;               // online count and map dots
const RATE = 10, BURST = 20;        // messages a second from one visitor; more are ignored,
const PATIENCE = 40;                // and this many ignored ones in a row end the connection
const MOVE_MS = 1000;               // between two waves or other moves of one person
const SILENT_MS = 90000, SWEEP_MS = 60000;
const JOINS = 60;                   // new connections a minute from one address; a whole classroom can share one

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.joins = +env.JOINS_PER_MINUTE || JOINS;
    this.chat = env.CHAT !== 'off';
    this.talk = newRoomTalk();
    this.people = new Map(); // connection -> { id, seen, name, look, state, talk, pair } and, only in memory, what is in fresh()
    this.pairs = createPairs({
      find: id => { for (const e of this.people) if (e[1].id === id && e[1].name) return e; return null; },
      tell: (ws, message) => this.send(ws, JSON.stringify(message)), keep: (ws, p) => this.keep(ws, p),
    });
    this.timer = null;
    this.news = false;       // somebody came, left or moved since the last slow message
    this.lastSlow = 0;
    this.addresses = { since: 0, salt: '', count: new Map() };
    for (const ws of ctx.getWebSockets()) {
      const kept = ws.deserializeAttachment();
      if (kept) this.people.set(ws, this.fresh({ ...kept, name: orStars(kept.name) }));
    }
    this.nextId = 1 + Math.max(0, ...[...this.people.values()].map(p => p.id));
  }

  // known: id -> version of the name and look that this visitor has; null: unknown, so the next message starts from nothing.
  fresh(kept) { return { ...kept, known: null, version: 1, moved: 0, offset: null, text: '', tokens: BURST, last: 0, words: '', waved: 0 }; }
  keep(ws, { id, seen, name, look, state, talk, pair }) { ws.serializeAttachment({ id, seen, name, look, state, talk, pair }); }

  // ---- coming and going
  async fetch(request) {
    const [client, server] = Object.values(new WebSocketPair());
    const now = Date.now(), often = await this.tooOften(request.headers.get('CF-Connecting-IP'), now);
    const refusal = often ? CLOSE.tooMany : this.people.size >= MAX_PEOPLE ? CLOSE.full : 0;
    if (refusal) { // a page cannot read why a connection failed, so open it and say why
      server.accept();
      server.close(refusal);
    } else {
      this.ctx.acceptWebSocket(server);
      this.join(server, now);
      if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(now + SWEEP_MS);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  join(ws, now) {
    const p = this.fresh({ id: this.nextId++, seen: now, name: '', look: null, state: null, talk: newTalk(now), pair: newPair(now) });
    this.people.set(ws, p);
    this.keep(ws, p);
  }

  // Counts connections per address for one minute, in memory only, under a random code that is thrown away with the counts.
  async tooOften(address, now) {
    const a = this.addresses;
    if (now - a.since > 60000) { a.since = now; a.salt = crypto.randomUUID(); a.count.clear(); }
    const block = String(address).includes(':') ? address.split(':').slice(0, 4).join(':') : address; // one home has many IPv6 addresses
    const code = new Uint32Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a.salt + block))).join();
    const n = (a.count.get(code) || 0) + 1;
    a.count.set(code, n);
    return n > this.joins;
  }

  leave(ws) {
    const p = this.people.get(ws);
    if (!this.people.delete(ws)) return;
    this.pairs.end(ws, p, true);
    this.news = true;
    if (this.people.size) return this.wake();
    clearTimeout(this.timer);
    this.timer = null;
    return this.ctx.storage.deleteAlarm();
  }
  kick(ws, code) {
    const left = this.leave(ws);
    try { ws.serializeAttachment(null); ws.close(code); } catch { /* It is gone already. */ }
    return left;
  }
  webSocketClose(ws, code) {
    const left = this.leave(ws);
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { /* Closed on both sides. */ }
    return left;
  }
  webSocketError(ws) { return this.leave(ws); }

  // Once a minute: whoever did not even send a ping has lost the connection without saying so.
  async alarm() {
    const now = Date.now();
    for (const [ws, p] of [...this.people]) if (now - p.seen > SILENT_MS) await this.kick(ws, CLOSE.silent);
    if (this.people.size) await this.ctx.storage.setAlarm(now + SWEEP_MS);
  }

  // ---- messages
  webSocketMessage(ws, text) {
    const p = this.people.get(ws), now = Date.now();
    if (!p) return;
    p.tokens = Math.min(BURST, p.tokens + (now - p.last) * RATE / 1000) - 1;
    p.last = now;
    if (p.tokens < -PATIENCE) return this.kick(ws, CLOSE.tooFast);
    if (p.tokens < 0) return;
    p.seen = now;
    if (text === PING) { this.keep(ws, p); return this.send(ws, PONG); }

    const m = readMessage(text);
    if (!m || (m.kind === 'h') !== !p.name) return this.kick(ws, CLOSE.bad); // hello first, and only once
    if (m.kind === 'h' && m.version !== VERSION) return this.kick(ws, CLOSE.version);
    if (m.kind === 'x' || m.kind === 'y') return this.say(ws, p, m.text, now, m.kind === 'y');
    if (m.kind === 'a') return this.chat ? this.pairs.ask(ws, p, m.id, now) : undefined;
    if (m.kind === 'r') return this.pairs.answer(ws, p, m.id, m.yes && this.chat, now);
    if (m.kind === 'e') return this.pairs.end(ws, p);
    if (m.kind === 'm') return this.move(p, m.move, now);
    if (m.state) {
      if (!p.state) this.lastSlow = 0; // somebody new on the campus: tell everybody the new count at the next beat
      p.state = m.state;
      p.moved = m.kind === 's' ? this.sentAt(p, m.clock, now) : now;
    }
    if (m.look) {
      const given = giveName(m.name, p.name, new Set([...this.people.values()].filter(q => q !== p).map(q => q.name)));
      p.name = given.name;
      p.look = m.look;
      p.version++;
      this.keep(ws, p);
      this.send(ws, JSON.stringify(['w', p.id, p.name, given.refused ? 1 : 0, this.chat ? 2 : 0]));
    }
    this.news = true;
    this.wake();
  }
  // Words go to everybody who is on the campus, or only to the other one of a private talk, and are forgotten at once. Only the last ones of each person stay in memory, to refuse a repeat.
  say(ws, p, raw, now, privately) {
    const text = cleanText(raw);
    if (!text || !p.state) return;
    const mate = privately && this.pairs.mate(p);
    if (privately && !mate) return this.pairs.end(ws, p);
    const no = this.chat ? judge(p.talk, text, p.words, now, this.talk) : [WHY.off, 0];
    this.keep(ws, p);
    if (no) return this.send(ws, JSON.stringify(['n', ...no]));
    p.words = text;
    if (mate) { for (const to of [ws, mate[0]]) this.send(to, JSON.stringify(['y', p.id, p.name, text])); return; }
    const message = JSON.stringify(['x', p.id, p.name, text]);
    for (const [other, q] of [...this.people]) if (q.name && q.state) this.send(other, message);
  }
  move(p, move, now) {
    if (!p.state || now - p.waved < MOVE_MS) return;
    p.waved = now;
    const message = JSON.stringify(['m', p.id, move]);
    for (const [other, q] of [...this.people]) if (q !== p && q.state && Math.hypot(p.state[0] - q.state[0], p.state[2] - q.state[2]) < NEAR * 100) this.send(other, message);
  }
  // When a place was sent, on our clock. Messages arrive unevenly; the page's clock does not. offset: from its clock to ours with the
  // fastest message so far. It gives way slowly. The answer is never later than now and at most a second earlier, whatever the clock says.
  sentAt(p, clock, now) {
    const late = now - clock;
    if (p.offset === null || late < p.offset || late > p.offset + 1000) p.offset = late;
    else p.offset += (late - p.offset) * 0.02;
    return Math.round(clock + p.offset);
  }
  send(ws, text) {
    try { ws.send(text); } catch { this.leave(ws); }
  }

  // ---- the beat
  wake() { this.timer ??= setTimeout(() => this.beat(Date.now()), SEND_MS); }

  beat(now) {
    this.timer = null;
    const here = [...this.people].filter(([, p]) => p.name && p.state); // whoever is still choosing a name is not shown and not counted
    for (const [ws, p] of here) if (p.moved) { p.text = `[${p.id},${now - p.moved},${p.state}]`; this.keep(ws, p); }
    for (const [ws, p] of here) {
      const text = this.around(p, here, now);
      if (text) this.send(ws, text);
    }
    for (const [, p] of here) p.moved = 0;
    if (!this.news) return;
    if (now - this.lastSlow >= SLOW_MS) {
      const dots = here.map(([, p]) => [p.id, Math.round(p.state[0] / 100), Math.round(p.state[2] / 100)]);
      const text = `["c",${here.length},[${dots}]]`;
      this.lastSlow = now;
      this.news = false;
      for (const [ws] of here) this.send(ws, text);
    }
    if (this.news) this.wake(); // the last places still have to go out
  }

  // The message for one visitor: who appeared, who moved, who is gone. Empty if nothing happened nearby.
  around(me, here, now) {
    const near = [];
    for (const [, p] of here) {
      if (p === me) continue;
      let d = Math.hypot(p.state[0] - me.state[0], p.state[2] - me.state[2]) / 100;
      if (me.known?.has(p.id)) d *= 0.85; // whoever is shown stays a little longer, so that nobody flickers at the edge
      if (d < NEAR) near.push([d, p]);
    }
    if (near.length > NEAR_MAX) near.sort((a, b) => a[0] - b[0]).length = NEAR_MAX;

    const before = me.known, news = [], moves = [];
    me.known = new Map();
    for (const [, p] of near) {
      me.known.set(p.id, p.version);
      if (before?.get(p.id) !== p.version) news.push(JSON.stringify([p.id, p.name, p.look, p.moved ? now - p.moved : 0, ...p.state]));
      else if (p.moved) moves.push(p.text);
    }
    const gone = before && [...before.keys()].filter(id => !me.known.has(id));
    return !gone || gone.length || news.length || moves.length ? `["t",${now},[${news}],[${moves}],${gone ? `[${gone}]` : 0}]` : '';
  }
}
