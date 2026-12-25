// moves.js: waves and other moves. B opens a small wheel; a click or a number chooses one. Others nearby see it (live.js).
export const WAVES = [ // the order is the number in the messages (live_format.js); name: the gesture in avatar.js; seconds
  { name: 'wave', label: 'Wave', icon: '👋', time: 2.4 }, { name: 'clap', label: 'Clap', icon: '👏', time: 2.6 }, { name: 'dance', label: 'Dance', icon: '💃', time: 5.6 },
  { name: 'thumbs', label: 'Thumbs up', icon: '👍', time: 2.2 }, { name: 'point', label: 'Point', icon: '👉', time: 2.2 }, { name: 'laugh', label: 'Laugh', icon: '😂', time: 2.8 },
];
const NEAR = 6, PAUSE = 1100; // metres to somebody whom one can greet; ms between two moves, as on the server

// others: who is nearby, for the hint. wheel, hint: elements.
export function createMoves({ player, live, playing, wheel, hint, now = () => performance.now() }) {
  let open = false, last = -Infinity, wait = 0;
  const greeted = new Set(); // whoever got a wave, or was near for a while, needs no hint any more
  const near = new Map();
  const buttons = WAVES.map((w, i) => {
    const b = document.createElement('button'), a = i / WAVES.length * Math.PI * 2;
    b.type = 'button';
    b.innerHTML = `<span aria-hidden="true">${w.icon}</span><small>${i + 1} ${w.label}</small>`;
    b.style.transform = `translate(-50%, -50%) translate(${(Math.sin(a) * 104).toFixed(0)}px, ${(-Math.cos(a) * 96).toFixed(0)}px)`;
    b.onclick = () => choose(i);
    wheel.append(b);
    return b;
  });
  function show(on) {
    open = on && playing();
    wheel.hidden = !open;
    if (open && document.pointerLockElement) document.exitPointerLock();
  }
  function choose(i) {
    show(false);
    const mode = player.getMode();
    if (mode === 'sit' || mode === 'lie') player.setMode('foot');
    if (player.getMode() !== 'foot' || now() - last < PAUSE) return;
    last = now();
    player.gesture(WAVES[i].name, WAVES[i].time, player.state.yaw, i !== 0); // one can also wave while walking
    live.move(i);
    for (const id of near.keys()) greeted.add(id);
  }
  // Before all others, so that a number chooses a move and not a bike while the wheel is open.
  addEventListener('keydown', e => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)) return;
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (e.code === 'KeyB' && !e.repeat) show(!open);
    else if (open && e.code === 'Escape') show(false);
    else if (open && n) { e.stopImmediatePropagation(); if (!e.repeat) choose(n[1] - 1); }
  }, true);

  function update(dt) {
    if (open && !playing()) show(false);
    if ((wait -= dt) > 0) return;
    wait = 0.25;
    const { x, z } = player.pos;
    for (const id of [...near.keys()]) if (!live.people.has(id)) near.delete(id);
    for (const p of live.people.values()) {
      if (p.person.mode && Math.hypot(p.person.x - x, p.person.z - z) < NEAR) { near.set(p.id, (near.get(p.id) || 0) + 0.25); if (near.get(p.id) > 12) greeted.add(p.id); } else near.delete(p.id);
    }
    hint.hidden = !(playing() && !open && player.getMode() === 'foot' && [...near.keys()].some(id => !greeted.has(id)));
  }
  return { toggle: () => show(!open), update, buttons, choose };
}
