// meet.js: one other visitor. A click on somebody near (or V, or a tap) opens a small menu: wave, invite to talk, mute. Here is also the
// invitation from somebody else, with Yes and No. The words of a private talk are in chat.js; the server puts the two together.
import { ASK_MS, NO } from './live_format.js';

const REACH = 12;                                // metres: whom one can click; the server allows a little more
const sorry = { [NO.declined]: 'does not want to talk now.', [NO.busy]: 'is busy at the moment.', [NO.away]: 'is not near you any more.', [NO.later]: 'cannot be asked now. Try again in some minutes.' };

export function createMeet({ live, others, chat, moves, activities, player, playing, dom, el }) {
  const { menu, invite, button } = el;
  let who = null, asking = null, asked = null, wait = 0; // the person of the menu; whom I asked and who asks me: { id, name, left }
  const make = (text, act, className = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.className = className; b.onclick = act; return b; };

  function close() { who = null; menu.hidden = true; }
  function open(p) {
    if (!p || !playing()) return;
    who = p;
    if (document.pointerLockElement) document.exitPointerLock();
    const title = document.createElement('b'), { id, name } = p, talking = chat.mate === id;
    title.textContent = name; title.dir = 'auto';
    const items = [['Wave', () => moves.choose(0)]];
    if (live.private && live.chat && others.show.chat && !chat.isMuted(id, name)) items.push(talking ? ['End the talk', () => live.leaveTalk()] : ['Invite to talk', () => invitation(p)]);
    items.push(chat.isMuted(id, name) ? ['Unmute', () => chat.unmute(id, name)] : ['Mute', () => { if (talking) live.leaveTalk(); chat.mute(id, name); }]);
    menu.replaceChildren(title, ...items.map(([text, act], i) => make(document.body.classList.contains('touch') ? text : `${i + 1}  ${text}`, () => { close(); act(); })), make('×', close, 'close'));
    menu.lastChild.setAttribute('aria-label', 'Close');
    menu.hidden = false;
  }
  function invitation({ id, name }) {
    if (asking || asked || chat.mate) return chat.tell(chat.mate ? 'You are in a private talk already.' : 'One invitation at a time.');
    asking = { id, name, left: ASK_MS / 1000 + 1 };
    live.ask(id);
    chat.tell(`You asked ${name} to talk. Waiting for an answer.`);
  }
  function answer(yes) {
    if (!asked) return;
    live.answer(asked.id, yes);
    asked = null; show();
  }
  function show() {
    invite.hidden = !asked;
    if (!asked) return;
    const text = document.createElement('span'), name = document.createElement('b');
    name.textContent = asked.name; name.dir = 'auto';
    text.append(name, ' wants to talk with you alone.');
    const touch = document.body.classList.contains('touch');
    invite.replaceChildren(text, make(touch ? 'Yes' : 'Y  Yes', () => answer(true), 'yes'), make(touch ? 'No' : 'N  No', () => answer(false)));
  }
  live.listen((what, m) => {
    if (what === 'ask') { if (!others.show.chat || chat.isMuted(m.id, m.name)) return; asked = { ...m, left: ASK_MS / 1000 }; show(); }
    else if (what === 'no') { const name = asking?.id === m.id ? asking.name : null; if (name) asking = null; chat.tell(name ? `${name} ${sorry[m.why] || sorry[NO.declined]}` : 'This invitation is over.'); }
    else if (what === 'talk') { asking = asked = null; show(); chat.pair(m.id, m.name); }
    else if (what === 'end') { if (asked?.id === m.id) { asked = null; show(); } if (chat.mate === m.id) chat.pair(0); }
    else if (what === 'state' && live.state !== 'online') { asking = asked = null; show(); close(); if (chat.mate) chat.pair(0); }
  });

  // ---- choosing somebody
  const nearest = () => [...live.people.values()].filter(p => p.person.mode).map(p => [Math.hypot(p.person.x - player.pos.x, p.person.z - player.pos.z), p]).filter(q => q[0] < REACH && others.shows(q[1].id)).sort((a, b) => a[0] - b[0])[0]?.[1];
  const free = () => playing() && !activities.game; // in a game a click is a pass
  dom.addEventListener('click', e => { // before the player's own listener: a click on somebody does not catch the mouse
    if (e.pointerType === 'touch' || document.body.classList.contains('touch') || !free()) return;
    const locked = document.pointerLockElement === dom, p = locked ? others.pick(innerWidth / 2, innerHeight / 2, 90, REACH) : others.pick(e.clientX, e.clientY, 34, REACH);
    if (p) { e.stopImmediatePropagation(); open(p); } else if (who) close();
  }, true);
  let tap = null;
  dom.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  dom.addEventListener('pointerup', e => {
    if (!tap || tap.id !== e.pointerId || e.timeStamp - tap.t > 300 || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12 || !free()) return;
    const p = others.pick(e.clientX, e.clientY, 44, REACH);
    if (p) open(p); else close();
  });
  addEventListener('keydown', e => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    const n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code), items = menu.querySelectorAll('button:not(.close)');
    if (e.code === 'KeyV') { if (who) close(); else open(nearest()); }
    else if (asked && (e.code === 'KeyY' || e.code === 'KeyN')) answer(e.code === 'KeyY');
    else if (who && e.code === 'Escape') close();
    else if (who && n && items[n[1] - 1]) { e.stopImmediatePropagation(); items[n[1] - 1].click(); }
  }, true);
  button.onclick = () => { if (who) close(); else open(nearest()); };

  function update(dt) {
    if (who && (!playing() || live.people.get(who.id) !== who)) close();
    if (asked && (asked.left -= dt) <= 0) { asked = null; show(); }
    if (asking && (asking.left -= dt) <= 0) { chat.tell(`${asking.name} did not answer.`); asking = null; }
    if ((wait -= dt) > 0) return;
    wait = 0.3;
    button.hidden = !(playing() && !activities.game && nearest());
  }
  return { open, update };
}
