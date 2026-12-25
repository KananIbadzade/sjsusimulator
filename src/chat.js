// chat.js: the chat of everybody who is online. T opens the panel, Escape closes it. The server decides what may be said (server/).
// A private talk (meet.js) is a second tab, for two people only. Messages are only on this page: nothing is stored, and who comes later does not see them. Text is always shown as text, never as HTML.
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
  const { panel, note, form, field, button, tabs } = el, lists = { all: el.list, one: el.pairList }, muted = new Set(), mutedNames = new Set();
  let open = false, peek = 0, timer = 0, waiting = '', tab = 'all', mate = 0, mateName = ''; // tab: what one sees and writes to
  let known = true;
  try { known = localStorage.getItem(KNOWN) === '1'; } catch { /* Then the reminder comes each time. */ }

  const ready = () => live.state === 'online' && live.chat;
  const isMuted = (id, name) => muted.has(id) || (mutedNames.has(name) && !DEFAULT_NAME.test(name));
  function say(text, bad = false) { note.textContent = text; note.classList.toggle('bad', bad); }
  function rest() { // the line under the messages when nothing went wrong
    clearInterval(timer);
    say(live.state !== 'online' ? 'You are alone at the moment. The chat works when you are online.' : !live.chat ? refusal(WHY.off) : tab === 'one' ? `Only you and ${mateName} see this.` : known ? '' : 'Be kind. Do not share private data.');
    field.disabled = !ready();
  }
  function line(where, ...parts) {
    const list = lists[where], row = document.createElement('p'), down = list.scrollHeight - list.scrollTop - list.clientHeight < 30;
    row.append(...parts);
    list.append(row);
    while (list.children.length > KEEP) list.firstChild.remove();
    if (down || !open) list.scrollTop = list.scrollHeight;
    return row;
  }
  const make = (tag, className, text) => { const e = document.createElement(tag); e.className = className; e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };

  function unmute(id, name) { muted.delete(id); mutedNames.delete(name); }
  function mute(id, name) {
    muted.add(id); mutedNames.add(name);
    others.hush(id);
    for (const row of [...lists.all.children]) if (+row.dataset.id === id) row.remove();
    const undo = make('button', 'mute', 'Undo'), row = line('all', `You do not hear ${name} any more. `, undo);
    row.className = 'news';
    undo.onclick = () => { unmute(id, name); row.remove(); };
  }
  function heard({ id, name, text }, where = 'all') {
    if (!others.show.chat || isMuted(id, name) || (where === 'one' && !mate)) return;
    const own = id === live.id, who = make('b', own ? 'own' : '', name), words = make('span', '', text);
    who.dir = words.dir = 'auto';
    const row = line(where, who, ' ', words);
    row.dataset.id = id;
    if (own) {
      if (cleanText(field.value) === waiting) field.value = '';
      waiting = '';
      if (!known) { known = true; try { localStorage.setItem(KNOWN, '1'); } catch { /* Only for this visit. */ } }
      rest();
    } else if (where === 'all') {
      const b = make('button', 'mute', 'Mute');
      b.setAttribute('aria-label', `Mute ${name}`);
      b.onclick = () => mute(id, name);
      row.append(' ', b);
      others.say(id, text);
    }
    if (!open && where === 'one') choose('one');
    if (tab !== where) tabs[where].classList.add('new');
    peek = PEEK_MS;
    draw();
  }
  // One line of news from the page itself, in the tab that is open.
  function tell(text) { line(tab, text).className = 'news'; peek = PEEK_MS; draw(); }
  function choose(next) {
    tab = next === 'one' && mate ? 'one' : 'all';
    for (const k of ['all', 'one']) { lists[k].hidden = k !== tab; tabs[k].setAttribute('aria-pressed', String(k === tab)); }
    tabs[tab].classList.remove('new');
    panel.classList.toggle('private', tab === 'one');
    field.placeholder = tab === 'one' ? `Say something to ${mateName}` : 'Say something to everybody';
    lists[tab].scrollTop = lists[tab].scrollHeight;
    rest();
  }
  // A private talk begins, or ends with id 0.
  function pair(id, name = '') {
    const was = mateName;
    mate = id; mateName = name;
    el.tabRow.hidden = !mate;
    lists.one.replaceChildren(); // nobody else at this computer reads it later
    tabs.one.textContent = name;
    choose(mate ? 'one' : 'all');
    if (mate) show(true); else tell(`The private talk with ${was} is over.`);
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
    lists[tab].scrollTop = lists[tab].scrollHeight;
    field.focus({ preventScroll: true });
  }
  form.onsubmit = e => {
    e.preventDefault();
    const text = cleanText(field.value);
    if (!text || !ready()) return;
    waiting = text;
    if (tab === 'one') live.whisper(text); else live.say(text);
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
  el.leave.onclick = () => live.leaveTalk();
  for (const k of ['all', 'one']) tabs[k].onclick = () => { choose(k); field.focus({ preventScroll: true }); };
  live.listen((what, data) => {
    if (what === 'said') heard(data);
    else if (what === 'words') heard(data, 'one');
    else if (what === 'refused') refused(data);
    else if (what === 'state') { waiting = ''; rest(); }
  });
  rest(); draw();

  return { mute, unmute, isMuted, tell, pair, get mate() { return mate; }, toggle: () => show(!open), draw() { if (!others.show.chat) open = false; draw(); }, update(dt) { if (peek > 0 && (peek -= dt * 1000) <= 0) draw(); }, get open() { return open; } };
}
