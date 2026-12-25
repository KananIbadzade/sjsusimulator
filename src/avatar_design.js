// avatar_design.js: the look of the characters. The tables are the design; avatar_shapes.js turns them into geometry.
// Every part is a list of [tone, geometry]. avatar.js knows the color of each tone, and joins the parts at the joints of SKELETON.
import { grid, ringPoint, loft, ball, tube, decal, stroke, oval, strap, shell, table, frontZ, backZ, mirror } from './avatar_shapes.js';

// Metres. hip: height of the hip joint. thigh, upper and fore end at the knee, the elbow and the wrist. shoulder and neck: over the hip.
export const SKELETON = {
  male:   { hip: 0.855, hipX: 0.086, thigh: 0.40, shoulder: [0.200, 0.418], upper: 0.258, fore: 0.232, neck: 0.520, thighR: 0.09 },
  female: { hip: 0.815, hipX: 0.086, thigh: 0.385, shoulder: [0.153, 0.374], upper: 0.238, fore: 0.212, neck: 0.466, thighR: 0.09 },
};
const HEAD = { yMid: 0.205, crown: 0.335, w: 0.126, df: 0.128, db: 0.132, low: 0.165, n: 2.15, cz: -0.012, seg: 14, ear: [0.017, 0.032, 0.022, -0.036],
  // from the widest level down to the chin: [way down, width, depth in front, depth behind], and what each build makes of the width
  table: [[0.25, 0.995, 0.985, 0.96], [0.5, 0.95, 0.97, 0.84], [0.72, 0.82, 0.93, 0.62], [0.88, 0.62, 0.86, 0.42], [0.97, 0.38, 0.72, 0.25]],
  male: [1, 0.99, 1.008, 1.006, 0.993], female: [1, 0.99, 0.902, 0.844, 0.764] };
const EYES = { x: 0.050, y: -0.040, w: 0.0225, up: 0.0225, down: 0.019, in: 0.0015, look: 0.001, iris: 0.0160, pupil: 0.0095, tall: 1.18, glint: 0.0042, lash: 0.0034,
  male: { w: 0.98, h: 0.92, tilt: 0, lash: 0.9 }, female: { w: 1.08, h: 1.10, tilt: 0.08, lash: 1.45, wing: 0.009 } };
const NOSE = { size: [0.0155, 0.046, 0.021], drop: 0.004 };
const BROW = { w: 0.0056, y: 0.040, l: 0.024, arch: 0.006, lift: 0.004 };
const MOUTH = { y: 0.083, w: 0.027, smile: 0.0075, line: 0.0025, full: 0.0058 };

// ---- head: a dome above the widest level, the table below it. Both builds share the dome, so every hairstyle fits both.
const dome = () => [1, 0.8, 0.58, 0.34, 0].map(t => [HEAD.yMid + (HEAD.crown - HEAD.yMid) * Math.cos(t * Math.PI / 2), ...[HEAD.w, HEAD.df, HEAD.db].map(v => v * Math.sin(t * Math.PI / 2)), HEAD.n, HEAD.cz]);
function headRows(sex) {
  const h = HEAD, low = h.table.map(([k, w, df, db], i) => [h.yMid - h.low * (k + (k > 0.3 ? 0.04 * (k - 0.3) / 0.7 : 0)), h.w * w * h[sex][i], h.df * df, h.db * db, h.n, h.cz]);
  return [[low.at(-1)[0] - 0.006, 0, 0, 0, 2, h.cz - h.df * 0.3], ...low.reverse(), ...dome()];
}

function almond(cx, cy, w, up, down, tilt, n = 7) { // eye opening; tilt raises the outer corner
  const s = Math.sign(cx), pts = [];
  for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; pts.push([cx + u * w, cy + up * (1 - u * u) ** 0.65 + tilt * u * s * w]); }
  for (let i = n - 1; i > 0; i--) { const u = -1 + 2 * i / n; pts.push([cx + u * w, cy - down * (1 - u * u) ** 0.7 + tilt * u * s * w]); }
  const top = x => { const u = Math.max(-1, Math.min(1, (x - cx) / w)); return cy + up * (1 - u * u) ** 0.65 + tilt * u * s * w; };
  const bottom = x => { const u = Math.max(-1, Math.min(1, (x - cx) / w)); return cy - down * (1 - u * u) ** 0.7 + tilt * u * s * w; };
  return { pts, top, bottom, clip: list => list.map(([x, y]) => [x, Math.min(top(x), Math.max(bottom(x), y))]) };
}

