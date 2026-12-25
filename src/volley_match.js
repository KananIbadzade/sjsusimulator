// volley_match.js: a game of volleyball, two against two, as numbers only: no drawing, no page. volleyball.js shows it.
//
// The court is the frame: u across (-WIDE to WIDE), v along (the net is at v = 0), y up; metres and seconds. Players 0 and 1 are a team,
// 2 and 3 the other one. The ball flies from one touch to the next: receive, lift, attack. `me` is the player whom a visitor moves; for
// everybody else the match decides who misses and when. With the same random numbers a match always goes the same way.
export const LONG = 7, WIDE = 3.6, NET = 2.2, POINTS = 11;
const G = 9.8, LOW = 0.85, LIFT = 2, HIGH = 2.7, REACH = 1.35, JUMP = 5.1, PULL = 16; // heights of a touch; how far a visitor reaches; a jump
export const WAIT = 2.3, OVER = 5;                // seconds from a point to the next serve, and after a game
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), far = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);

export function createMatch({ random, me = null, serve = () => true, ends = () => false }) {
  const m = { me, score: [0, 0], flip: 1, phase: 'wait', wait: 0, server: 0, touches: 0, who: null, last: null, flight: null, over: 0, won: null, misses: false, time: 0, rally: 0,
    ball: { u: 0, v: 0, y: 1 }, players: [] };
  const team = i => i >> 1, mate = i => i ^ 1, side = i => (team(i) ? 1 : -1) * m.flip;
  const home = i => ({ u: me !== null && i === mate(me) ? (m.players[me]?.u > 0 ? -1.7 : 1.7) : i % 2 ? 1.7 : -1.7, v: side(i) * 4 }), // beside a visitor, wherever they stand
    corner = i => ({ u: i % 2 ? 1.7 : -1.7, v: side(i) * (LONG + 0.4) });
  for (let i = 0; i < 4; i++) m.players.push({ ...home(i), h: 0, vy: 0, speed: 0, act: null });
  const act = (i, name, time, at = 0) => { m.players[i].act = { name, t: at, time }; };
  const hand = i => ({ u: m.players[i].u + 0.25, v: m.players[i].v - side(i) * 0.2, y: 0.9 });
  m.side = side; m.home = home;

  const heightAt = (f, t) => f.a.y + (f.b.y - f.a.y) * t / f.time + G / 2 * t * (f.time - t);
  // Sends the ball to b. If the way crosses the net, it takes as long as it needs to go over it.
  function send(b, time, kind, who) {
    const a = { ...m.ball }, f = { a, b, time, t: 0, kind };
    if (a.v * b.v < 0) while (heightAt(f, f.time * Math.abs(a.v) / Math.abs(a.v - b.v)) < NET + 0.28) f.time += 0.04;
    Object.assign(m, { flight: f, phase: 'fly', who, misses: false });
  }
  // Over the net to the other team. aim: across, or null; style: how it flies.
  function over(i, style, aim = null) {
    const s = -side(i), out = i !== me && random() < 0.06, others = [0, 1, 2, 3].filter(j => side(j) === s);
    const b = { u: aim ?? (random() * 2 - 1) * (WIDE - 0.7), v: s * (out ? LONG + 0.9 : 2.6 + random() * (LONG - 3.6)), y: LOW };
    let who = far(m.players[others[0]], b) < far(m.players[others[1]], b) ? others[0] : others[1];
    if (others.includes(me) && who !== me && far(m.players[me], b) < 3.6 && random() < 0.55) who = me; // a visitor should have something to do
    m.touches = 0;
    send(b, style === 'hard' ? (i === me ? 0.62 : 0.9) : style === 'serve' ? 1.5 : 1.35, style, who);
    m.misses = who !== me && (ends(m.time) || random() < (style === 'hard' ? (i === me ? 0.6 : 0.45) : 0.18)); // a hard ball is hard to get
    m.leaves = out && who !== me;
  }
  function touch(i, style, aim) {
    const s = side(i), p = m.players[i], o = mate(i);
    m.last = i; m.touches++; m.rally++;
    if (m.touches === 1) { act(i, 'bump', 0.6, 0.25); send({ u: clamp(p.u * 0.3 + m.players[o].u * 0.3, -2, 2), v: s * 1.9, y: LIFT }, 1.35, 'pass', o); }
    else if (m.touches === 2) { act(i, 'lift', 0.6, 0.25); send({ u: clamp(m.players[o].u, -2.3, 2.3) * 0.75, v: s * 1.15, y: HIGH }, 1.3, 'set', o); }
    else { act(i, p.h > 0.2 ? 'spike' : 'bump', 0.6, 0.3); over(i, style, aim); }
  }
  function point() {
    const { u, v } = m.ball, inside = Math.abs(u) <= WIDE + 0.1 && Math.abs(v) <= LONG + 0.1, loser = inside ? (v < 0 ? 0 : 1) ^ (m.flip < 0 ? 1 : 0) : team(m.last), t = 1 - loser;
    m.score[t]++; m.won = t; m.rally = 0;
    Object.assign(m, { phase: 'wait', wait: 0, who: null, flight: null, fell: { ...m.ball } });
    m.server = t * 2 + (m.score[t] % 2); if (m.server === me) m.server = mate(me);
    for (const i of [t * 2, t * 2 + 1]) act(i, 'cheer', 1.2);
    if (m.score[t] >= POINTS) m.over = OVER;
  }

  // The visitor: near enough to the ball that is theirs? A jump at the net at the right moment is a hard hit.
  function mine(aim) {
    const p = m.players[me], b = m.ball, f = m.flight, near = far(p, b) < REACH;
    if (!near || f.t < f.time - 0.1) return;
    if (m.touches < 2) { if (f.t >= f.time && b.y > 0.25) touch(me); return; }
    if (b.y > 2.05) { if (p.h > 0.75) touch(me, 'hard', aim); else if (p.h > 0.2 && p.vy < 0) touch(me, 'soft', aim); } else if (p.h > 0.2) touch(me, 'soft', aim);
    else if (b.y < 1.1 && b.y > 0.25) touch(me, 'soft', aim);
  }
  function move(i, dt) {
    const p = m.players[i], f = m.flight, s = side(i), now = m.who === i && f;
    if (p.act && (p.act.t += dt) >= p.act.time) p.act = null;
    if (i === me) return;
    let goal = home(i), pace = 3.2;
    if (m.phase === 'wait' && i === m.server && !m.over) goal = corner(i);
    else if (now) {
      const left = Math.max(0.05, f.time - f.t - 0.08);
      goal = { u: f.b.u, v: f.b.v + s * 0.3 };
      if (m.leaves) goal = { u: p.u, v: p.v }; else if (m.misses) { const d = far(p, goal), k = Math.max(0, d - 1.3) / (d || 1); goal = { u: p.u + (goal.u - p.u) * k, v: p.v + (goal.v - p.v) * k }; }
      pace = clamp(far(p, goal) / left, 3, 8);
    } else if (f && m.who === mate(i)) { pace = 4; if (m.touches === 0) goal = { u: f.b.u > 0 ? -0.6 : 0.6, v: s * 2.4 }; else if (m.touches === 1) goal = { u: p.u > 0 ? 1.9 : -1.9, v: s * 2.4 }; }
    const d = far(p, goal), v = d < 0.03 ? 0 : Math.min(pace, d * 6, d / dt);
    if (v) { p.u += (goal.u - p.u) / d * v * dt; p.v += (goal.v - p.v) / d * v * dt; }
    p.speed = v;
    if (now && f.kind === 'set' && !p.h && f.time - f.t < JUMP / PULL) p.vy = JUMP;
    if (p.vy || p.h) { p.h += p.vy * dt; p.vy -= PULL * dt; if (p.h <= 0) p.h = p.vy = 0; }
    if (now && f.kind === 'set' && f.time - f.t < 0.2 && p.act?.name !== 'spike') act(i, 'spike', 0.6);
    if (now && f.kind !== 'set' && !m.misses && !m.leaves && f.time - f.t < 0.15 && !p.act) act(i, f.kind === 'pass' ? 'lift' : 'bump', 0.6);
  }

  // One step. visitor: { u, v, h, vy, speed, aim } while somebody plays.
  m.step = (dt, visitor = null) => {
    m.time += dt;
    if (me !== null && visitor) Object.assign(m.players[me], { u: visitor.u, v: visitor.v, h: visitor.h, vy: visitor.vy, speed: visitor.speed });
    for (let i = 0; i < 4; i++) move(i, dt);
    const b = m.ball;
    if (m.phase === 'wait') {
      m.wait += dt;
      if (!m.over && !serve(m.time + 0.5)) m.server = 0; // no more points in this cycle: everybody goes where the next one starts
      const toss = m.wait > WAIT - 0.4 && serve(m.time + 0.4) && !m.over, to = { ...hand(m.server), ...(toss && { y: 2.15 }) }, gap = Math.hypot(to.u - b.u, to.v - b.v, to.y - b.y), k = Math.min(1, dt * (toss ? 9 : 5), 9 * dt / (gap || 1)), slow = m.wait > 0.5;
      if (slow) { b.u += (to.u - b.u) * k; b.v += (to.v - b.v) * k; b.y += (to.y - b.y) * k; } else b.y = Math.max(0.1, b.y - 2 * dt);
      if (m.over) { if ((m.over -= dt) <= 0) { Object.assign(m, { over: 0, wait: 0, score: [0, 0], flip: -m.flip, won: null }); m.turned?.(); } return; }
      if (m.wait > WAIT && serve(m.time) && far(m.players[m.server], corner(m.server)) < 0.3) { m.last = m.server; act(m.server, 'spike', 0.6, 0.3); over(m.server, 'serve'); }
      else if (m.wait > WAIT - 0.18 && serve(m.time + 0.2) && !m.players[m.server].act) act(m.server, 'spike', 0.6);
      return;
    }
    const f = m.flight, k = (f.t += dt) / f.time;
    b.u = f.a.u + (f.b.u - f.a.u) * k; b.v = f.a.v + (f.b.v - f.a.v) * k; b.y = heightAt(f, f.t);
    if (b.y <= 0.1) { b.y = 0.1; return point(); }
    if (m.who === me && me !== null) mine(visitor?.aim ?? null);
    else if (f.t >= f.time && f.t - dt < f.time && !m.misses && !m.leaves) touch(m.who, f.kind === 'set' && random() < 0.5 ? 'hard' : 'soft');
  };
  Object.assign(m.players[0], corner(0)); Object.assign(m.ball, hand(0));
  return m;
}
