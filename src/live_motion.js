// live_motion.js: smooth movement for other people. Their places arrive a few times a second; the page draws 60 frames.
// So everybody is shown a moment in the past, between two places that have both arrived. Nothing is guessed, so nobody
// runs through a wall and slides back.
import { SEND_MS } from './live_format.js';

export const DELAY = 550;  // ms: one send, one beat of the server, and some room for an uneven connection
const JUMP = 25;           // metres between two places: more is a trip by map, and nobody slides across the campus
const KEEP = 12;           // places remembered
const FLIP_MS = 720;       // as in player.js

const mix = (a, b, k) => a + (b - a) * k;
const turn = (a, b, k) => { const d = b - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * k; };

export function createTrack() {
  const places = []; // { t, x, y, z, yaw, mode, boost, ground, seat }, oldest first
  let floor = 0, flipAt = -Infinity; // the last height on the ground; when the last flip began

  function push(t, state) {
    const last = places.at(-1);
    if (last && t <= last.t) return;
    // After a rest there is a long gap: the person stood until just before the new place.
    if (last && t - last.t > 2.5 * SEND_MS) places.push({ ...last, t: t - SEND_MS });
    places.push({ t, ...state });
    // The messages do not name a flip. But whoever goes up again in the middle of the air has jumped a second time.
    if (state.ground || state.mode !== 'foot') floor = state.y;
    const [a, b, c] = places.slice(-3);
    if (c && b.mode === 'foot' && !b.ground && !c.ground && b.y > floor + 0.6 && c.y > b.y) {
      const before = (b.y - a.y) / (b.t - a.t) * 1000, now = (c.y - b.y) / (c.t - b.t) * 1000, fall = 16 * (c.t - a.t) / 2000;
      if (now - (before - fall) > 2.5 && t - flipAt > FLIP_MS) flipAt = b.t;
    }
    while (places.length > KEEP) places.shift();
  }

  // Writes the person at time t into `out`, in the shape that crowd.js draws. The speeds come from the movement itself.
  function at(t, out) {
    let i = places.length - 1;
    while (i > 0 && places[i].t > t) i--;
    const a = places[i], b = places[i + 1];
    const apart = b ? Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) : 0;
    const k = b && apart < JUMP ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    const to = k ? b : a, perSecond = k ? 1000 / (b.t - a.t) : 0;
    out.x = mix(a.x, to.x, k); out.y = mix(a.y, to.y, k); out.z = mix(a.z, to.z, k);
    out.yaw = turn(a.yaw, to.yaw, k);
    out.flip = t > flipAt && t < flipAt + FLIP_MS && !a.ground ? (t - flipAt) / FLIP_MS : 0;
    out.mode = a.mode; out.boost = a.boost; out.ground = a.ground; out.seat = a.seat; out.gown = a.gown;
    const vx = (to.x - a.x) * perSecond, vy = (to.y - a.y) * perSecond, vz = (to.z - a.z) * perSecond;
    out.speed = Math.hypot(vx, vz, a.mode === 'fly' ? vy : 0);
    out.vFwd = -vx * Math.sin(out.yaw) - vz * Math.cos(out.yaw);
    out.vRight = vx * Math.cos(out.yaw) - vz * Math.sin(out.yaw);
    return out;
  }

  return { push, at };
}