export function headParts(sex) {
  const male = sex === 'male', rows = headRows(sex), h = HEAD, e = EYES, E = e[sex], X = e.x, eyeY = h.yMid + e.y, s = [], eyes = [];
  s.push(['skin', loft(rows, h.seg)]);
  mirror(k => s.push(['skin', ball(h.ear[0], h.ear[1], h.ear[2], k * (h.w * 0.985), h.yMid + h.ear[3], h.cz + 0.012, 6, 4)]));
  // nose: narrow bridge, wider tip
  const [nw, nl, nd] = NOSE.size.map(v => v * (male ? 1.06 : 0.92)), nTop = eyeY - NOSE.drop, z = y => frontZ(rows, 0, y);
  const nz = [[0, 0.55, 0.05], [-0.25, 0.5, 0.35], [-0.62, 0.66, 0.78], [-0.86, 1, 1], [-1, 0.8, 0.62]];
  s.push(['skin', loft(nz.map(([t, w, dep]) => [nTop + nl * t, nw * w, nd * dep + 0.004, 0.012, 2.2, z(nTop + nl * t)]), 6, { bottom: 'flat' })]);
  // brows
  const bw = (male ? 1.25 : 0.72) * BROW.w, by = eyeY + BROW.y + (male ? 0 : BROW.lift);
  mirror(k => s.push(['brow', stroke(rows, [[-0.95, -0.25, 0.75], [-0.35, 0.35, 1], [0.35, 0.75, 0.85], [1.05, 0.1, 0.3]]
    .map(([u, v, w]) => [k * (X + u * BROW.l), by + v * BROW.arch, bw * w]), 0.004)]));
  // mouth
  const m = MOUTH, my = eyeY - m.y * 1.016, mw = m.w * (male ? 1.05 : 0.95), full = male ? m.full * 0.7 : m.full;
  const curve = u => my + m.smile * (u * u);
  const U = [-1, -0.6, -0.2, 0.2, 0.6, 1];
  s.push(['lip', decal(rows, [...U.map(u => [u * mw, curve(u) + full * 0.75 * (1 - u * u) * (Math.abs(u) < 0.3 ? 0.9 : 1.15)]), ...[...U].reverse().slice(1, -1).map(u => [u * mw, curve(u) - full * 1.15 * (1 - u * u)])], 0.0032)]);
  s.push(['mouth', stroke(rows, U.map(u => [u * mw * 1.04, curve(u), m.line * (1.15 - 0.6 * Math.abs(u))]), 0.0048)]);
  // eyes are their own part: squeezing it flat for a moment is a blink
  mirror(k => {
    const a = almond(k * X, eyeY, e.w * E.w, e.up * E.h, e.down * E.h, E.tilt), ix = k * (X - e.in);
    eyes.push(['white', decal(rows, a.pts, 0.0035)]);
    eyes.push(['iris', decal(rows, a.clip(oval(ix, eyeY + e.look, e.iris, e.iris * e.tall, 12)), 0.005)]);
    eyes.push(['dark', decal(rows, a.clip(oval(ix, eyeY + e.look, e.pupil, e.pupil * e.tall, 8)), 0.0062)]);
    eyes.push(['white', decal(rows, oval(ix - e.pupil * 0.55, eyeY + e.look + e.iris * 0.42 * e.tall, e.glint, e.glint, 5), 0.0074)]);
    const lash = [-1, -0.6, -0.1, 0.4, 0.8, 1].map(u => { const x = k * X + k * u * e.w * E.w; return [x, a.top(x), e.lash * E.lash * (0.65 + 0.45 * (u + 1) / 2)]; });
    if (E.wing) { const [x, y] = lash.at(-1); lash.push([x + k * E.wing, y + E.wing * 0.75, e.lash * 0.25]); }
    eyes.push(['dark', stroke(rows, lash, 0.0068)]);
  });
  eyes.forEach(([, g]) => g.translate(0, -eyeY, 0));
  return { head: s, eyes, eyeY };
}

