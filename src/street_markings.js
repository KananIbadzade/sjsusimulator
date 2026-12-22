// street_markings.js: paint on the measured streets, from data/street_marks.json.
//
// Every item there names its block, its place along and across it, and its source: a map tag, a dated photo or a campus
// drawing. Nothing is drawn that has no source. planMarkings() turns the items into flat shapes on the road; it needs no
// heights. paths_geom.js calls draw() and merges the shapes into its own chunks, so there is no extra draw call. Paint
// lies at the height of the crosswalk bars (street_edges.js), and symbols on green paint a step above that. Red curb is
// a colour of the curb itself: the segments are marked here and street_edges.js draws them.
import { palette } from './look.js';
import { Grid, closest, inside } from './geom.js';
import { bars } from './street_edges.js';
import { addBlockText } from './landmarks/garage_kit.js';

const LIFT = { paint: 0.04, over: 0.068 }, TOL = 0.012; // above heightAt; two layers stay apart by more than twice TOL
const LINE = 0.12, DASH = [3, 9], END = 2.6, STOP = { gap: 1.6, deep: 0.4 }, XBIKE = { bar: 0.6, pitch: 1.2, wide: 1.8 };

// Symbols as four-sided shapes [across, along] in metres, for a driver who comes from below.
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const rod = (ax, ay, bx, by, w = 0.09) => { const L = Math.hypot(bx - ax, by - ay), m = [(ay - by) / L * w / 2, (bx - ax) / L * w / 2]; return [[ax - m[0], ay - m[1]], [bx - m[0], by - m[1]], [bx + m[0], by + m[1]], [ax + m[0], ay + m[1]]]; };
const wheel = x => Array.from({ length: 8 }, (_, i) => { const [a, b] = [i, i + 1].map(k => k * Math.PI / 4), p = (r, t) => [x + r * Math.cos(t), -0.45 + r * Math.sin(t)]; return [p(0.2, a), p(0.29, a), p(0.29, b), p(0.2, b)]; });
const BIKE = [...wheel(-0.4), ...wheel(0.4), rod(-0.4, -0.45, -0.12, 0), rod(-0.12, 0, 0.3, 0), rod(0.4, -0.45, 0.26, 0.16), rod(-0.12, 0, 0.05, -0.42), rod(0.05, -0.42, 0.3, 0), rod(-0.14, 0.16, -0.12, 0), rod(0.2, 0.16, 0.36, 0.16),
  rod(-0.3, 0.7, 0, 1), rod(0.3, 0.7, 0, 1)];
const head = (x, y, dx, dy) => [[x + dx * 0.75, y + dy * 0.75], [x - dy * 0.32, y + dx * 0.32], [x, y], [x + dy * 0.32, y - dx * 0.32]];
const turnTo = side => [rod(0, -0.35, side * 0.38, 0.05, 0.16), head(side * 0.36, 0.05, side, 0)];
const arrow = turn => [box(-0.08, -1.3, 0.08, turn.includes('through') ? 0.6 : -0.3), ...(turn.includes('through') ? [head(0, 0.6, 0, 1)] : []), ...(turn.includes('left') ? turnTo(-1) : []), ...(turn.includes('right') ? turnTo(1) : [])];

// The blocks by name ("San Fernando 8th-9th"), each as a frame: metres along it and across it to world metres.
export function streetFrames(plan) {
  const frames = new Map();
  for (const J of plan.junctions) for (const leg of J.legs) {
    const { block: b } = leg, key = `${b.n} ${b.a}-${b.b}`, f = frames.get(key) || frames.set(key, { L: b.L, ends: [b.L - leg.end, leg.end], cross: [] }).get(key);
    if (!leg.rev) { f.axis = leg.axis; f.l = leg.sides[0].curb; f.r = leg.sides[1].curb; f.leg = leg; f.J = J; if (leg.outer) f.ends = [0, leg.end - 10]; else f.ends = [0, b.L]; }
    const x = J.crossings.find(c => c.leg === leg); // the crossing at this end, as metres from it
    f.cross[leg.rev ? 1 : 0] = x ? x.s + x.width / 2 : Math.max(...J.lines.flatMap(c => c.sides.filter(q => q.leg === leg).map(q => q.from)));
  }
  for (const f of frames.values()) {
    f.off = (at, s) => { const v = +at.slice(1); return at[0] === 'c' ? v : at[0] === 'l' ? v - f.l(s) : f.r(s) - v; };
    f.at = (s, t) => { const { p, u } = f.axis(s); return [p[0] - u[1] * t, p[1] + u[0] * t]; };
    f.from = s => (s === undefined || s === null ? f.cross[0] + END : s < 0 ? f.L + s : s);
    f.to = s => (s === undefined || s === null ? (f.cross[1] === undefined ? f.ends[1] : f.L - f.cross[1] - END) : s < 0 ? f.L + s : s);
  }
  return frames;
}

