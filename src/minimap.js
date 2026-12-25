// minimap.js: pre-painted SJSU minimap (rotated crop each frame) + the big map (M): zoom, pan, search, and click to travel.
import { palette } from './look.js';
import { toPts, inside } from './geom.js';
import { SOUTH_DOCK } from './vehicles.js';
import { lookupPlace, buildingName } from './sjsu_places.js';
import { listPlaces, createSearchBox } from './place_search.js';

export const SHUTTLE_STOPS = [
  { label: '7th St Plaza (Main Spawn)', code: '7TH ST', x: 0, z: 0 },
  { label: 'Tower Hall & Tower Lawn', code: 'TH', x: -185, z: 22 },
  { label: 'Dr. Martin Luther King, Jr. Library', code: 'KING', x: -278, z: -13 },
  { label: 'College of Engineering', code: 'ENG', x: -58, z: -127 },
  { label: 'Diaz Compean Student Union', code: 'SU', x: 49, z: -105 },
  { label: 'ISB & Duncan Hall (Shuttle Stop)', code: 'ISB', x: -105, z: 250 },
  { label: 'SRAC & Event Center', code: 'SRAC', x: 96, z: 50 },
  // Land 5 m from the rack, clear of its footprint but inside the 8 m pickup radius.
  { label: 'South Campus / CEFCU Stadium Shuttle', code: 'CEFCU', x: SOUTH_DOCK.x + 3, z: SOUTH_DOCK.z + 4 },
];

const LANDMARK_RE = /tower hall|washington square|martin luther king|engineering|student union|interdisciplinary|spartan recreation|cefcu|athletics center/i;

// The measured road between the curbs, junction by junction (street_edges.js).
export const roadRings = streets => streets.junctions.map(J => J.lines.flatMap(c => c.line.map(s => s.p)));

// The map as shapes in world metres, bottom to top: { color, path, w } with w for a line. Both maps draw from it.
function mapShapes(data, streets) {
  const shapes = [], fills = new Map();
  const shape = (color, w) => { const s = { color, w, path: new Path2D() }; shapes.push(s); return s.path; };
  const line = (path, pts, close) => { pts.forEach((p, i) => (i ? path.lineTo(...p) : path.moveTo(...p))); if (close) path.closePath(); };
  // A path gets slower with each line in it: a new one after every 100 shapes.
  const fill = (color, rings) => { const f = fills.get(color); if (!f || f.n >= 100) fills.set(color, { path: shape(color), n: 0 }); const to = fills.get(color); to.n++; for (const r of rings) line(to.path, r, true); };
  for (const k of ['grass', 'park', 'wood', 'pitch', 'paving', 'water']) for (const a of data.areas) if (a.k === k) fill(palette[k], a.rings.map(toPts));
  for (const k of ['road', 'path']) {
    const widths = new Map();
    for (const p of data.paths) if (p.k === k) {
      const pts = toPts(p.p);
      if (!widths.has(p.w)) widths.set(p.w, shape(k === 'road' ? '#7b8289' : '#ebe5d9', p.w));
      for (const run of k === 'road' && streets ? streets.outside(pts) : [pts]) line(widths.get(p.w), run); // the old width, off the measured streets
    }
  }
  // after the paths: bike lanes and crossings on the road are ways too, and would hide its width
  if (streets) fill('#7b8289', roadRings(streets));
  for (const b of data.buildings) fill(b.name && LANDMARK_RE.test(b.name) ? '#0055a2' : '#c6bfb2', b.rings.map(toPts));
  return shapes;
}

