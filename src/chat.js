// chat.js: the chat of everybody who is online. T opens the panel, Escape closes it. The server decides what may be said (server/).
// Messages are only on this page: nothing is stored, and who comes later does not see them. Text is always shown as text, never as HTML.
import { MAX_TEXT, WHY, cleanText } from './live_format.js';

const KEEP = 60, PEEK_MS = 8000; // lines in the panel; how long a new line is seen while the panel is closed
const KNOWN = 'sjsu.chat';       // this browser has written before: the friendly reminder is no longer needed
export const DEFAULT_NAME = /^User \d+$/;

export function refusal(why, seconds) {
  if (why === WHY.early) return `Slow down a little. Wait ${seconds} second${seconds === 1 ? '' : 's'}.`;
  if (why === WHY.paused) return `No chat for you for ${seconds > 90 ? `${Math.ceil(seconds / 60)} minutes` : `${seconds} second${seconds === 1 ? '' : 's'}`}.`;
  return { [WHY.same]: 'You just said that.', [WHY.contact]: 'No links, e-mail addresses or phone numbers.', [WHY.words]: 'This message is not allowed.', [WHY.busy]: 'The chat is busy. Try again in a moment.', [WHY.off]: 'The chat is switched off.' }[why] || '';
}

export function createChat({ live, others, player, playing, el }) {
  const { panel, list, note, form, field, button } = el, muted = new Set(), mutedNames = new Set();
  let open = false, peek = 0, timer = 0, waiting = '';
  let known = true;
  try { known = localStorage.getItem(KNOWN) === '1'; } catch { /* Then the reminder comes each time. */ }

  const ready = () => live.state === 'online' && live.chat;
  const isMuted = (id, name) => muted.has(id) || (mutedNames.has(name) && !DEFAULT_NAME.test(name));
  function say(text, bad = false) { note.textContent = text; note.classList.toggle('bad', bad); }
  function rest() { // the line under the messages when nothing went wrong
    clearInterval(timer);
    say(live.state !== 'online' ? 'You are alone at the moment. The chat works when you are online.' : !live.chat ? refusal(WHY.off) : known ? '' : 'Be kind. Do not share private data.');
    field.disabled = !ready();
  }
  function line(...parts) {
    const row = document.createElement('p'), down = list.scrollHeight - list.scrollTop - list.clientHeight < 30;
    row.append(...parts);
    list.append(row);
    while (list.children.length > KEEP) list.firstChild.remove();
    if (down || !open) list.scrollTop = list.scrollHeight;
    return row;
  }
  const make = (tag, className, text) => { const e = document.createElement(tag); e.className = className; e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };

  function mute(id, name) {
    muted.add(id); mutedNames.add(name);
    others.hush(id);
    for (const row of [...list.children]) if (+row.dataset.id === id) row.remove();
    const undo = make('button', 'mute', 'Undo'), row = line(`You do not hear ${name} any more. `, undo);
    row.className = 'news';
    undo.onclick = () => { muted.delete(id); mutedNames.delete(name); row.remove(); };
  }
  function heard({ id, name, text }) {
    if (!others.show.chat || isMuted(id, name)) return;
    const own = id === live.id, who = make('b', own ? 'own' : '', name), words = make('span', '', text);
    who.dir = words.dir = 'auto';
    const row = line(who, ' ', words);
    row.dataset.id = id;
    if (own) {
      if (cleanText(field.value) === waiting) field.value = '';
      waiting = '';
      if (!known) { known = true; try { localStorage.setItem(KNOWN, '1'); } catch { /* Only for this visit. */ } }
      rest();
    } else {
      const b = make('button', 'mute', 'Mute');
      b.setAttribute('aria-label', `Mute ${name}`);
      b.onclick = () => mute(id, name);
      row.append(' ', b);
      others.say(id, text);
    }
    peek = PEEK_MS;
    draw();
  }
  function refused({ why, seconds }) {
    waiting = '';
    clearInterval(timer);
    let left = seconds;
    say(refusal(why, left), true);
    if (left) timer = setInterval(() => { if (--left > 0) say(refusal(why, left), true); else rest(); }, 1000);
  }

  function draw() {
    const on = others.show.chat;
    button.hidden = !on;
    panel.hidden = !on || (!open && peek <= 0);
    panel.classList.toggle('open', open);
  }
  function show(on) {
    open = on && others.show.chat;
    peek = 0;
    draw();
    if (!open) { field.blur(); return; }
    if (document.pointerLockElement) document.exitPointerLock();
    player.clearInput(); // a key that is still down would go on walking
    if (note.classList.contains('bad') === false) rest();
    list.scrollTop = list.scrollHeight;
    field.focus({ preventScroll: true });
  }
  form.onsubmit = e => {
    e.preventDefault();
    const text = cleanText(field.value);
    if (!text || !ready()) return;
    waiting = text;
    live.say(text);
  };
  field.maxLength = MAX_TEXT;
  field.addEventListener('keydown', e => { // no key typed here may reach the game
    e.stopPropagation();
    if (e.key === 'Escape') show(false);
  });
  addEventListener('keydown', e => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    if (e.code === 'KeyT') { e.preventDefault(); show(true); } else if (e.code === 'Escape' && open) show(false);
  });
  el.close.onclick = () => show(false);
  live.listen((what, data) => {
    if (what === 'said') heard(data);
    else if (what === 'refused') refused(data);
    else if (what === 'state') { waiting = ''; rest(); }
  });
  rest(); draw();

  return { toggle: () => show(!open), draw() { if (!others.show.chat) open = false; draw(); }, update(dt) { if (peek > 0 && (peek -= dt * 1000) <= 0) draw(); }, get open() { return open; } };
}
