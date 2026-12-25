// activities.js: things to do with one key. Come near, a hint says what G does, press it. On a phone a button says the same.
//
// An activity is { offer(player), press(player) }. offer() gives { text, label } while something is possible here, or null: text is
// the hint after "G  ", label the word on the button. press() does it. The first activity with an offer gets the key, so an
// activity that somebody has joined goes on offering its way out, and leaves by itself when the visitor walks away.
export function createActivities({ player, hint, button, playing }) {
  const list = [];
  let now = null, shown = null;
  function update() {
    now = null;
    if (playing()) for (const a of list) { const o = a.offer(player); if (o) { now = { a, o }; break; } }
    const text = now ? now.o.text : null;
    if (text === shown) return;
    shown = text;
    hint.hidden = button.hidden = !now;
    if (now) { hint.textContent = `G  ${text}`; button.textContent = now.o.label; }
  }
  function press() {
    if (!playing() || !now) return;
    now.a.press(player);
    update();
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyG' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    press();
  });
  return { add: a => list.push(a), update, press };
}
