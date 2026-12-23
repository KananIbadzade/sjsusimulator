// greeter_talk.js: the people with a clipboard (campus_life.js) talk. The nearest one says hello, then tells one line after the other
// (greeter_lines.js) in a speech bubble above the head, as long as the visitor stays.
import * as THREE from 'three';
import { WELCOMES, LINES } from './greeter_lines.js';

const HEAD = 2.25, FAR = 25;    // metres: the tip of the bubble over the ground, and the longest view of one
const STEP = 7;                 // the way through the list, so that history, places and tips take turns
const KEY = 'sjsu.greeters';
export const readingTime = text => 2.4 + text.length * 0.055; // seconds

// Who says what. seen: the numbers of the lines that this visitor knows. No line comes twice before all were told.
export function createScript(seen = new Set(), lines = LINES) {
  const order = lines.map((_, i) => i * STEP % lines.length);
  let hello = 0, last = -1;
  return {
    seen,
    welcome: () => WELCOMES[hello++ % WELCOMES.length],
    next(station) {
      if (order.every(i => seen.has(i))) seen.clear();
      const open = order.filter(i => !seen.has(i) && i !== last);
      last = open.find(i => lines[i].at?.includes(station)) ?? open[0];
      seen.add(last);
      return lines[last].text;
    },
  };
}

export function createGreeterTalk({ el, camera }) {
  let known = [];
  try { known = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* Storage may be disabled. */ }
  const script = createScript(new Set(known.filter(i => i < LINES.length))), met = new Set(), v = new THREE.Vector3();
  let speaker = null, left = 0, wide = 0, high = 0;

  function say(text) {
    el.textContent = text;
    el.hidden = false; // or it has no size
    wide = el.offsetWidth / 2 + 8; high = el.offsetHeight + 8;
    left = readingTime(text);
  }
  function tell() {
    say(script.next(speaker));
    try { localStorage.setItem(KEY, JSON.stringify([...script.seen])); } catch { /* Then only for this visit. */ }
  }

  // greeter: { station, x, y, z } of the one who reaches out to the visitor, or null
  function update(dt, greeter) {
    if (!greeter) { speaker = null; el.hidden = true; return; }
    if (greeter.station !== speaker) {
      speaker = greeter.station;
      if (met.has(speaker)) tell(); else say(script.welcome());
      met.add(speaker);
    } else if ((left -= dt) <= 0) tell();

    camera.updateMatrixWorld(); // it has just moved
    v.set(greeter.x, greeter.y + HEAD, greeter.z);
    const near = v.distanceTo(camera.position) < FAR;
    v.project(camera);
    el.hidden = !near || v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.2;
    if (el.hidden) return;
    // Whole on the screen; the tip still points at the head.
    const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, at = Math.min(Math.max(x, wide), Math.max(wide, innerWidth - wide));
    el.style.setProperty('--tip', `${Math.max(16 - wide, Math.min(wide - 16, x - at)).toFixed(1)}px`);
    el.style.transform = `translate(${at.toFixed(1)}px, ${Math.max(y, high).toFixed(1)}px) translate(-50%, -100%)`;
  }
  return { update };
}
