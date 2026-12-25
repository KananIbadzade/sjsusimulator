// pairs.js: private talks between two people. One asks, the other says yes or no; without an answer it is a no. What they say goes only
// to the two of them, under the same rules as the chat (talk.js), and is forgotten at once.
//
// A person's `pair` goes into the attachment of the connection: { mate, asks: [id, until], asked: [id, until], no: [[id, until], ...], next }
//   mate: the other one in a talk, or 0. asks: whom I asked. asked: who asked me. no: who may not ask me before a time. next: when I may ask again
import { ASK_MS, ASK_NEAR, NO, WHY } from '../../src/live_format.js';

const REFUSED_MS = 300000, PAUSE = 5000; // after a no; between two questions of one person
export const newPair = now => ({ mate: 0, asks: null, asked: null, no: [], next: now + 3000 });

// room: { find(id) -> [connection, person] or null, tell(connection, message), keep(connection, person) }
export function createPairs({ find, tell, keep }) {
  const save = (...all) => all.forEach(([ws, p]) => keep(ws, p));
  const open = (ask, now) => !!ask && ask[1] > now;

  function ask(ws, p, id, now) {
    const me = p.pair, other = find(id), no = why => tell(ws, ['r', id, why]);
    if (now < p.talk.pause) return tell(ws, ['n', WHY.paused, Math.ceil((p.talk.pause - now) / 1000)]);
    if (!other || other[1] === p || !p.state || !other[1].state || Math.hypot(p.state[0] - other[1].state[0], p.state[2] - other[1].state[2]) > ASK_NEAR * 100) return no(NO.away);
    if (me.mate || open(me.asks, now) || open(me.asked, now)) return no(NO.busy);
    const you = other[1].pair;
    you.no = you.no.filter(n => n[1] > now);
    if (now < me.next || you.no.some(n => n[0] === p.id)) return no(NO.later);
    if (you.mate || open(you.asked, now) || open(you.asks, now)) return no(NO.busy);
    me.next = now + PAUSE;
    me.asks = [id, now + ASK_MS]; you.asked = [p.id, now + ASK_MS];
    you.no = [...you.no, [p.id, now + ASK_MS + REFUSED_MS]].slice(-20); // counts as a no until there is a yes
    save([ws, p], other);
    tell(other[0], ['a', p.id, p.name]);
  }
  function answer(ws, p, id, yes, now) {
    const me = p.pair, other = find(id);
    if (!me.asked || me.asked[0] !== id || !open(me.asked, now)) return yes ? tell(ws, ['r', id, NO.away]) : undefined; // too late
    me.asked = null;
    const you = other?.[1].pair, fits = you && you.asks?.[0] === p.id && !you.mate && !me.mate;
    if (fits) you.asks = null;
    if (yes && fits) {
      me.no = me.no.filter(n => n[0] !== id);
      me.mate = id; you.mate = p.id;
      tell(ws, ['b', id, other[1].name]); tell(other[0], ['b', p.id, p.name]);
    } else if (fits) tell(other[0], ['r', p.id, NO.declined]);
    else if (yes) tell(ws, ['r', id, NO.away]);
    save([ws, p], ...(other ? [other] : []));
  }
  // Ends the talk, or takes a question back. gone: this person has left the campus.
  function end(ws, p, gone = false) {
    const me = p.pair, id = me.mate || me.asks?.[0] || (gone && me.asked?.[0]), other = id ? find(id) : null, had = me.mate;
    me.mate = 0; me.asks = null;
    if (gone) me.asked = null; else { save([ws, p]); if (had) tell(ws, ['e', had]); }
    if (!other) return;
    const you = other[1].pair;
    if (you.mate === p.id) { you.mate = 0; tell(other[0], ['e', p.id]); }
    if (you.asked?.[0] === p.id) { you.asked = null; tell(other[0], ['e', p.id]); }
    if (you.asks?.[0] === p.id) { you.asks = null; tell(other[0], ['r', p.id, NO.away]); }
    save(other);
  }
  return { ask, answer, end, mate: p => (p.pair.mate ? find(p.pair.mate) : null) };
}
