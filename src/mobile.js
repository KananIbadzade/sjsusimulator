// Assign each finger once, so crossing the midpoint never swaps look and move.
export function installTouch(canvas, player, map, playing, activities) {
  const $ = id => document.getElementById(id);
  const ring = $('stick'), knob = ring.firstElementChild, stick = player.stick;
  let left = null, right = null, originX, originY, lastX, lastY;
  const active = () => playing() && !map.isOpen();

  function releaseMove() {
    left = null;
    stick.x = stick.y = 0;
    stick.boost = false;
    ring.classList.remove('boost');
    ring.hidden = true;
  }
  function reset() {
    releaseMove();
    right = null;
  }
  canvas.addEventListener('pointerdown', e => {
    if (!active() || e.pointerType === 'mouse') return;
    if (e.clientX < innerWidth / 2) {
      if (left !== null) return;
      left = e.pointerId;
      originX = e.clientX;
      originY = e.clientY;
      ring.style.left = `${originX}px`;
      ring.style.top = `${originY}px`;
      knob.style.transform = '';
      ring.hidden = false;
    } else {
      if (right !== null) return;
      right = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    if (!active()) return;
    if (e.pointerId === left) {
      const dx = e.clientX - originX, dy = e.clientY - originY;
      const distance = Math.hypot(dx, dy);
      const scale = Math.min(1, Math.max(0, (distance - 6) / 38)) / Math.max(distance, 1);
      stick.x = dx * scale;
      stick.y = -dy * scale;
      stick.boost = distance > 52;
      ring.classList.toggle('boost', stick.boost);
      knob.style.transform = `translate(${stick.x * 40}px, ${-stick.y * 40}px)`;
    } else if (e.pointerId === right) {
      player.turn((e.clientX - lastX) * 0.006, (e.clientY - lastY) * 0.006);
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  function release(e) {
    if (e.pointerId === left) releaseMove();
    if (e.pointerId === right) right = null;
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, release);
  for (const event of ['blur', 'resize', 'pagehide']) addEventListener(event, reset);
  document.addEventListener('visibilitychange', reset);
  $('game-settings').addEventListener('click', reset);

  // Pointer down works while another finger holds the joystick. Keep keyboard
  // and assistive clicks, but don't fire a second time on synthetic tap clicks.
  function bind(id, action) {
    const button = $(id);
    button.onpointerdown = e => {
      if (e.button !== 0 || !active()) return;
      e.preventDefault();
      action();
    };
    button.onclick = e => { if (e.detail === 0 && active()) action(); };
  }
  bind('jump', player.jump);
  bind('ride', player.ride);
  bind('sit', player.toggleSit);
  bind('act', activities.press);
  bind('act-play', () => activities.hold(true));
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'click']) $('act-play').addEventListener(event, () => activities.hold(false));
  bind('switch-ride', () => player.setMode(player.getMode() === 'bike' ? 'scooter' : 'bike'));
  // Open after the tap has finished, or its click can land on a shuttle stop.
  $('touch-map').onclick = () => { if (active()) map.setOpen(true); };
  $('touch-map').onpointerdown = e => {
    // Secondary touches (while steering) don't generate a click.
    if (!e.isPrimary && active()) map.setOpen(true);
  };
  return reset;
}