// Hair sits on a skull that is a little larger than both heads, so it never shows skin through it.
export function hairParts(style) {
  const h = HEAD, k = 1.12; // k: how full the hair is
  const skull = [[1.1, 0.40, 0.70, 0.40], [0.9, 0.55, 0.80, 0.52], [0.7, 0.74, 0.90, 0.70], [0.5, 0.95, 0.97, 0.88], [0.25, 1.0, 0.99, 0.97]];
  const rows = [...skull.map(([q, w, df, db]) => [h.yMid - h.low * q, h.w * w + 0.001, h.df * df, h.db * db + 0.002, h.n, h.cz]), ...dome()];
  const head = { rows, yMid: h.yMid, crown: h.crown, low: h.low };
  const nape = table([[-180, 1.80], [-130, 1.72], [-106, 1.12], [-88, 1.04], [-72, 1.52], [-58, 1.06], [-42, 0.86], [-22, 0.72], [0, 0.60], [22, 0.54], [42, 0.80], [58, 1.02], [72, 1.52], [88, 1.04], [106, 1.12], [130, 1.72], [180, 1.80]], true);
  if (style === 'short') return [
    ['hair', shell(head, { line: table([[-180, 1.66], [-130, 1.6], [-106, 1.1], [-88, 1.02], [-72, 1.26], [-58, 0.88], [-42, 0.70], [0, 0.62], [22, 0.60], [42, 0.70], [58, 0.88], [72, 1.26], [88, 1.02], [106, 1.1], [130, 1.6], [180, 1.66]], true),
      thick: (deg, f) => k * ((Math.abs(deg) < 60 ? 0.034 : 0.021) * (1 - 0.55 * f ** 3) + (deg > -75 && deg < 25 ? 0.016 * Math.sin(f * Math.PI * 0.8) : 0) + 0.004), steps: 7 })],
    ['hair', tube([[h.w * 0.62, h.crown - 0.052 * k, h.cz - h.df * 0.80], [h.w * 0.15, h.crown - 0.020 * k, h.cz - h.df * 0.96], [-h.w * 0.45, h.crown - 0.036 * k, h.cz - h.df * 0.90]], [[0.016 * k, 0.010 * k], [0.027 * k, 0.020 * k], [0.012 * k, 0.010 * k]], 6)],
  ];
  if (style === 'fade') return [
    ['fade', shell(head, { line: table([[0, 0.66], [42, 0.70], [58, 0.90], [72, 1.24], [88, 1.0], [106, 1.06], [130, 1.42], [180, 1.5]]), thick: () => 0.0045, steps: 4, from: 0.6 })],
    ['hair', shell(head, { line: table([[0, 0.64], [42, 0.68], [58, 0.78], [90, 0.80], [130, 0.86], [180, 0.90]]), thick: (deg, f) => k * (Math.abs(deg) < 50 ? 0.030 + 0.006 * f - 0.016 * f ** 6 : 0.028 * (1 - f ** 2 * 0.72)), steps: 5 })],
  ];
  if (style === 'ponytail') {
    const y = h.yMid + h.low * 0.22, z = h.cz + h.db + 0.016 * k;
    return [
      ['hair', shell(head, { line: nape, thick: (deg, f) => k * (0.022 - 0.011 * f ** 2 + (Math.abs(deg) < 60 && Math.abs(deg - 10) > 12 ? 0.012 * Math.sin(f * Math.PI * 0.85) : 0)), steps: 7 })],
      ['trim', tube([[0, y - 0.004, z - 0.008], [0, y + 0.004, z + 0.016]], [0.026 * k, 0.026 * k], 7)],
      ['hair', tube([[0, y, z], [0, y + 0.012 * k, z + 0.045 * k], [0, y - 0.045 * k, z + 0.074 * k], [0, y - 0.125 * k, z + 0.070 * k], [0, y - 0.200 * k, z + 0.052 * k]], [0.018 * k, [0.036 * k, 0.028 * k], [0.044 * k, 0.034 * k], [0.036 * k, 0.026 * k], 0.010 * k], 7)],
    ];
  }
  const L = 2.05; // long: down to the shoulders
  return [['hair', shell(head, {
    line: table([[0, 0.60], [22, 0.70], [42, 1.02], [58, L * 0.86], [72, L], [180, L * 1.05]]),
    thick: (deg, f) => k * (0.022 + (Math.abs(deg) > 50 ? 0.007 * Math.sin(f * Math.PI) : 0.004)),
    drape: table([[0, 0], [42, 0.15], [58, 0.7], [72, 1], [180, 1]]), spread: 0.10, steps: 9 })]];
}

