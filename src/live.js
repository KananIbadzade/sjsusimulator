// live.js: the connection to everybody else on the campus (server/). The game goes on without it: then `state` is 'solo'.
//
//   const live = createLive({ url: liveAddress(location), name, outfit });
//   live.start();             // others see nobody until the first report()
//   live.report(me);        // every frame: { x, y, z, yaw, mode, boost, ground, seat, gown }; it sends only what is new, at most 5 times a second
//   live.update();          // every frame: moves the people below
//   live.people             // Map: id -> { id, name, person }, person as crowd.js wants it
//   live.dots               // Map: id -> [x, z] of everybody further away, for the maps; refreshed every few seconds
//   live.state, live.online, live.name, live.refused
//   live.listen((what, data) => ...)  // after a change; what: 'state', 'name' (the server's answer about the name), 'count',
//                           // 'said' { id, name, text }, 'refused' { why, seconds }, 'move' { id, move }; for private talks:
//                           // 'ask' { id, name }, 'no' { id, why }, 'talk' { id, name }, 'words' { id, name, text }, 'end' { id }
//   live.say(text)   live.move(number)   live.chat: is the chat switched on?
//   live.ask(id)   live.answer(id, yes)   live.whisper(text)   live.leaveTalk()   live.private: does the server know private talks?
//   live.identify({ name, outfit })   live.close()
import { VERSION, SEND_MS, PING_MS, PING, PONG, CLOSE, packState, packLook, unpackState, unpackLook } from './live_format.js';
import { createTrack, DELAY } from './live_motion.js';

const ALONE_MS = 1000;           // with nobody near, one place a second is enough: it saves most of the free quota
const ANSWER_MS = 8000;          // no connection, or no answer to a ping, for so long: give up and try again
const RETRY_MS = 1000, RETRY_MAX = 300000, RETRY_REFUSED = 60000;
const STABLE_MS = 30000;         // after so long online the pauses start short again
const HIDDEN_MS = 20000;         // a short look at another tab keeps the connection

// On this computer the page stays solo, unless its address has ?live (server at 8787) or ?live=<port>.
export function liveAddress({ hostname, host, search }) {
  if (!/^(localhost|127\.0\.0\.1)$/.test(hostname)) return `wss://${host}/live`;
  const port = new URLSearchParams(search).get('live');
  return port === null ? null : `ws://${hostname}:${+port || 8787}/live`;
}

