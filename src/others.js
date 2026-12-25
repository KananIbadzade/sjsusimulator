// others.js: the other visitors as one sees them: their characters (crowd.js), the names above the heads, their dots for the
// maps, and the seats that they use. The connection itself is live.js.
import * as THREE from 'three';
import { createCrowd } from './crowd.js';
import { inside } from './geom.js';
import { gowned } from './avatar.js';
import { poseAt } from './photo_spot.js';
import { WAVES } from './moves.js';
import { DELAY } from './live_motion.js';

const NAMES = 12, NAME_FULL = 18, NAME_END = 60; // the nearest names; clear up to 18 m, gone at 60 m
const TOP = { foot: 2, bike: 2.15, scooter: 2.15, fly: 2.1, sit: 1.6, swim: 0.75, lie: 0.8 }; // the name's height over y
const SPEAK = 30, BUBBLES = 6, GOWNS = 6;         // metres to whom one sees speak; speech bubbles and gowns at one time
const SORT = 0.25;                                // seconds between two looks at who is nearest

export function createOthers({ live, camera, buildings, seats, host, max }) {
  const crowd = createCrowd({ max }), robes = createCrowd({ max: GOWNS, wear: 'gown', far: 120 }), group = new THREE.Group(), show = { people: true, names: true, chat: true };
  group.add(crowd.group, robes.group);
  const slots = new Map(), free = Array.from({ length: max }, (_, i) => max - 1 - i); // id -> number in the crowd
  const places = [];     // [x, z] of everybody, for the maps
  const tags = Array.from({ length: NAMES }, () => {
    const el = document.createElement('div');
    el.className = 'name-tag';
    el.dir = 'auto';
    el.hidden = true;
    host.append(el);
    return { el, p: null, behind: false, text: '' };
  });
  const bubbles = Array.from({ length: BUBBLES }, () => { const el = document.createElement('div'); el.className = 'speech'; el.dir = 'auto'; el.hidden = true; host.append(el); return el; });
  const words = new Map(); // id -> { text, until }: what somebody says now, in seconds of `time`
  let time = 0;
  live.listen((what, m) => { const p = what === 'move' && live.people.get(m.id); if (p && WAVES[m.move]) p.move = { ...WAVES[m.move], t: -DELAY / 1000 }; });
  const sitting = new Map(); // id -> the spot in seats.js
  const v = new THREE.Vector3();
  let wait = 0, turn = 0;

  // Nobody else can take the seat of a visitor. On a bench without a back the hips may be on the other side.
  function takeSeat(id, { x, z }) {
    let best = null, d = 0.6;
    for (const s of seats.spots) {
      const fx = -Math.sin(s.yaw) * (s.seat.back || 0), fz = -Math.cos(s.yaw) * (s.seat.back || 0);
      const to = Math.min(Math.hypot(s.x - x, s.z - z), Math.hypot(s.x - fx - x, s.z - fz - z));
      if (to < d) { d = to; best = s; }
    }
    if (best?.by) return; // both sat down at the same moment
    if (best) best.by = 'visitor';
    sitting.set(id, best);
  }
  function leaveSeat(id) {
    const s = sitting.get(id);
    if (s) s.by = null;
    sitting.delete(id);
  }

  function sort(pos, most) {
    const all = show.people ? [...live.people.values()].filter(p => p.person.mode) : [];
    for (const p of all) p.far = Math.hypot(p.person.x - pos.x, p.person.z - pos.z);
    all.sort((a, b) => a.far - b.far);
    const shown = new Set(all.slice(0, most).map(p => p.id));
    for (const [id, i] of slots) if (!shown.has(id)) { crowd.hide(i); free.push(i); slots.delete(id); }
    for (const id of shown) if (!slots.has(id)) slots.set(id, free.pop());
    if (seats) {
      for (const id of [...sitting.keys()]) if (!all.some(p => p.id === id && p.person.mode === 'sit')) leaveSeat(id);
      for (const p of all) if (p.person.mode === 'sit' && !sitting.has(p.id)) takeSeat(p.id, p.person);
    }
    // A name keeps its tag while it can, so that nothing has to be written again.
    const near = show.names ? all.slice(0, NAMES).filter(p => p.far < NAME_END && slots.has(p.id)) : [];
    for (const t of tags) if (!near.includes(t.p)) t.p = null;
    for (const p of near) if (!tags.some(t => t.p === p)) { const t = tags.find(q => !q.p); t.p = p; t.behind = hidden(p.person); }
  }

  // Is a building between the camera and the head? Looks every 1.5 m.
  function hidden({ x, y, z, mode }) {
    const c = camera.position, dx = x - c.x, dy = y + TOP[mode] - c.y, dz = z - c.z, n = Math.ceil(Math.hypot(dx, dy, dz) / 1.5);
    for (let i = 1; i < n; i++) {
      const px = c.x + dx * i / n, py = c.y + dy * i / n, pz = c.z + dz * i / n;
      for (const b of buildings.grid.at(px, pz)) if (py < b.top && py > b.base - 3 && inside(b.collide || b.rings, px, pz)) return true;
    }
    return false;
  }

  function drawTags() {
    camera.updateMatrixWorld(); // it has just moved
    const t = tags[turn = (turn + 1) % NAMES]; // one look for a building per frame is enough
    if (t.p) t.behind = hidden(t.p.person);
    for (const { el, p, behind } of tags) {
      let alpha = 0;
      if (p && !behind) {
        const { x, y, z, mode } = p.person;
        v.set(x, y + TOP[mode], z);
        const d = v.distanceTo(camera.position);
        v.project(camera);
        if (v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) alpha = Math.min(1, (NAME_END - d) / (NAME_END - NAME_FULL));
      }
      if (el.hidden !== alpha <= 0) el.hidden = alpha <= 0;
      if (alpha <= 0) continue;
      if (el.textContent !== p.name) el.textContent = p.name;
      el.style.opacity = alpha.toFixed(2);
      el.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  // What people near the visitor say, over their heads.
  function drawBubbles(pos) {
    let n = 0;
    for (const [id, w] of words) {
      const p = live.people.get(id);
      if (time > w.until || !p) { words.delete(id); continue; }
      if (n === BUBBLES || !show.chat || !slots.has(id) || Math.hypot(p.person.x - pos.x, p.person.z - pos.z) > SPEAK) continue;
      const tag = tags.find(t => t.p === p), { x, y, z, mode } = p.person;
      v.set(x, y + TOP[mode], z).project(camera);
      if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.1 || tag?.behind) continue;
      const el = bubbles[n++];
      if (el.textContent !== w.text) el.textContent = w.text;
      el.hidden = false;
      el.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight - (show.names ? 26 : 4)).toFixed(1)}px) translate(-50%, -100%)`;
    }
    for (; n < BUBBLES; n++) bubbles[n].hidden = true;
  }

  // The moves of a person and the gown, on top of what the messages say. Returns true if it is drawn in the gown.
  let robed = 0;
  function dress(p, dt) {
    const { person, move } = p;
    person.gesture = ''; person.progress = 0;
    if (move && (move.t += dt) > move.time) p.move = null;
    else if (move && move.t > 0) { person.gesture = move.name; person.progress = move.t / move.time; }
    if (!person.gown || robed === GOWNS) return false;
    if (p.own !== person.outfit) { p.own = person.outfit; p.robe = gowned(person.outfit); }
    const pose = poseAt(Date.now() / 1000), posing = !person.gesture && !person.speed;
    robes.set(robed++, { ...person, outfit: p.robe, ...(posing && { gesture: pose.name, progress: pose.progress }) });
    return true;
  }

  // Once per frame, after the camera has moved. most: how many characters this device can draw.
  function update(dt, pos, most = max) {
    live.update();
    time += dt; robed = 0;
    if ((wait -= dt) <= 0) { wait = SORT; sort(pos, Math.min(max, most)); }
    for (const [id, i] of slots) {
      const p = live.people.get(id);
      if (p && dress(p, dt)) crowd.hide(i);
      else if (p) crowd.set(i, p.person); else { crowd.hide(i); free.push(i); slots.delete(id); leaveSeat(id); }
    }
    for (const t of tags) if (t.p && live.people.get(t.p.id) !== t.p) t.p = null;
    for (let i = robed; i < GOWNS; i++) robes.hide(i);
    crowd.update(dt, camera.position); robes.update(dt, camera.position);
    drawTags();
    drawBubbles(pos);
    places.length = 0;
    if (!show.people) return;
    for (const p of live.people.values()) if (p.person.mode) places.push([p.person.x, p.person.z]);
    places.push(...live.dots.values());
  }

  // Who is drawn at this place of the page, at most `most` pixels beside it and `reach` metres from the visitor?
  function pick(px, py, most, reach) {
    let best = null, least = most;
    for (const id of slots.keys()) {
      const p = live.people.get(id);
      if (!p || !(p.far < reach)) continue;
      const { x, y, z, mode } = p.person, at = up => { v.set(x, y + up, z).project(camera); return v.z < 1 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; }, a = at(0.1), b = at(TOP[mode]);
      if (!a || !b) continue;
      const k = Math.max(0, Math.min(1, (py - b[1]) / (a[1] - b[1] || 1))), d = Math.hypot(px - b[0] - (a[0] - b[0]) * k, py - b[1] - (a[1] - b[1]) * k);
      if (d < least + (a[1] - b[1]) * 0.12) { best = p; least = d; }
    }
    return best;
  }

  return { group, show, places, pick, shows: id => slots.has(id), update, refresh() { wait = 0; },
    say(id, text) { words.set(id, { text, until: time + Math.min(12, 4 + text.length * 0.06) }); }, hush: id => words.delete(id) };
}