export function createMinimap({ data, streets, field, buildings, landing, playing, miniCanvas, fullCanvas, modalEl, stopsEl, onOpen, onTravel }) {
  const shapes = mapShapes(data, streets), $ = sel => modalEl.querySelector(sel);
  // Draw the shapes so that world point (x, z) lands on pixel (0, 0), at k pixels per metre; no line gets thinner than thin pixels.
  function paint(ctx, x, z, k, thin = 1) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#dce6cf';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(k, 0, 0, k, -x * k, -z * k);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of shapes) {
      if (s.w) { ctx.strokeStyle = s.color; ctx.lineWidth = Math.max(thin / k, s.w); ctx.stroke(s.path); } else { ctx.fillStyle = s.color; ctx.fill(s.path); }
    }
  }
  // Bake the entire 3.2 km × 3.2 km campus once onto a 768 × 768 offscreen canvas for the small map.
  const S = 768;
  const map = document.createElement('canvas');
  map.width = map.height = S;
  const scale = S / Math.max(field.W, field.D);
  const toX = x => (x - field.x0) * scale;
  const toY = z => (z - field.z0) * scale;
  paint(map.getContext('2d'), field.x0, field.z0, scale);

  const mCtx = miniCanvas.getContext('2d');
  const fCtx = fullCanvas.getContext('2d');
  const mw = miniCanvas.width, mh = miniCanvas.height;
  const isOpen = () => modalEl.open;

  // ---- the big map: x, z in the middle, k CSS pixels per metre. The sheet holds the drawn shapes until the view changes.
  const view = { x: 0, z: 0, k: 1 }, sheet = document.createElement('canvas'), tip = $('#map-tip'), allBtn = $('#map-all');
  let dirty = true, marked = null, home = null, camYaw = 0, width = 0, height = 0, whole = false;
  const toPx = (x, z) => [(x - view.x) * view.k + width / 2, (z - view.z) * view.k + height / 2];
  const toWorld = (px, py) => [(px - width / 2) / view.k + view.x, (py - height / 2) / view.k + view.z];

  function setView(x, z, k) {
    const fit = Math.min(width / field.W, height / field.D), middle = (v, from, size, half) => size <= 2 * half ? from + size / 2 : Math.min(from + size - half, Math.max(from + half, v));
    view.k = Math.min(8, Math.max(fit, k));
    view.x = middle(x, field.x0, field.W, width / 2 / view.k);
    view.z = middle(z, field.z0, field.D, height / 2 / view.k);
    whole = view.k < fit * 1.05;
    allBtn.textContent = whole ? 'Main campus' : 'Whole area';
    tip.hidden = true;
    dirty = true;
  }
  const showCampus = () => setView(0, 0, Math.min(width, height) / 850); // 850 m: the main campus from 4th to 10th Street
  function zoom(f, px = width / 2, py = height / 2) {
    home = null;
    const [x, z] = toWorld(px, py), k = view.k;
    setView(view.x, view.z, k * f);
    setView(x - (px - width / 2) / view.k, z - (py - height / 2) / view.k, view.k); // the point under the pointer stays there
  }

  function travel(spot) {
    if (!spot) return;
    setOpen(false);
    onTravel(spot);
  }
  const goTo = p => travel(p.rec ? landing.beside(p.rec) : landing.near(p.x, p.z, camYaw));

  // What is under a pointer: a dot, else a building, else the open ground. A finger gets a wider dot, except over a named building.
  function hit(px, py, finger) {
    const [x, z] = toWorld(px, py), at = buildings.grid.at(x, z).filter(b => !b.extra && inside(b.rings, x, z));
    const rec = at.find(buildingName) || at[0], name = rec && buildingName(rec), reach = finger && !name ? 14 : 11;
    let best = null;
    for (const s of SHUTTLE_STOPS) { const [a, b] = toPx(s.x, s.z), d = Math.hypot(a - px, b - py); if (d < reach && (!best || d < best.d)) best = { d, s }; }
    if (best) return { ...best.s, title: best.s.label };
    return { x, z, rec, title: name && lookupPlace(name).title };
  }

  // Populate the list of popular places once
  stopsEl.replaceChildren();
  for (const s of SHUTTLE_STOPS) {
    const btn = document.createElement('button');
    btn.className = 'stop-btn';
    const code = document.createElement('span');
    code.className = 'stop-code';
    code.textContent = s.code;
    const label = document.createElement('span');
    label.textContent = s.label;
    btn.append(code, label);
    btn.addEventListener('click', () => goTo(s));
    stopsEl.appendChild(btn);
  }

  const input = $('#place-search');
  const search = createSearchBox({
    input, list: $('#place-results'), status: $('#place-status'), places: () => listPlaces(data, SHUTTLE_STOPS),
    onPick: p => goTo({ ...p, rec: p.id && buildings.records.find(b => b.id === p.id) }),
    onMark: p => {
      marked = p && { ...p, rec: p.id && buildings.records.find(b => b.id === p.id) };
      home ||= { ...view }; // where the visitor was looking: the map returns there when it can
      setView(home.x, home.z, home.k);
      if (!p) { home = null; return; }
      const [px, py] = toPx(p.x, p.z);
      if (px < 30 || py < 30 || px > width - 30 || py > height - 30) setView(p.x, p.z, view.k);
    },
  });

  function setOpen(next) {
    if (next === isOpen()) return;
    if (!next) { modalEl.close(); return; }
    onOpen();
    document.exitPointerLock?.();
    modalEl.showModal();
    [width, height] = [fullCanvas.clientWidth, fullCanvas.clientHeight];
    showCampus();
    if (document.body.classList.contains('touch')) modalEl.focus(); else input.focus(); // no keyboard over the map on a phone
  }
  modalEl.addEventListener('close', () => {
    search.clear();
    sheet.width = sheet.height = 0; // give the memory back
    document.getElementById('view').focus({ preventScroll: true });
  });
  // No key pressed in the map may reach the game.
  modalEl.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); if (!search.clear()) setOpen(false); }
    else if (e.code === 'KeyM' && e.target !== input && !e.repeat) setOpen(false);
  });
  addEventListener('keydown', e => {
    if (!playing() || e.code !== 'KeyM' || e.repeat) return;
    e.preventDefault(); // or the M lands in the search field
    setOpen(!isOpen());
  });
  miniCanvas.addEventListener('click', () => setOpen(true));
  $('.close-map').addEventListener('click', () => setOpen(false));
  $('#map-in').addEventListener('click', () => zoom(1.6));
  $('#map-out').addEventListener('click', () => zoom(1 / 1.6));
  allBtn.addEventListener('click', () => { home = null; if (whole) showCampus(); else setView(0, 0, 0); });

  // ---- pointers on the big map: one drags or clicks, two pinch
  const fingers = new Map();
  let from = null, moved = false;
  const spotOf = e => { const r = fullCanvas.getBoundingClientRect(); return [e.clientX - r.left - fullCanvas.clientLeft, e.clientY - r.top - fullCanvas.clientTop]; };
  fullCanvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    fullCanvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, spotOf(e));
    moved = fingers.size > 1;
    from = spotOf(e);
  });
  fullCanvas.addEventListener('pointermove', e => {
    const p = spotOf(e), old = fingers.get(e.pointerId);
    if (!old) { if (e.pointerType === 'mouse') showTip(p); return; }
    if (!moved && Math.hypot(p[0] - from[0], p[1] - from[1]) < (e.pointerType === 'mouse' ? 5 : 10)) return;
    moved = true;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    fingers.set(e.pointerId, p);
    if (other) {
      const mid = q => [(q[0] + other[0]) / 2, (q[1] + other[1]) / 2], span = q => Math.max(20, Math.hypot(q[0] - other[0], q[1] - other[1]));
      zoom(span(p) / span(old), ...mid(old));
    }
    const share = other ? 2 : 1;
    home = null;
    setView(view.x - (p[0] - old[0]) / share / view.k, view.z - (p[1] - old[1]) / share / view.k, view.k);
  });
  fullCanvas.addEventListener('pointerup', e => { if (fingers.delete(e.pointerId) && !moved) goTo(hit(...from, e.pointerType !== 'mouse')); });
  for (const type of ['pointercancel', 'lostpointercapture']) fullCanvas.addEventListener(type, e => fingers.delete(e.pointerId));
  fullCanvas.addEventListener('pointerleave', () => { tip.hidden = true; });
  fullCanvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : 1))) * (e.ctrlKey ? 0.012 : 0.004)), ...spotOf(e)); // ctrl: a pinch on a trackpad
  }, { passive: false });
  function showTip([px, py]) {
    const { title } = hit(px, py);
    tip.hidden = !title;
    if (!title) return;
    tip.textContent = title;
    tip.style.left = `${Math.min(Math.max(px, tip.offsetWidth / 2 + 4), width - tip.offsetWidth / 2 - 4)}px`;
    tip.style.top = `${py < 44 ? py + 20 : py - 36}px`;
  }

  function dot(x, z, r, fill, stroke, line) {
    fCtx.beginPath(); fCtx.arc(...toPx(x, z), r, 0, Math.PI * 2);
    fCtx.fillStyle = fill; fCtx.fill();
    fCtx.strokeStyle = stroke; fCtx.lineWidth = line; fCtx.stroke();
  }
  function drawBig(pos, others) {
    const dpr = Math.min(2, devicePixelRatio || 1), cw = fullCanvas.clientWidth, ch = fullCanvas.clientHeight;
    if (cw !== width || ch !== height) { width = cw; height = ch; setView(view.x, view.z, view.k); }
    const w = Math.round(width * dpr), h = Math.round(height * dpr);
    if (sheet.width !== w || sheet.height !== h) { sheet.width = fullCanvas.width = w; sheet.height = fullCanvas.height = h; dirty = true; }
    if (dirty) paint(sheet.getContext('2d'), ...toWorld(0, 0), view.k * dpr, dpr);
    dirty = false;
    fCtx.setTransform(1, 0, 0, 1, 0, 0);
    fCtx.drawImage(sheet, 0, 0);
    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const s of SHUTTLE_STOPS) dot(s.x, s.z, 6, '#0055a2', '#fff', 1.5);
    for (const [x, z] of others) dot(x, z, 5, '#082542', '#fff', 1.5); // other visitors
    dot(pos.x, pos.z, 7, '#e5a823', '#142233', 2);
    if (marked) {
      if (marked.rec) {
        fCtx.beginPath();
        for (const r of marked.rec.rings) { r.forEach((p, i) => (i ? fCtx.lineTo(...toPx(...p)) : fCtx.moveTo(...toPx(...p)))); fCtx.closePath(); }
        fCtx.fillStyle = '#e5a823'; fCtx.fill('evenodd');
        fCtx.strokeStyle = '#082542'; fCtx.lineWidth = 2; fCtx.stroke();
      }
      dot(marked.x, marked.z, 13, '#e5a82340', '#082542', 3);
      dot(marked.x, marked.z, 4, '#082542', '#fff', 1.5);
    }
  }

  // Render rotated minimap crop (up = camera look direction) + full map when open.
  function update(pos, yaw, others = []) {
    camYaw = yaw;
    const px = toX(pos.x), py = toY(pos.z);
    mCtx.save();
    mCtx.clearRect(0, 0, mw, mh);
    mCtx.translate(mw / 2, mh / 2);
    mCtx.rotate(camYaw);
    const zoom = 2.4; // ~280 m across the minimap
    mCtx.scale(zoom, zoom);
    mCtx.drawImage(map, -px, -py);
    mCtx.fillStyle = '#082542'; mCtx.strokeStyle = '#fff'; mCtx.lineWidth = 0.6;
    for (const [x, z] of others) {
      if (Math.abs(x - pos.x) + Math.abs(z - pos.z) > 280) continue;
      mCtx.beginPath(); mCtx.arc(toX(x) - px, toY(z) - py, 1.7, 0, Math.PI * 2); mCtx.fill(); mCtx.stroke();
    }
    mCtx.restore();

    // Spartan Gold heading arrow at center
    mCtx.save();
    mCtx.translate(mw / 2, mh / 2);
    mCtx.fillStyle = '#0055a2';
    mCtx.beginPath(); mCtx.arc(0, 0, 7, 0, Math.PI * 2); mCtx.fill();
    mCtx.fillStyle = '#e5a823';
    mCtx.beginPath(); mCtx.moveTo(0, -6); mCtx.lineTo(4.5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-4.5, 5); mCtx.closePath(); mCtx.fill();
    mCtx.restore();

    if (isOpen()) drawBig(pos, others);
  }

  return { update, setOpen, isOpen };
}