export function planMarkings(plan, { items }, streets) {
  const frames = streetFrames(plan), shapes = [], painted = [], grid = new Grid(8);
  for (const J of plan.junctions) for (const x of J.crossings) if (x.striped || x.lined) for (const b of bars(J, x)) { const q = [0, 1].map(h => b.map(p => p[h])); grid.add(painted.length, Math.min(...q[0]), Math.min(...q[1]), Math.max(...q[0]), Math.max(...q[1])); painted.push(b); }
  // Paint never covers a crosswalk bar, and stays on the asphalt.
  const near = (ring, p) => inside([ring], ...p) || ring.some((v, i) => closest(...p, ...v, ...ring[(i + 1) % ring.length])[2] < 0.01);
  const onBars = q => [...new Set(q.flatMap(p => grid.at(...p)))].some(i => q.some(p => near(painted[i], p)) || painted[i].some(p => near(q, p)));
  const green = new Grid(8), greens = [], onGreen = q => [...new Set(q.flatMap(p => green.at(...p)))].some(i => q.some(p => near(greens[i], p)) || greens[i].some(p => near(q, p)));
  const onRoad = q => q.every(p => plan.find(...p)?.kind === 'road');
  const white = palette.crosswalk, { yellowPaint: yellow, greenPaint } = palette;
  for (const item of items) {
    const f = frames.get(item.b), { k, at, s, src } = item;
    if (!f) throw new Error(`street_marks.json: no block "${item.b}"`);
    const put = (poly, color, lift = LIFT.paint) => shapes.push({ poly, color, lift, item });
    // a band w wide along [[s, t], ...], cut every 6 m so it follows a bend
    const band = (pts, w, color, lift) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[1] - b[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2];
        for (let q = 0; q < n; q++) { const [c, d] = [q / n, (q + 1) / n].map(v => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]); put([f.at(c[0] - m[0], c[1] - m[1]), f.at(d[0] - m[0], d[1] - m[1]), f.at(d[0] + m[0], d[1] + m[1]), f.at(c[0] + m[0], c[1] + m[1])], color, lift); }
      }
    };
    const line = (o, a, b, color = white) => { // at a set distance from its curb or the axis; the curb may shift along the way
      const n = Math.max(1, Math.ceil((b - a) / 6)), pts = []; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; pts.push([v, f.off(at, v) + o]); } band(pts, LINE, color);
    };
    // a symbol drawn as [across, along] shapes, facing the traffic toward block end "to"
    const symbol = polys => { const c = s < 0 ? f.L + s : s, t = f.off(at, c), d = item.to === 'a' ? -1 : 1; for (const p of polys) put(p.map(([x, y]) => f.at(c + y * d, t + x * d)), white, LIFT.over); };
    const [a, b] = Array.isArray(s) || s === undefined ? [f.from(s?.[0]), f.to(s?.[1])] : [];
    if (item.pts && k === 'solid') band(item.pts, LINE, white);
    else if (k === 'solid') line(0, a, b);
    else if (k === 'yellow') { line(-LINE, a, b, yellow); line(LINE, a, b, yellow); }
    else if (k === 'dash') for (let v = a; v + DASH[0] < b; v += DASH[0] + DASH[1]) line(0, v, v + DASH[0]);
    else if (k === 'tees') { // the street side of parking stalls: a line with a short mark at each stall
      line(0, a, b); const c = f.off(at, a) > 0 ? 1 : -1;
      for (let v = a + 3; v < b - 3; v += 6.7) { const t = f.off(at, v); band([[v, t + c * 0.1], [v, t + c * 1]], LINE, white); }
    } else if (k === 'fill') band(item.pts, item.w, greenPaint);
    else if (k === 'outline') band([...item.pts, item.pts[0]], LINE, white);
    else if (k === 'stop') {
      const c = item.end === 'a' ? f.cross[0] + STOP.gap : f.L - f.cross[1] - STOP.gap, t = item.across.map(q => f.off(q, c)).sort((x, y) => x - y);
      band([[c, t[0]], [c, t[1]]], STOP.deep, white);
    } else if (k === 'xbike') { // green squares along a mapped bike crossing
      const p = streets.ways.find(w => w.id === item.way).p;
      for (let i = 0, r = 0.3; i + 3 < p.length; i += 2) {
        const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), u = [(p[i + 2] - p[i]) / L, (p[i + 3] - p[i + 1]) / L], w = XBIKE.wide / 2;
        for (; r + XBIKE.bar < L; r += XBIKE.pitch) {
          const q = [[r, -w], [r + XBIKE.bar, -w], [r + XBIKE.bar, w], [r, w]].map(([y, x]) => [p[i] + u[0] * y - u[1] * x, p[i + 1] + u[1] * y + u[0] * x]);
          if (onGreen(q)) continue; // where two bike crossings meet
          for (const v of q) green.add(greens.length, ...v, ...v);
          greens.push(q); put(q, greenPaint);
        }
        r = Math.max(0, r - L);
      }
    } else if (k === 'bike') symbol(BIKE);
    else if (k === 'arrow') symbol(arrow(item.turn));
    else if (k === 'text') { const out = []; addBlockText(item.text, { sCenter: 0, yCenter: 0, letterH: 2.4, maxW: 2.4, emitRect: (x0, x1, y0, y1) => out.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) }); symbol(out); }
    else if (k === 'curb') for (const J of plan.junctions) for (const c of J.lines) for (const g of c.segs) {
      const q = c.sides[g.p.shared ? g.q.side : g.p.side], mid = (g.p.u + g.q.u) / 2;
      if (!q || q.leg.block.n !== f.leg.block.n || q.leg.block.a !== f.leg.block.a || q.d.d !== q.leg.block[item.side] || g.p.s === undefined || g.q.s === undefined) continue;
      const v = q.d.S((g.p.s + g.q.s) / 2);
      if (v > s[0] && v < s[1] && !c.ramps.some(w => mid > w.a - 1.2 && mid < w.b + 1.2)) g.red = item;
    }
  }
  const keep = shapes.filter(q => onRoad(q.poly) && !onBars(q.poly));
  return {
    shapes: keep, frames,
    draw({ chunkAt, drape, colour }) {
      for (const { poly, color, lift } of keep) { const [a, b, c, d] = poly.map(p => [p[0], p[1], lift]); drape(chunkAt((a[0] + c[0]) / 2, (a[1] + c[1]) / 2), a, b, c, d, colour(color), TOL); }
    },
  };
}