const tail = (rows, seg) => loft(rows, seg, { top: 'round', bottom: 'round' });
const pack = (T, y, w, h, dep, seg = 10) => { // soft backpack that sits on the back of the torso
  const z = backZ(T, 0, y + h * 0.5) - 0.012, P = [[y, w * 0.86, 0, dep * 0.8, 3.4, z], [y + h * 0.08, w, 0, dep, 3.4, z], [y + h * 0.6, w * 0.97, 0, dep * 0.95, 3.2, z], [y + h * 0.9, w * 0.8, 0, dep * 0.72, 2.8, z], [y + h, w * 0.5, 0, dep * 0.4, 2.5, z]];
  const q = z + dep * 0.86;
  return [['backpack', loft(P, seg, { top: 'flat', bottom: 'flat' })],
    ['packDark', loft([[y + h * 0.10, w * 0.70, 0, dep * 0.30, 3.6, q], [y + h * 0.16, w * 0.76, 0, dep * 0.34, 3.6, q], [y + h * 0.42, w * 0.74, 0, dep * 0.32, 3.6, q], [y + h * 0.46, w * 0.66, 0, dep * 0.2, 3.6, q]], 8, { top: 'flat', bottom: 'flat' })],
    ['strap', tube([[-0.028, y + h * 0.97, z + dep * 0.2], [-0.02, y + h * 1.07, z + dep * 0.22], [0.02, y + h * 1.07, z + dep * 0.22], [0.028, y + h * 0.97, z + dep * 0.2]], [0.006, 0.006, 0.006, 0.006], 4)]];
};
// sneaker around the ankle; y0 = sole level under the knee
const shoe = (y0, k, W = 1) => [
  ['sole', loft([[y0, 0.043 * k * W, 0.158 * k, 0.074 * k, 2.6], [y0 + 0.024 * k, 0.045 * k * W, 0.162 * k, 0.078 * k, 2.6]], 10, { bottom: 'flat', top: 'flat' })],
  ['shoe', loft([[y0 + 0.022 * k, 0.042 * k * W, 0.155 * k, 0.073 * k, 2.5], [y0 + 0.045 * k, 0.041 * k * W, 0.142 * k, 0.072 * k, 2.4], [y0 + 0.068 * k, 0.038 * k * W, 0.095 * k, 0.066 * k, 2.2], [y0 + 0.098 * k, 0.037 * k * W, 0.050 * k, 0.058 * k, 2]], 10, { top: 'flat' })],
  ['sole', loft([[y0 + 0.064 * k, 0.020 * k * W, 0.106 * k, -0.07 * k, 2.6], [y0 + 0.085 * k, 0.018 * k * W, 0.074 * k, -0.04 * k, 2.6]], 6, { top: 'flat' })],
];

