// minimap.js: pre-painted SJSU minimap (rotated crop each frame) + Full Campus Map (M) with South Campus Shuttle.
import { palette } from './look.js';
import { toPts } from './geom.js';
import { SOUTH_DOCK } from './vehicles.js';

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

export function createMinimap({ data, streets, field, playing, miniCanvas, fullCanvas, modalEl, stopsEl, onOpen, onTravel }) {
  // Bake the entire 3.2 km × 3.2 km campus once onto a 768 × 768 offscreen canvas.
  const S = 768;
  const map = document.createElement('canvas');
  map.width = map.height = S;
  const ctx = map.getContext('2d');
  const scale = S / Math.max(field.W, field.D);
  const toX = x => (x - field.x0) * scale;
  const toY = z => (z - field.z0) * scale;
  const trace = r => { ctx.moveTo(toX(r[0][0]), toY(r[0][1])); for (const p of r) ctx.lineTo(toX(p[0]), toY(p[1])); ctx.closePath(); };

  ctx.fillStyle = '#dce6cf';
  ctx.fillRect(0, 0, S, S);
  for (const k of ['grass', 'park', 'wood', 'pitch', 'paving', 'water']) {
    ctx.fillStyle = palette[k];
    for (const a of data.areas) if (a.k === k) { ctx.beginPath(); a.rings.map(toPts).forEach(trace); ctx.fill('evenodd'); }
  }
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const k of ['road', 'path']) {
    ctx.strokeStyle = k === 'road' ? '#7b8289' : '#ebe5d9';
    for (const p of data.paths) if (p.k === k) {
      const pts = toPts(p.p);
      ctx.lineWidth = Math.max(1, p.w * scale);
      for (const run of k === 'road' && streets ? streets.outside(pts) : [pts]) { // the old width, off the measured streets
        ctx.beginPath(); ctx.moveTo(toX(run[0][0]), toY(run[0][1]));
        for (const q of run) ctx.lineTo(toX(q[0]), toY(q[1]));
        ctx.stroke();
      }
    }
  }
  // after the paths: bike lanes and crossings on the road are ways too, and would hide its width
  if (streets) for (const ring of roadRings(streets)) { ctx.fillStyle = '#7b8289'; ctx.beginPath(); trace(ring); ctx.fill(); }
  for (const b of data.buildings) {
    ctx.fillStyle = b.name && LANDMARK_RE.test(b.name) ? '#0055a2' : '#c6bfb2';
    ctx.beginPath(); b.rings.map(toPts).forEach(trace); ctx.fill('evenodd');
  }

  const mCtx = miniCanvas.getContext('2d');
  const fCtx = fullCanvas.getContext('2d');
  const mw = miniCanvas.width, mh = miniCanvas.height;
  let open = false;

  // Populate shuttle fast-travel list once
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
    btn.addEventListener('click', () => { setOpen(false); onTravel(s.x, s.z); });
    stopsEl.appendChild(btn);
  }

  function setOpen(next) {
    open = next;
    if (open) onOpen();
    modalEl.classList.toggle('open', open);
    if (open && document.pointerLockElement) document.exitPointerLock?.();
  }

  miniCanvas.addEventListener('click', () => setOpen(!open));
  modalEl.querySelector('.close-map')?.addEventListener('click', () => setOpen(false));
  addEventListener('keydown', e => {
    if (!playing()) return;
    if (e.code === 'KeyM') setOpen(!open);
    else if (e.code === 'Escape' && open) setOpen(false);
  });

  // Render rotated minimap crop (up = camera look direction) + full map when open.
  function update(pos, camYaw) {
    const px = toX(pos.x), py = toY(pos.z);
    mCtx.save();
    mCtx.clearRect(0, 0, mw, mh);
    mCtx.translate(mw / 2, mh / 2);
    mCtx.rotate(camYaw);
    const zoom = 2.4; // ~280 m across the minimap
    mCtx.scale(zoom, zoom);
    mCtx.drawImage(map, -px, -py);
    mCtx.restore();

    // Spartan Gold heading arrow at center
    mCtx.save();
    mCtx.translate(mw / 2, mh / 2);
    mCtx.fillStyle = '#0055a2';
    mCtx.beginPath(); mCtx.arc(0, 0, 7, 0, Math.PI * 2); mCtx.fill();
    mCtx.fillStyle = '#e5a823';
    mCtx.beginPath(); mCtx.moveTo(0, -6); mCtx.lineTo(4.5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-4.5, 5); mCtx.closePath(); mCtx.fill();
    mCtx.restore();

    if (open) {
      const fw = fullCanvas.width, fh = fullCanvas.height;
      fCtx.clearRect(0, 0, fw, fh);
      fCtx.drawImage(map, 0, 0, fw, fh);
      const sx = fw / S, sy = fh / S;
      for (const s of SHUTTLE_STOPS) {
        fCtx.fillStyle = '#0055a2';
        fCtx.beginPath(); fCtx.arc(toX(s.x) * sx, toY(s.z) * sy, 5, 0, Math.PI * 2); fCtx.fill();
        fCtx.strokeStyle = '#fff'; fCtx.lineWidth = 1.5; fCtx.stroke();
      }
      fCtx.fillStyle = '#e5a823';
      fCtx.beginPath(); fCtx.arc(px * sx, py * sy, 7, 0, Math.PI * 2); fCtx.fill();
      fCtx.strokeStyle = '#142233'; fCtx.lineWidth = 2; fCtx.stroke();
    }
  }

  return { update, setOpen, isOpen: () => open };
}
