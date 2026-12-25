// activities.js: things to do with one key. Come near, a hint says what G does, press it. On a phone a button says the same.
//
// An activity is { offer(player), press(player) }. offer() gives { text, label } while something is possible here, or null: text is
// the hint after "G  ", label the word on the button. press() does it. The first activity with an offer gets the key, so an
// activity that somebody has joined goes on offering its way out, and leaves by itself when the visitor walks away.
//
// A game also has hold(down, player) for the click (on a phone a button with the word offer().play), and offer().note for a line of news.
export function createActivities({ player, dom, hint, note, button, playButton, playing }) {
  const list = [];
  let now = null, shown = '';
  function update() {
    now = null;
    if (playing()) for (const a of list) { const o = a.offer(player); if (o) { now = { a, o }; break; } }
    const { text, label, play, note: news } = now?.o || {}, all = [text, label, play, news].join('|');
    if (all === shown) return;
    shown = all;
    hint.hidden = button.hidden = !now;
    note.hidden = !news; playButton.hidden = !play;
    if (now) { hint.textContent = `G  ${text}`; button.textContent = label; note.textContent = news || ''; playButton.textContent = play || ''; }
  }
  function press() {
    if (!playing() || !now) return;
    now.a.press(player);
    update();
  }
  const hold = down => { if (now && (playing() || !down)) now.a.hold?.(down, player); };
  addEventListener('keydown', e => {
    if (e.code !== 'KeyG' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    press();
  });
  const mouse = down => e => { if (e.button === 0 && !document.body.classList.contains('touch')) hold(down); };
  dom.addEventListener('mousedown', mouse(true));
  addEventListener('mouseup', mouse(false));
  return { add: a => list.push(a), update, press, hold, get game() { return !!now?.o.note; } };
}