export function createLive({ url, name = '', outfit, Socket = globalThis.WebSocket, page = globalThis.document,
  now = () => performance.now(), random = Math.random }) {
  const people = new Map(), dots = new Map(), listeners = [];
  const live = { state: 'solo', online: 1, name, refused: false, chat: false, private: false, people, dots, start, close, report, say: text => talk(['x', text]), move: n => talk(['m', n]),
    ask: id => talk(['a', id]), answer: (id, yes) => talk(['r', id, yes ? 1 : 0]), whisper: text => talk(['y', text]), leaveTalk: () => talk(['e']), update, identify, listen: f => listeners.push(f) };
  let socket = null, wanted = false, welcome = 0, tries = 0;
  let retryTimer, pingTimer, answerTimer, hiddenTimer;
  let look = packLook(outfit), wish = name; // the name to ask for; '' lets the server choose: "User 1" and so on
  let asked = '';                           // name and look of the last question to the server
  let mine = null, sent = '', sentAt = -Infinity, behind = null;

  const tell = (what, data) => listeners.forEach(f => f(what, data));
  const talk = message => { if (live.state === 'online') send(JSON.stringify(message)); };
  function change(state) { live.state = state; tell('state'); }
  function stopRetry() { clearTimeout(retryTimer); retryTimer = null; }
  function send(message) { if (socket?.readyState === 1) socket.send(message); }

  function start() {
    wanted = true;
    if (!url || !Socket || socket || page?.hidden) return; // the page's return tries again
    stopRetry();
    welcome = 0;
    let s;
    try { s = new Socket(url); } catch { return retry(0); }
    socket = s;
    change('connecting');
    expectAnswer();
    s.onopen = () => {
      sent = String(mine); sentAt = mine ? now() : -Infinity;
      asked = JSON.stringify([wish, look]);
      s.send(JSON.stringify(['h', VERSION, wish, look, mine]));
      ping();
    };
    s.onmessage = e => { if (s === socket) receive(e.data); };
    s.onclose = e => { if (s === socket) { drop(); retry(e.code); } };
  }

  // Forgets the connection. The old socket may still say goodbye; nobody listens to it any more.
  function drop(code) {
    const s = socket;
    socket = null;
    clearTimeout(pingTimer);
    clearTimeout(answerTimer);
    people.clear();
    dots.clear();
    live.online = 1;
    behind = null;
    if (s && code) s.close(code);
    change('solo');
  }
  function retry(code) {
    if (!wanted || code === CLOSE.version) return; // this page is out of date: only a reload helps
    if (welcome && now() - welcome > STABLE_MS) tries = 0;
    const least = [CLOSE.full, CLOSE.tooFast, CLOSE.tooMany, CLOSE.bad].includes(code) ? RETRY_REFUSED : 0;
    const pause = Math.max(least, Math.min(RETRY_MAX, RETRY_MS * 2 ** tries++));
    stopRetry();
    retryTimer = setTimeout(() => { retryTimer = null; start(); }, pause * (0.5 + random())); // spread out, or all come back at once
  }
  function close() {
    wanted = false;
    stopRetry();
    clearTimeout(hiddenTimer);
    if (socket) drop(1000);
  }

  function expectAnswer() {
    clearTimeout(answerTimer);
    answerTimer = setTimeout(() => { drop(1000); retry(0); }, ANSWER_MS);
  }
  function ping() {
    clearTimeout(pingTimer);
    send(PING);
    expectAnswer();
    pingTimer = setTimeout(ping, PING_MS);
  }

  function receive(text) {
    if (text === PONG) return clearTimeout(answerTimer);
    const [kind, ...m] = JSON.parse(text);
    if (kind === 'w') {
      live.id = m[0];
      if (asked !== JSON.stringify([wish, look])) { live.state = 'online'; return ask(); } // something changed while we waited
      live.name = wish = m[1]; // after a break ask for the same name again
      asked = JSON.stringify([wish, look]);
      live.chat = !!m[3]; live.private = m[3] === 2;
      live.refused = !!m[2];  // then show REFUSED from live_format.js
      welcome ||= now();
      live.state = 'online';
      tell('state');
      tell('name');
    } else if (kind === 'c') {
      live.online = m[0];
      dots.clear();
      for (let i = 0; i < m[1].length; i += 3) if (m[1][i] !== live.id && !people.has(m[1][i])) dots.set(m[1][i], [m[1][i + 1], m[1][i + 2]]);
      tell('count');
    } else if (kind === 't') nearby(...m);
    else if (kind === 'x') tell('said', { id: m[0], name: m[1], text: m[2] });
    else if (kind === 'y') tell('words', { id: m[0], name: m[1], text: m[2] });
    else if (kind === 'a') tell('ask', { id: m[0], name: m[1] });
    else if (kind === 'r') tell('no', { id: m[0], why: m[1] });
    else if (kind === 'b') tell('talk', { id: m[0], name: m[1] });
    else if (kind === 'e') tell('end', { id: m[0] });
    else if (kind === 'n') tell('refused', { why: m[0], seconds: m[1] });
    else if (kind === 'm') tell('move', { id: m[0], move: m[1] });
  }

  function nearby(time, news, moves, gone) {
    // `behind` is the server's clock and the way here, taken from the fastest messages; it gives way slowly if the connection gets slower.
    const late = now() - time;
    behind = behind === null || late < behind ? late : behind + (late - behind) * 0.02;
    if (gone) for (const id of gone) people.delete(id);
    else people.clear();
    for (const [id, who, clothes, age, ...state] of news) {
      let p = people.get(id);
      if (!p) people.set(id, p = { id, track: createTrack(), person: {} });
      p.name = who;
      p.person.outfit = unpackLook(clothes);
      p.track.push(time - age, unpackState(state));
      dots.delete(id);
    }
    for (const [id, age, ...state] of moves) people.get(id)?.track.push(time - age, unpackState(state));
  }

  function update() {
    if (behind === null) return;
    const t = now() - behind - DELAY;
    for (const p of people.values()) p.track.at(t, p.person);
  }

  function report(me) {
    const state = packState(me);
    if (!state) return; // outside the world: others see the last place inside
    mine = state;
    if (live.state !== 'online' || now() - sentAt < (people.size ? SEND_MS : ALONE_MS)) return;
    const text = String(state);
    if (text === sent) return;
    sent = text;
    sentAt = now();
    send(`["s",${Math.round(sentAt)},${text}]`);
  }

  function identify({ name: newName = wish, outfit: newOutfit }) {
    wish = newName;
    if (newOutfit) look = packLook(newOutfit);
    if (live.state === 'online') ask();
  }
  function ask() {
    asked = JSON.stringify([wish, look]);
    send(`["i",${asked.slice(1)}`);
  }

  // A hidden tab leaves the campus; it comes back when it is seen again. A page in the browser's back list too.
  page?.addEventListener('visibilitychange', () => {
    clearTimeout(hiddenTimer);
    if (page.hidden) hiddenTimer = setTimeout(() => { stopRetry(); if (socket) drop(1000); }, HIDDEN_MS);
    else if (!wanted) return;
    else if (socket) ping(); // a phone may have cut the connection while the page slept
    else if (!retryTimer) start();
  });
  globalThis.addEventListener?.('pagehide', () => { if (socket) drop(1000); });
  globalThis.addEventListener?.('pageshow', () => { if (wanted && !socket) start(); });

  return live;
}