// ---- body
// wear 'sport': no bag. 'swim': swimwear. The top tone is a suit or a shirt without sleeves (or skin), the pants tone short trunks; no hood, bag or shoes.
export function bodyParts(sex, wear = '') {
  const S = SKELETON[sex], male = sex === 'male';
  const T = male
    ? [[-0.045, 0.173, 0.120, 0.122, 2.6], [0.012, 0.175, 0.122, 0.122, 2.6], [0.024, 0.184, 0.131, 0.126, 2.6], [0.14, 0.172, 0.124, 0.114, 2.4], [0.27, 0.187, 0.128, 0.118, 2.4], [0.37, 0.205, 0.128, 0.120, 2.4], [0.425, 0.207, 0.112, 0.114, 2.4], [0.465, 0.176, 0.092, 0.102, 2.3], [0.495, 0.122, 0.074, 0.088, 2.1], [0.515, 0.074, 0.060, 0.070, 2]]
    : [[0.035, 0.150, 0.104, 0.110, 2.3], [0.075, 0.140, 0.102, 0.102, 2.3], [0.085, 0.146, 0.108, 0.106, 2.3], [0.15, 0.127, 0.101, 0.092, 2.2], [0.21, 0.128, 0.106, 0.090, 2.2], [0.285, 0.145, 0.124, 0.097, 2.2], [0.335, 0.155, 0.117, 0.100, 2.2], [0.380, 0.157, 0.098, 0.096, 2.3], [0.415, 0.132, 0.080, 0.086, 2.2], [0.442, 0.092, 0.064, 0.074, 2], [0.460, 0.062, 0.052, 0.060, 2]];
  const Y = T.at(-1)[0], hood = male ? 1 : 0.84, torso = [];
  const P = male ? [[-0.105, 0.050, 0.030, 0.080], [-0.062, 0.122, 0.074, 0.112, 2.4], [0.0, 0.157, 0.108, 0.114, 2.5]]
    : [[-0.115, 0.060, 0.030, 0.086], [-0.066, 0.132, 0.074, 0.120, 2.3], [-0.015, 0.172, 0.110, 0.128, 2.3], [0.05, 0.148, 0.102, 0.112, 2.3]];
  if (wear === 'swim') return swimParts(S, T, P, male);
  if (wear === 'gown') return gownParts(S, T, male);
  torso.push(['pants', loft(P, 14)], ['topDark', loft(T.slice(0, 2), 14)], ['top', loft(T.slice(2), 14)]);
  torso.push(['top', loft([T[2], [T[1][0] - 0.002, ...T[1].slice(1)]], 14)]);
  torso.push(['skin', loft([[Y - 0.03, 0.056 * hood, 0.054 * hood, 0.058 * hood], [Y + 0.03, 0.050 * hood, 0.050 * hood, 0.054 * hood], [S.neck + 0.075, 0.050 * hood, 0.046 * hood, 0.060 * hood]], 10)]);
  // hood: a soft roll around the neck, larger behind
  const H = [[-0.045, 0.104, 0.070, 0.128], [-0.010, 0.108, 0.078, 0.140], [0.018, 0.092, 0.066, 0.124], [0.012, 0.066, 0.050, 0.080], [-0.02, 0.050, 0.040, 0.050]].map(([y, a, b, c]) => [Y + y * hood, a * hood, b * hood, c * hood]);
  torso.push(['topDark', loft(H.slice(0, 3), 12)], ['topDark', loftDown(H.slice(2), 12)]);
  mirror(k => torso.push(['sole', stroke(T.slice(2), [[k * 0.026, Y - 0.052, 0.0034], [k * 0.030, Y - 0.10, 0.0034], [k * 0.029, Y - 0.145, 0.0042]], 0.005)]));
  const by = male ? 0.345 : 0.315; // the gold bar of today's character becomes a chest stripe
  torso.push(['trim', stroke(T.slice(2), [-0.8, -0.4, 0, 0.4, 0.8].map(u => [u * (male ? 0.09 : 0.066), by - (male ? 0 : 0.012), 0.012]), 0.0035)]);
  const pw = male ? 0.098 : 0.072, py = male ? 0.045 : 0.098, ph = male ? 0.105 : 0.075;
  torso.push(['topDark', decal(T.slice(2), [[-pw, py], [-pw, py + ph * 0.42], [-pw * 0.66, py + ph], [-pw * 0.3, py + ph], [0, py + ph], [pw * 0.3, py + ph], [pw * 0.66, py + ph], [pw, py + ph * 0.42], [pw, py], [pw * 0.5, py], [0, py], [-pw * 0.5, py]], 0.0045)]);
  if (wear !== 'sport') mirror(k => torso.push(['strap', strap(T.slice(2), k, male ? 0.112 : 0.088, male ? 0.20 : 0.185, 0.016)]));
  if (wear !== 'sport') torso.push(...pack(T, male ? 0.085 : 0.115, male ? 0.135 : 0.115, male ? 0.35 : 0.29, 0.125));
  const r = male ? 1 : 0.78, U = S.upper, F = S.fore;
  const upper = [['top', tail([[0.016 * r, 0.050 * r, 0.058 * r], [-0.022, 0.060 * r, 0.067 * r], [-0.09, 0.056 * r, 0.062 * r], [-U, 0.047 * r, 0.050 * r]], 9)]];
  const cuff = male ? 0.80 : 0.34;
  const lower = [
    ['top', loft([[0, 0.047 * r, 0.050 * r], [-F * cuff, 0.041 * r, 0.043 * r]], 9, { top: 'round' })],
    ['topDark', loft([[-F * cuff + 0.002, 0.044 * r, 0.046 * r], [-F * cuff - 0.030, 0.042 * r, 0.044 * r]], 9, { top: 'flat', bottom: 'flat' })],
    ['skin', loft([[-F * cuff, 0.036 * r, 0.038 * r], [-F, 0.027 * r, 0.032 * r]], 8)],
    ...hand(F, male ? 1.04 : 0.86),
  ];
  const k = male ? 0.96 : 0.95, q = male ? 1.02 : 0.9, knee = S.hip - S.thigh;
  const thigh = [['pants', tail([[-0.012, 0.080 * k, 0.096 * k], [-0.12, 0.078 * k, 0.088 * k], [-S.thigh, 0.057 * q, 0.061 * q]], 10)]];
  const hem = male ? knee - 0.075 : knee - 0.115;
  const shin = [
    ['pants', loft([[0, 0.057 * q, 0.061 * q], [-0.12, 0.055 * q, 0.063 * q], [-hem, 0.050 * q, 0.054 * q]], 10, { top: 'round' })],
    ['pantsDark', loft([[-hem + 0.018, 0.053 * q, 0.057 * q], [-hem - 0.014, 0.053 * q, 0.057 * q]], 10, { top: 'flat', bottom: 'flat' })],
    ...(male ? [] : [['skin', loft([[-hem, 0.034, 0.036], [-knee + 0.07, 0.031, 0.035]], 8)]]),
    ...shoe(-knee, male ? 1.10 : 0.98, 1.12),
  ];
  return { torso, upper, lower, thigh, shin };
}
function swimParts(S, T, P, male) {
  const r = male ? 0.94 : 0.74, F = S.fore, U = S.upper, knee = S.hip - S.thigh, q = male ? 0.92 : 0.86, cut = T.length - (male ? 4 : 5), slim = ([y, a, b, c, n]) => [y, a * 0.965, b * 0.95, c * 0.95, n];
  const torso = [['pants', loft(P, 14)], ['pants', loft(T.slice(0, 3), 14)], ['top', loft(T.slice(2, cut + 1).map(slim), 14)], ['skin', loft(T.slice(cut).map(slim), 14)],
    ['skin', loft([[T.at(-1)[0] - 0.03, 0.052 * r, 0.052 * r, 0.056 * r], [S.neck + 0.075, 0.050 * r, 0.046 * r, 0.058 * r]], 10)]];
  mirror(k => torso.push(['top', strap(T.slice(2).map(slim), k, male ? 0.112 : 0.088, male ? 0.20 : 0.185, 0.026)]));
  const upper = [['skin', tail([[0.016 * r, 0.048 * r, 0.054 * r], [-0.022, 0.056 * r, 0.062 * r], [-0.09, 0.050 * r, 0.056 * r], [-U, 0.040 * r, 0.043 * r]], 9)]];
  const lower = [['skin', loft([[0, 0.040 * r, 0.043 * r], [-F * 0.4, 0.040 * r, 0.043 * r], [-F, 0.028 * r, 0.033 * r]], 9, { top: 'round' })], ...hand(F, male ? 1.04 : 0.86)];
  const hem = male ? -0.21 : -0.075, thigh = [['skin', tail([[-0.012, 0.076 * q, 0.090 * q], [-0.12, 0.074 * q, 0.084 * q], [-S.thigh, 0.052 * q, 0.056 * q]], 10)], ['pants', tail([[0.0, 0.083 * q, 0.098 * q], [hem, 0.085 * q, 0.094 * q]], 10)]];
  const shin = [['skin', loft([[0, 0.052 * q, 0.056 * q], [-0.13, 0.050 * q, 0.060 * q], [-knee + 0.07, 0.030 * q, 0.034 * q]], 10, { top: 'round' })], ...shoe(-knee, male ? 0.98 : 0.88, 1.05).slice(0, 2).map(([, g]) => ['skin', g])];
  return { torso, upper, lower, thigh, shin };
}
// A long gown with wide sleeves and a gold stole, for somebody who stands: the skirt hangs from the shoulders and hides the legs.
function gownParts(S, T, male) {
  const m = male ? 1 : 0.86, r = male ? 1 : 0.82, F = S.fore, U = S.upper, knee = S.hip - S.thigh, hem = 0.17 - S.hip;
  const wide = T.filter(([y]) => y > 0.1).map(([y, a, b, c, n]) => [y, a * (y < 0.4 ? 1.05 : 1.02), b * 1.06, c * 1.06, n]);
  const G = [[hem, 0.262 * m, 0.225 * m, 0.235 * m, 2.1], [-0.35, 0.236 * m, 0.196 * m, 0.202 * m, 2.1], [-0.08, 0.212 * m, 0.160 * m, 0.166 * m, 2.2], ...wide];
  const torso = [['top', loft(G, 18, { bottom: 'flat' })], ['topDark', loft([[hem - 0.004, 0.264 * m, 0.227 * m, 0.237 * m, 2.1], [hem + 0.035, 0.262 * m, 0.225 * m, 0.235 * m, 2.1]], 18)],
    ['skin', loft([[T.at(-1)[0] - 0.03, 0.054 * r, 0.054 * r, 0.058 * r], [S.neck + 0.075, 0.050 * r, 0.046 * r, 0.060 * r]], 10)]];
  const Y = T.at(-1)[0], x = male ? 0.075 : 0.058;
  mirror(k => torso.push(['trim', stroke(G, [[k * 0.052, Y - 0.035, 0.022], [k * x, Y - 0.12, 0.030], ...Array.from({ length: 18 }, (_, i) => [k * (x + i * 0.0007), Y - 0.14 - i * (Y - 0.02) / 17, 0.032 + i * 0.0002])], 0.010)]));
  const upper = [['top', tail([[0.018 * r, 0.054 * r, 0.062 * r], [-0.022, 0.066 * r, 0.074 * r], [-0.09, 0.064 * r, 0.074 * r], [-U, 0.062 * r, 0.074 * r]], 9)]];
  const lower = [['top', loft([[0, 0.062 * r, 0.074 * r], [-F * 0.86, 0.074 * r, 0.098 * r]], 10, { top: 'round', bottom: 'flat' })], ['topDark', loft([[-F * 0.80, 0.076 * r, 0.099 * r], [-F * 0.88, 0.077 * r, 0.102 * r]], 10)], ...hand(F, male ? 1.04 : 0.86)];
  const q = male ? 0.9 : 0.8, thigh = [['pants', tail([[-0.012, 0.070 * q, 0.080 * q], [-S.thigh, 0.054 * q, 0.058 * q]], 8)]];
  const shin = [['pants', loft([[0, 0.054 * q, 0.058 * q], [-knee + 0.07, 0.046 * q, 0.050 * q]], 8, { top: 'round' })], ...shoe(-knee, male ? 1.10 : 0.98, 1.12)];
  return { torso, upper, lower, thigh, shin };
}
// The square cap of a graduate, in the space of the head, with a tassel on the left.
export function capParts() {
  const y = HEAD.crown + 0.052, s = 0.150, z = HEAD.cz + 0.004, board = (y0, y1, k) => loft([[y0, s * k, s * k, s * k, 40, 0], [y1, s * k, s * k, s * k, 40, 0]], 24, { top: 'flat', bottom: 'flat' });
  const parts = [['topDark', loft([[HEAD.yMid + 0.050, HEAD.w * 1.27, HEAD.df * 1.22, HEAD.db * 1.27, 2.1, HEAD.cz], [y, HEAD.w * 1.02, HEAD.df * 1.02, HEAD.db * 1.05, 2.2, HEAD.cz]], 14)], ['top', board(y - 0.004, y + 0.010, 1).rotateY(Math.PI / 4)],
    ['trim', ball(0.012, 0.007, 0.012, 0, y + 0.014, 0, 6, 3)], ['trim', tube([[0, y + 0.013, 0], [-0.10, y + 0.013, -0.06], [-0.152, y + 0.010, -0.075], [-0.160, y - 0.05, -0.078]], [0.0035, 0.0035, 0.0035, 0.0035], 4)], ['trim', tube([[-0.160, y - 0.05, -0.078], [-0.161, y - 0.125, -0.079]], [0.006, 0.011], 5)]];
  for (const [, g] of parts) g.translate(0, 0, z);
  return parts;
}
// the inner side of the hood: rows that go down, so that it faces the neck
const loftDown = (rows, seg) => grid(rows.map(([y, a, b, c]) => Array.from({ length: seg }, (_, i) => ringPoint([y, a, b, c, 2, 0], i / seg * Math.PI * 2))));
// Closed relaxed hand, thumb to the front. The same mesh serves left and right.
function hand(F, k) {
  return [
    ['skin', loft([[-F + 0.01, 0.026 * k, 0.031 * k], [-F - 0.035 * k, 0.025 * k, 0.041 * k], [-F - 0.080 * k, 0.024 * k, 0.040 * k], [-F - 0.118 * k, 0.018 * k, 0.029 * k]], 8, { bottom: 'round' })],
    ['skin', tube([[0, -F - 0.012 * k, -0.024 * k], [0, -F - 0.045 * k, -0.049 * k], [0, -F - 0.078 * k, -0.052 * k]], [0.013 * k, 0.0135 * k, 0.010 * k], 5)],
  ];
}
