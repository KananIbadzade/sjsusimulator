// look.js: THE place to make the campus yours.
//
// Everything visual comes from the one `palette` object below and the two shader chunks after it (two-tone light,
// fog). The defaults are a deliberately neutral "clay model": warm white walls, pale grey roofs, soft green ground,
// light blue sky. They exist so the starter renders; they are not a style. Before you ship, replace them with the
// look your campus's own people describe (see README "Make it yours"): wall and roof colours researched from photos,
// a sky and light that match the mood, maybe a different shade model entirely.
//
// Colours are sRGB hex here; THREE.Color converts them to linear for the shaders, and every material ends with the
// same fog() call so nothing pops out at distance.
import * as THREE from 'three';

export const palette = {
  // buildings (SJSU natural daylight archetypes; extruded OSM footprints)
  wall: '#e6ded0',        // default warm California stucco
  wallJitter: 0.045,
  wallHeritage: '#eadfce', // Tower Hall, Washington Square, Dwight Bentel
  wallBrick: '#b86c52',    // mid-century campus brick halls
  wallModern: '#d8dbd8',   // MLK Library, Engineering, SU, ISB, SRAC
  wallGarage: '#bfc3c6',   // North, South, West, South Campus & 4th St parking garages
  wallRes: ['#e6dfd2', '#dcd2bf', '#cdd5c3', '#d9cab4', '#c9d2d7', '#d5bcb0'], // Naglee Park & neighborhood homes
  wallDowntown: ['#d4bda5', '#c8ccd0', '#d8d0c4', '#c5bab0'], // downtown 3rd–5th St mid-rise apartments & mixed use
  wallRetail: ['#d5c4ae', '#c8a088', '#cfd2d0'], // corner retail & commercial storefronts
  wallCivic: ['#dfd5c5', '#c9977e'], // churches & neighborhood civic buildings
  roof: '#b8b5ae',         // flat roofs
  roofFlatDark: '#9d9b95', // downtown / commercial / apartment flat membrane roofs
  roofPitched: '#b85a3a',  // terracotta Spanish Revival & residential pitched roofs
  roofSlate: '#68717a',    // residential / downtown alternate pitched roofs
  roofShingle: ['#68717a', '#7c7066', '#5e666e', '#a86248'], // neighborhood pitched shingle & tile roofs
  trim: '#f4efe6',         // parapet / cornice band
  base: '#c7beb0',         // base course along the ground
  glass: '#3d5364',        // deep tinted architectural glass
  // ground paint (natural Silicon Valley daylight)
  ground: '#8fad6a', urbanGround: '#c9c4bc', yardGround: '#98ac77',
  grass: '#639948', park: '#5b9044', wood: '#4a7a3b', pitch: '#559642',
  water: '#5a9ec2', path: '#bfc1c0', road: '#5e6368', steps: '#ccc5b8', paving: '#d4cfc2',
  sidewalk: '#c9c5bb', joint: '#aeaaa1', crosswalk: '#eceae3', // concrete slabs and their joints, painted bars (street_edges.js)
  yellowPaint: '#dcae3c', greenPaint: '#4f9f5a', redCurb: '#b5473d', // lines, bike lanes and no-stopping curbs (street_markings.js)
  curbTop: '#bcb7ab', curbFace: '#98938a', // darker than the walk, so the curb reads from both sides (street_edges.js)
  curb: '#cdc7bb',          // raised concrete curb along campus streets (paths_geom.js)
  // trees: natural oaks, redwoods & campus palms/broadleaf
  crowns: ['#4c7e3b', '#5d8e44', '#3f7034'], conifer: '#355f32', trunk: '#755d47',
  // the player (Spartan Blue accent)
  body: '#f4f2ec', accent: '#0055a2',
  // sky and light (clear San José afternoon daylight)
  skyTop: '#5b9de0', skyMid: '#9dc9f0', horizon: '#d9ebfa', horizonSun: '#f5efe0', sun: '#fff9e6',
  sunElevation: 52, sunAzimuth: 210,      // degrees; azimuth from north, clockwise
  sunTint: [1.17, 1.12, 1.03],            // lit = albedo * sunTint, above 1 for the shoulder of film()
  shadeMul: [0.545, 0.60, 0.69],           // shade = albedo * shadeMul (cool sky fill, keeps surface hue)
  bounce: [0.09, 0.07, 0.04],             // warm ground bounce onto walls
  fog: [0.00020, 0.00007, 1 / 35, 0.88],  // distance density, height density, height falloff (1/m), max fog
  fogDesat: 0.16,
};

const v3 = a => new THREE.Vector3(...a);
const lin = hex => new THREE.Color(hex);
const sunDir = (elevation, azimuth) => {
  const e = THREE.MathUtils.degToRad(elevation), a = THREE.MathUtils.degToRad(azimuth);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); // -z is north
};

export const TIMES = [
  { hour: 8, label: 'Morning' }, { hour: 14, label: 'Afternoon' },
  { hour: 18, label: 'Golden Hour' }, { hour: 21, label: 'Night' },
];

function lighting(p, night = 0) {
  return {
    uSunDir: sunDir(p.sunElevation, p.sunAzimuth), uSunTint: v3(p.sunTint),
    uShadeMul: v3(p.shadeMul), uBounce: v3(p.bounce),
    uHorizon: lin(p.horizon), uHorizonSun: lin(p.horizonSun),
    uFog: new THREE.Vector4(...p.fog), uFogDesat: p.fogDesat,
    uSkyTop: lin(p.skyTop), uSkyMid: lin(p.skyMid), uSunColor: lin(p.sun), uNight: night,
  };
}

const keys = [
  lighting({
    skyTop: '#78afe1', skyMid: '#b6d7ec', horizon: '#e8eff2', horizonSun: '#ffe5c5', sun: '#ffe1af',
    sunElevation: 22, sunAzimuth: 102, sunTint: [1.24, 0.99, 0.83],
    shadeMul: [0.50, 0.565, 0.69], bounce: [0.07, 0.06, 0.055],
    fog: [0.00034, 0.00011, 1 / 38, 0.91], fogDesat: 0.21,
  }),
  lighting(palette),
  lighting({
    skyTop: '#5e85c4', skyMid: '#efae93', horizon: '#ffd3af', horizonSun: '#ffae62', sun: '#ffbf6a',
    sunElevation: 12, sunAzimuth: 262, sunTint: [1.42, 0.755, 0.36],
    shadeMul: [0.64, 0.475, 0.41], bounce: [0.14, 0.058, 0.03],
    fog: [0.00031, 0.00009, 1 / 36, 0.91], fogDesat: 0.1,
  }),
  lighting({
    skyTop: '#102044', skyMid: '#203b71', horizon: '#465e89', horizonSun: '#52658b', sun: '#101a2d',
    sunElevation: 43, sunAzimuth: 300, sunTint: [0.15, 0.225, 0.42],
    shadeMul: [0.075, 0.125, 0.265], bounce: [0.014, 0.024, 0.062],
    fog: [0.00054, 0.00016, 1 / 42, 0.95], fogDesat: 0.1,
  }, 1),
];

// The day in order: the hour of each look. From 21 to 5.5 it is night.
const DAY = [[5.5, keys[3]], [8, keys[0]], [14, keys[1]], [18, keys[2]], [21, keys[3]]];

// 64 x 64 random bytes. Read softly it is value noise; its smaller levels fade to the mean, so a grain cannot shimmer far away.
function grain() {
  const n = 64, a = new Uint8Array(n * n);
  let s = 0x9e3779b9;
  for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = (s >>> 0) & 255; }
  const t = new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.UnsignedByteType, undefined, THREE.RepeatWrapping, THREE.RepeatWrapping, THREE.LinearFilter, THREE.LinearMipmapLinearFilter);
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

// Keep the same uniform objects across every shader. Only update on a time change.
export const U = Object.fromEntries(Object.entries(lighting(palette)).map(([key, value]) => [key, { value }]));
U.uTime = { value: 0 };
// A shadow sampler must always hold a real depth texture: with none, the browser refuses to draw the whole mesh.
export const NO_MAP = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
NO_MAP.compareFunction = THREE.LessEqualCompare;
NO_MAP.needsUpdate = true;
Object.assign(U, { uAbove: { value: null }, uAboveBox: { value: new THREE.Vector4() }, uAboveTop: { value: NO_MAP }, uAboveY: { value: new THREE.Vector2() }, uLamps: { value: null } }); // above.js; a box of 0 = none
U.uGrain = { value: grain() };
U.uDetail = { value: 1 }; // 0 on Low and on phones: no fine surfaces, no reflections in glass
U.uShadow = { value: 0 }; // 0 = no shadow maps; shadows.js fills the rest
for (const k of ['Near', 'Far', 'Move']) Object.assign(U, { [`uShadow${k}`]: { value: NO_MAP }, [`uShadow${k}M`]: { value: new THREE.Matrix4() }, [`uShadow${k}T`]: { value: 0 } });
// Under the lamps of a big hall it is always the same light: everything lies in the shade of the roof, so the shade is bright here.
const HALL = lighting({ ...palette, sunTint: [1.5, 1.44, 1.34], shadeMul: [1.08, 1.05, 1.0], bounce: [0.05, 0.045, 0.04] });
let outside = 14, indoors = false;
export const isNight = () => outside > 19.5 || outside < 6.5; // the hour outside, also under the lamps of the hall
export function setIndoors(on) {
  if (on === indoors) return;
  indoors = on;
  setHour(outside);
}
export function setHour(hour) {
  if (!Number.isFinite(hour)) return;
  outside = hour;
  if (indoors) { for (const key of Object.keys(HALL)) if (typeof HALL[key] === 'number') U[key].value = HALL[key]; else U[key].value.copy(HALL[key]); U.uSunDir.value.normalize(); return; }
  const h = THREE.MathUtils.clamp(hour, DAY[0][0], DAY.at(-1)[0]);
  const i = Math.max(1, DAY.findIndex(([at]) => at >= h));
  const t = (h - DAY[i - 1][0]) / (DAY[i][0] - DAY[i - 1][0]);
  for (const key of Object.keys(keys[0])) {
    const a = DAY[i - 1][1][key], b = DAY[i][1][key];
    if (typeof a === 'number') U[key].value = a + (b - a) * t;
    else U[key].value.copy(a).lerp(b, t);
  }
  // At dawn and dusk the sun sinks to the horizon and the moon takes over while the light is weak: they do not melt into each other.
  const sun = i === 1 ? t : i === DAY.length - 1 ? 1 - t : 1;
  if (sun < 1) {
    const up = DAY[i === 1 ? 1 : i - 1][1].uSunDir, { value } = U.uSunDir;
    if (sun < 0.4) value.copy(keys[3].uSunDir); else { value.copy(up); value.y *= 0.1 + 0.9 * (sun - 0.4) / 0.6; }
  }
  U.uSunDir.value.normalize();
}

// Two-tone lighting. One sun; each fragment is lit or in shade with a tight terminator. Shade multiplies the
// surface's own colour (it keeps its hue: red stays red, grass stays green) and never gets brighter than ~60% of lit.
// `shadow` is 0 in a cast shadow and 1 in the sun: sunShadow() reads it from the maps of shadows.js. `open` is the part of the
// sky that a point sees: openSky() reads it from the picture of above.js.
export const LIGHT = /* glsl */`
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce;
uniform float uDetail, uNight, uShadow, uShadowNearT, uShadowFarT, uShadowMoveT;
uniform highp sampler2DShadow uShadowNear, uShadowFar, uShadowMove;
uniform mat4 uShadowNearM, uShadowFarM, uShadowMoveM;
float softTap(highp sampler2DShadow map, vec3 p) { // 5 x 5 texels in nine reads with tent weights: a round edge without steps
  float n = float(textureSize(map, 0).x);
  vec2 q = p.xy * n, c = floor(q + 0.5), f = q + 0.5 - c;
  c = (c - 0.5) / n;
  vec3 wx = vec3(4.0 - 3.0 * f.x, 7.0, 1.0 + 3.0 * f.x), wy = vec3(4.0 - 3.0 * f.y, 7.0, 1.0 + 3.0 * f.y);
  vec3 x = vec3((3.0 - 2.0 * f.x) / wx.x - 2.0, (3.0 + f.x) / 7.0, f.x / wx.z + 2.0) / n + c.x;
  vec3 y = vec3((3.0 - 2.0 * f.y) / wy.x - 2.0, (3.0 + f.y) / 7.0, f.y / wy.z + 2.0) / n + c.y;
  vec3 r = vec3(0.0);
  for (int j = 0; j < 3; j++) r[j] = dot(wx, vec3(texture(map, vec3(x.x, y[j], p.z)), texture(map, vec3(x.y, y[j], p.z)), texture(map, vec3(x.z, y[j], p.z))));
  return dot(r, wy) / 144.0;
}
float crispTap(highp sampler2DShadow map, vec3 p) { // the same with 3 x 3 texels in four reads
  float n = float(textureSize(map, 0).x);
  vec2 q = p.xy * n, c = floor(q + 0.5), f = q + 0.5 - c, a = 3.0 - 2.0 * f, b = 1.0 + 2.0 * f;
  c = (c - 0.5) / n;
  vec2 u = ((2.0 - f) / a - 1.0) / n + c, v = (f / b + 1.0) / n + c;
  return (a.x * a.y * texture(map, vec3(u, p.z)) + b.x * a.y * texture(map, vec3(v.x, u.y, p.z))
    + a.x * b.y * texture(map, vec3(u.x, v.y, p.z)) + b.x * b.y * texture(map, vec3(v, p.z))) / 16.0;
}
float rim(vec3 p) { vec2 e = abs(p.xy - 0.5); return max(e.x, e.y); } // 0.5 at the edge of a map
float sunShadow(vec3 wp, vec3 n) {
  float ndl = dot(n, uSunDir);
  if (uShadow <= 0.0 || ndl < -0.06) return 1.0; // a face that looks away from the sun is in shade anyway
  vec3 off = n * (1.0 + 1.5 * (1.0 - max(ndl, 0.0))); // step off the surface by a texel or two, so that it does not shade itself
  vec3 p = (uShadowNearM * vec4(wp + off * uShadowNearT, 1.0)).xyz;
  float s = 1.0, e = rim(p);
  if (e < 0.49) s = softTap(uShadowNear, p);
  if (e > 0.43) {
    vec3 q = (uShadowFarM * vec4(wp + off * uShadowFarT, 1.0)).xyz;
    float f = rim(q), wide = f < 0.49 ? mix(softTap(uShadowFar, q), 1.0, smoothstep(0.42, 0.49, f)) : 1.0;
    s = mix(s, wide, smoothstep(0.43, 0.49, e));
  }
  p = (uShadowMoveM * vec4(wp + off * uShadowMoveT, 1.0)).xyz;
  if (rim(p) < 0.49 && s > 0.0) s = min(s, crispTap(uShadowMove, p));
  return s;
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
// Light from the sky, 1 in the open: less under eaves, roofs and crowns, beside walls, and where a wall meets the ground.
uniform sampler2D uAbove, uLamps; uniform highp sampler2DShadow uAboveTop; uniform vec4 uAboveBox; uniform vec2 uAboveY;
float openSky(vec3 wp, vec3 n) {
  vec2 uv = (wp.xz + n.xz * 1.7 - uAboveBox.xy) * uAboveBox.zw; // in front of a wall, clear of its own roof
  float far = distance(cameraPosition, wp);
  if (uAboveBox.z == 0.0 || far > 260.0 || (uDetail == 0.0 && far > 90.0) || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return 1.0;
  if (n.y < -0.5) return 0.75; // a ceiling
  uv.y = 1.0 - uv.y;
  vec2 a = uAboveBox.zw * vec2(1.1, 0.45), b = vec2(-a.y, a.x) * 1.7; // two soft reads close by, two further out and higher up
  vec4 y = (uAboveY.x - wp.y - vec4(0.3, 0.6, 1.0, 1.4)) * uAboveY.y;
  float open = 0.5 * (texture(uAboveTop, vec3(uv + a, y.x)) + texture(uAboveTop, vec3(uv - a, y.y)));
  if (uDetail > 0.0) open = 0.5 * open + 0.25 * (texture(uAboveTop, vec3(uv + b, y.z)) + texture(uAboveTop, vec3(uv - b, y.w)));
  float foot = (1.0 - abs(n.y)) * open * open * exp(-1.3 * abs(wp.y - textureLod(uAbove, uv, 1.0).r)); // close over the ground in front of a wall
  return mix(1.0 - 0.5 * (1.0 - open) - 0.32 * foot, 1.0, uDetail > 0.0 ? smoothstep(160.0, 260.0, far) : smoothstep(50.0, 90.0, far));
}
vec3 lampLight(vec3 albedo, vec3 n, vec3 wp) { // warm pools under the street lamps, up to about head height on walls
  vec2 uv = (wp.xz - uAboveBox.xy) * uAboveBox.zw;
  if (uNight <= 0.0 || uAboveBox.z == 0.0 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
  vec2 l = textureLod(uLamps, vec2(uv.x, 1.0 - uv.y), 0.0).rg;
  float up = wp.y - l.g / max(l.r, 1e-3);
  return albedo * vec3(1.15, 0.62, 0.19) * uNight * min(l.r, 1.2) * (0.45 + 0.35 * max(n.y, 0.0)) * (1.0 - smoothstep(1.5, 5.0, abs(up)));
}
vec3 twoTone(vec3 albedo, vec3 n, float shadow, float open) {
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.05, 0.12, ndl) * shadow;
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.80, 0.80, 0.86), 0.6) + albedo * uBounce * wall; // turned away: sees sky
  vec3 castShade = albedo * uShadeMul + albedo * uBounce * wall * 0.5;                            // in a cast shadow
  vec3 shade = mix(form, castShade, smoothstep(-0.05, 0.12, ndl));
  shade *= min(1.0, 0.6 * luma(sun) / max(luma(shade), 1e-4));
  sun *= mix(1.0, mix(0.82, 1.0, clamp(ndl, 0.0, 1.0)), wall); // two sunlit faces of a box still differ
  return mix(shade * open, sun * mix(1.0, open, 0.3), lit) + uNight * vec3(0.005, 0.009, 0.025) * open;
}
// All light on a surface at wp. Every material starts here and ends in fog().
vec3 lightOn(vec3 albedo, vec3 n, vec3 wp) {
  return twoTone(albedo, n, sunShadow(wp, n), openSky(wp, n)) + lampLight(albedo, n, wp);
}`;

// Fog to the horizon colour: exponential distance fog plus analytic height fog, capped so far silhouettes survive.
// The fog colour is the sky at the horizon in the view direction, so terrain melts into the sky dome (sky.js).
// First the light goes through film(): straight in the middle, so that wall colours stay the ones from the photos, with a soft
// toe for the darks and a soft shoulder, so that white walls and low sun keep their detail (plain ACES would bleach the brick).
export const FOG = /* glsl */`
vec3 film(vec3 x) {
  vec3 d = clamp(x, 0.0, 0.2), top = 1.0 - 0.45 * exp((0.55 - x) / 0.45);
  return mix(max(x, 0.0) * (0.52 + d * (5.6 - 16.0 * d)), top, step(0.55, x));
}
uniform vec3 uHorizon, uHorizonSun, uSkyTop, uSkyMid, uSunColor; uniform vec4 uFog; uniform float uFogDesat;
vec3 horizonColor(vec3 dir) {
  vec2 d = normalize(dir.xz + 1e-5), s = normalize(uSunDir.xz + 1e-5);
  return mix(uHorizon, uHorizonSun, pow(max(dot(d, s), 0.0), 4.0));
}
vec3 halo(vec3 dir) { return uSunColor * 0.25 * pow(max(dot(dir, uSunDir), 0.0), 16.0); } // around the sun, in the sky and in the haze
vec3 skyColor(vec3 d) { // the painted sky without the sun itself; also what glass and water reflect
  float h = clamp(d.y, 0.0, 1.0);
  vec3 sky = h < 0.18 ? mix(horizonColor(d), uSkyMid, smoothstep(0.0, 0.18, h)) : mix(uSkyMid, uSkyTop, smoothstep(0.18, 0.85, h));
  return sky * mix(0.92, 1.0, 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz + 1e-5))) + halo(d); // deeper away from the sun
}
vec3 haze(vec3 dir) { // skyColor() at the horizon, in fewer steps
  float a = max(dot(dir, uSunDir), 0.0), c = dot(normalize(dir.xz + 1e-5), normalize(uSunDir.xz + 1e-5)), e = max(c, 0.0);
  a *= a; a *= a; a *= a; e *= e;
  return mix(uHorizon, uHorizonSun, e * e) * (0.96 + 0.04 * c) + uSunColor * 0.25 * a * a;
}
vec3 fog(vec3 col, vec3 wp) {
  col = film(col);
  vec3 v = wp - cameraPosition; float d = length(v), k = uFog.z;
  float fd = 1.0 - exp(-uFog.x * d);
  float hi = abs(v.y) > 0.01 ? (exp(-k * cameraPosition.y) - exp(-k * wp.y)) / (k * v.y) * d : exp(-k * cameraPosition.y) * d;
  vec3 dir = v / max(d, 1e-3);
  float sun = max(dot(dir, uSunDir), 0.0);
  float f = min((1.0 - (1.0 - fd) * exp(-uFog.y * max(hi, 0.0))) * (1.0 + 0.5 * sun * sun * sun), uFog.w); // thicker toward the sun
  f = max(f, smoothstep(2500.0, 6500.0, d)); // the plain beyond the city ends in the sky, without a line
  col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), uFogDesat * f);
  return mix(col, haze(dir), f);
}`;

// What a surface is made of, near the camera only: grain and small bumps for concrete, plaster, asphalt and lawn, courses on
// brick, rows on tiled roofs. A vertex only knows its colour, so the colour tells brick from plaster. Nothing here is a picture.
export const SURFACE = /* glsl */`
uniform sampler2D uGrain;
vec3 reflection(vec3 col, vec3 n, vec3 wp, float glass) { // the sky and the dim houses across the street, more at a flat angle
  vec3 view = normalize(wp - cameraPosition), r = reflect(view, n);
  if (uDetail == 0.0) return col;
  float k = glass * (0.10 + 0.80 * pow(1.0 - abs(dot(n, view)), 3.0));
  vec3 seen = mix(uHorizon * vec3(0.30, 0.33, 0.34), skyColor(r), smoothstep(0.0, 0.22, r.y)) + uSunTint * 1.5 * pow(max(dot(r, uSunDir), 0.0), 120.0);
  return mix(col, seen, k);
}
float glassy(vec3 c, vec3 n) { // dark blue-grey is glass
  return (1.0 - smoothstep(0.3, 0.6, abs(n.y))) * smoothstep(1.5, 2.0, c.b / max(c.r, 1e-3)) * smoothstep(0.4, 0.5, c.g / max(c.b, 1e-3)) * (1.0 - smoothstep(0.16, 0.26, luma(c)));
}
const vec2 ALONG = vec2(0.8585, -0.5128), ACROSS = vec2(0.5128, 0.8585); // the two directions of the campus grid
vec3 surface(vec3 c, vec3 n, vec3 wp) {
  #ifndef GROUND
  if (uDetail == 0.0) return c;
  #endif
  float far = distance(cameraPosition, wp);
  bool level = abs(n.y) > 0.6;
  vec2 side = abs(dot(n.xz, ALONG)) > abs(dot(n.xz, ACROSS)) ? ACROSS : ALONG;
  vec2 p = level ? vec2(dot(wp.xz, ALONG), dot(wp.xz, ACROSS)) : vec2(dot(wp.xz, side), wp.y);
  vec2 dx = dFdx(p), dy = dFdy(p);
  if (far > 70.0) return c;
  float near = 1.0 - smoothstep(25.0, 70.0, far), px = max(length(dx), length(dy)) + 1e-5; // px: metres in one pixel
  float big = textureGrad(uGrain, p * 0.028, dx * 0.028, dy * 0.028).r + textureGrad(uGrain, p.yx * 0.11, dx.yx * 0.11, dy.yx * 0.11).r - 1.0;
  if (uDetail == 0.0) return c * (1.0 + 0.07 * near * big); // on Low only the ground has a little grain, as before
  float light = luma(c), red = c.r / max(c.g, 1e-3), lawn = smoothstep(1.25, 1.7, c.g / max(c.r, c.b));
  // two sizes of grain; the small one is read twice, a little towards the sun, which gives bumps with a lit and a dark side
  vec2 sun = level ? vec2(dot(uSunDir.xz, ALONG), dot(uSunDir.xz, ACROSS)) : vec2(dot(uSunDir.xz, side), uSunDir.y);
  float a = textureGrad(uGrain, p * 0.7, dx * 0.7, dy * 0.7).r, b = textureGrad(uGrain, p * 0.7 + sun * 0.009, dx * 0.7, dy * 0.7).r;
  float fine = a - 0.5, bump = a - b;
  float rough = mix(mix(0.07, 0.24, smoothstep(0.22, 0.08, light)), 0.34, lawn); // plaster and concrete, asphalt, lawn
  float k = 1.0 + near * (big * mix(0.06, 0.13, lawn) + fine * rough + bump * mix(0.10, 0.28, lawn));
  float clay = smoothstep(2.1, 2.5, red) * (1.0 - smoothstep(6.0, 7.0, red)) * step(c.g, 2.7 * c.b) * step(0.05, c.r);
  if (clay > 0.0 && !level) { // brick: courses of 7.5 cm, each second one shifted by half a brick, and no two bricks alike
    float show = clay * (1.0 - smoothstep(0.012, 0.04, px));
    vec2 q = vec2(p.x / 0.23, p.y / 0.075);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 e = abs(fract(q) - 0.5) * vec2(0.23, 0.075), w = vec2(0.115, 0.0375) - e; // distance to the joint in metres
    float joint = 1.0 - smoothstep(0.004 - px * 0.3, 0.007 + px, min(w.x, w.y));
    float tone = texelFetch(uGrain, ivec2(floor(q)) & 63, 0).r - 0.5;
    c = mix(c, mix(c * (1.0 + 0.34 * tone), c * 0.72 + 0.10, joint * 0.75), show);
  }
  if (clay > 0.0 && n.y > 0.6 && n.y < 0.97) { // clay tiles: rows that follow the slope
    float row = fract(wp.y / 0.17), show = clay * (1.0 - smoothstep(0.03, 0.12, px));
    k *= 1.0 + show * (0.16 * row - 0.10 - 0.16 * (1.0 - smoothstep(0.0, 0.2, row)));
  }
  return c * k;
}`;
// Trees: clumps of leaves on the crown, rings or furrows on the trunk, and light that comes through the leaves when you look
// toward the sun. A crown is a smooth ball, so its own shadow is read a step closer to the sun, or its facets would show.
const LEAVES = /* glsl */`
uniform sampler2D uGrain;
vec3 leaves(vec3 c, vec3 wp) {
  float far = distance(cameraPosition, wp);
  if (uDetail == 0.0 || far > 160.0) return c;
  vec3 p = wp * 0.045, q = wp * 0.24, s = uSunDir * 0.012; // clumps of about 35 cm and leaves of about 7 cm
  float l = log2(far * 0.0008 * 64.0) , a = max(0.0, l + log2(0.045) + 0.5), b = max(0.0, l + log2(0.24) + 0.5);
  float big = textureLod(uGrain, p.xy, a).r + textureLod(uGrain, p.zy + 0.37, a).r + textureLod(uGrain, p.xz + 0.71, a).r - 1.5;
  float sun = textureLod(uGrain, p.xy + s.xy, a).r + textureLod(uGrain, p.zy + 0.37 + s.zy, a).r + textureLod(uGrain, p.xz + 0.71 + s.xz, a).r - 1.5;
  float small = textureLod(uGrain, q.xy, b).r + textureLod(uGrain, q.zy + 0.2, b).r - 1.0;
  return c * (1.0 + (1.0 - smoothstep(80.0, 160.0, far)) * (0.10 * big + 0.22 * (big - sun) + 0.26 * small));
}
vec3 bark(vec3 c, vec3 wp) { // rings around the trunk, and furrows along it
  float far = distance(cameraPosition, wp), near = 1.0 - smoothstep(18.0, 45.0, far);
  if (uDetail == 0.0 || near <= 0.0) return c;
  float l = max(0.0, log2(far * 0.0008 * 64.0) + 0.5);
  float ring = textureLod(uGrain, vec2(wp.y * 0.19, (wp.x + wp.z) * 0.02), max(0.0, l - 2.4)).r, furrow = textureLod(uGrain, wp.xz * 0.3 + wp.y * 0.006, l).r;
  return c * (1.0 + near * (0.34 * (ring - 0.5) + 0.40 * (furrow - 0.5)));
}
vec3 leafLight(vec3 c, vec3 n, vec3 wp) {
  float open = openSky(wp + vec3(0.0, 2.0, 0.0), vec3(0.0, 1.0, 0.0)), shadow = sunShadow(wp + uSunDir * 0.7, n);
  vec3 col = twoTone(c, n, shadow, mix(0.8, 1.0, open)) + 0.5 * lampLight(c, n, wp), view = normalize(wp - cameraPosition);
  float edge = 1.0 - abs(dot(n, view)), toward = max(dot(view, uSunDir), 0.0);
  float through = toward * toward * (0.25 + 0.75 * edge * edge) * (1.0 - uNight);  // thin at the rim, thick in the middle
  return col + c * uSunTint * (vec3(1.5, 1.35, 0.5) * through + 0.10 * edge * edge * edge);
}`;
// Give the still things in a group these surfaces. Not for people and rides: the grain hangs in the world, not on the body.
export function roughen(group) {
  group?.traverse(o => { if (o.material?.isShaderMaterial) o.material.defines.SURFACE = 1; });
}

// One shared material for anything coloured per vertex (trees, the player, hand-built landmarks). Instanced meshes
// with instance colours multiply them in where the vertex attribute aTint says so. Share it: a new ShaderMaterial
// per object costs a program switch.
export function solidMaterial(emissive = false, leaves = false) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U },
    defines: { ...(emissive && { NIGHT_LIGHTS: 1 }), ...(leaves && { LEAVES: 1 }) },
    vertexColors: true,
    vertexShader: /* glsl */`
      varying vec3 vCol, vN, vWorld;
      #ifdef NIGHT_LIGHTS
      attribute float aGlow;
      varying float vGlow;
      #endif
      #ifdef USE_INSTANCING_COLOR
      attribute float aTint; // how much the per-instance colour applies (trees: crown 1, trunk 0)
      #endif
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vCol = color;
        #ifdef NIGHT_LIGHTS
        vGlow = aGlow;
        #endif
        #ifdef USE_INSTANCING_COLOR
        vCol *= mix(vec3(1.0), instanceColor, aTint);
        #endif
        vec4 wp = m * vec4(position, 1.0); vWorld = wp.xyz;
        vN = normalize(mat3(m) * normal);
        #ifdef LEAVES
        vN *= 0.25 + 0.75 * aTint; // the length says what it is: crown 1, trunk 0.25
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      #ifdef SURFACE
      ${SURFACE}
      #endif
      #ifdef LEAVES
      ${LEAVES}
      #endif
      varying vec3 vCol, vN, vWorld;
      #ifdef NIGHT_LIGHTS
      varying float vGlow;
      #endif
      void main() {
        vec3 n = normalize(vN), col = vCol;
        #ifdef SURFACE
        col = surface(col, n, vWorld);
        #endif
        #ifdef LEAVES
        col = dot(vN, vN) > 0.2 ? leafLight(leaves(col, vWorld), n, vWorld) : lightOn(bark(col, vWorld), n, vWorld);
        #else
        col = lightOn(col, n, vWorld);
        #endif
        #ifdef SURFACE
        float glass = glassy(vCol, n);
        if (glass > 0.0) col = reflection(col, n, vWorld, glass);
        #endif
        #ifdef NIGHT_LIGHTS
        col += uNight * vGlow * vec3(1.35, 0.72, 0.24);
        #endif
        gl_FragColor = vec4(fog(col, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Shared animated water & fountain spray material: sky-tinted reflection, concentric ripples, gentle spray pulse.
// Vertex attribute aGlow encodes 0 = basin water surface, >0.5 = rising aerated white fountain plume/foam.
export function waterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexColors: true,
    vertexShader: /* glsl */`
      uniform float uTime;
      attribute float aGlow;
      varying vec3 vCol, vN, vWorld, vLocal;
      varying float vFoam;
      void main() {
        vec3 p = position;
        vFoam = aGlow;
        if (aGlow > 0.5) {
          float pulse = 1.0 + 0.08 * sin(uTime * 5.2 + p.y * 4.5 + p.x * 3.0);
          p.y *= 0.94 + 0.07 * sin(uTime * 4.1 + length(p.xz) * 4.0);
          p.xz *= pulse;
        } else {
          float r = length(p.xz);
          p.y += 0.012 * sin(r * 5.5 - uTime * 3.8);
        }
        vLocal = position;
        vCol = color;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorld = wp.xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform float uTime;
      varying vec3 vCol, vN, vWorld, vLocal;
      varying float vFoam;
      void main() {
        float r = length(vLocal.xz);
        vec3 n = normalize(vN);
        vec3 col;
        if (vFoam > 0.5) {
          float shimmer = 0.88 + 0.12 * sin(vLocal.y * 9.0 - uTime * 9.5 + r * 6.0);
          vec3 spray = mix(vCol, vec3(0.95, 0.98, 1.0), shimmer * 0.65);
          col = lightOn(spray, n, vWorld) + uNight * vec3(0.14, 0.16, 0.22);
        } else {
          float wave = 0.5 + 0.5 * sin(r * 6.0 - uTime * 3.8);
          float ringFoam = smoothstep(0.75, 0.98, wave) * smoothstep(2.2, 0.4, r) * 0.45, turn = r * 6.0 - uTime * 3.8;
          vec3 up = normalize(vec3(sin(turn) * 0.07 * vLocal.x / max(r, 0.1), 1.0, sin(turn) * 0.07 * vLocal.z / max(r, 0.1))), view = normalize(vWorld - cameraPosition), back = reflect(view, up);
          float sun = sunShadow(vWorld, vec3(0.0, 1.0, 0.0)), fresnel = 0.06 + 0.94 * pow(1.0 - max(dot(-view, up), 0.0), 4.0);
          col = twoTone(mix(vCol, vec3(0.92, 0.96, 1.0), ringFoam), up, sun, 1.0);
          col = mix(col, skyColor(vec3(back.x, abs(back.y), back.z)), fresnel * (1.0 - ringFoam)) + sun * uSunTint * (1.0 - uNight) * smoothstep(0.99, 0.999, dot(back, uSunDir));
          col += uNight * vec3(0.04, 0.08, 0.12);
        }
        gl_FragColor = vec4(fog(col, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Swimming pool water: see-through, so the floor and the people in it show. `surface` lists the corners of flat triangles
// and the depth under each. A light pattern lies on the floor, ripples run over the surface, and the drops of one splash
// ride in the same mesh, so all of it is one draw call. ripple() and splash() take world metres and a strength near 1.
const RIPPLES = 8, DROPS = 36;
export function poolWater({ position, aDepth }, [cx, cy, cz]) {
  const drop = new Float32Array((aDepth.length + DROPS * 3) * 3);
  position = [...position]; aDepth = [...aDepth];
  for (let i = 0; i < DROPS; i++) for (let k = 0; k < 3; k++) { // depth -1 marks a drop: its angle, speed outwards and speed up
    drop.set([i * 2.4, 0.5 + (i * 7 % 11) / 7, 1.6 + (i * 5 % 9) / 4], aDepth.length * 3);
    position.push(cx, cy, cz); aDepth.push(-1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('aDepth', new THREE.Float32BufferAttribute(aDepth, 1));
  geometry.setAttribute('aDrop', new THREE.BufferAttribute(drop, 3));
  const ripples = Array.from({ length: RIPPLES }, () => new THREE.Vector4()), shot = new THREE.Vector4();
  const material = new THREE.ShaderMaterial({
    uniforms: { ...U, uRipple: { value: ripples }, uSplash: { value: shot }, uShallow: { value: lin('#45c6e2') }, uDeep: { value: lin('#1583c2') } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      uniform float uTime; uniform vec4 uSplash; // x, z, start, strength
      attribute float aDepth; attribute vec3 aDrop;
      varying vec3 vWorld; varying float vDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDepth = aDepth;
        float age = uTime - uSplash.z;
        if (aDepth < 0.0) {
          float up = aDrop.z * (0.5 + 0.5 * uSplash.w), k = float(gl_VertexID % 3) * 2.094 + aDrop.x * 3.0 + age * 4.0;
          wp.xz = uSplash.xy + vec2(cos(aDrop.x), sin(aDrop.x)) * (0.25 + aDrop.y * age);
          wp.y += up * age - 4.9 * age * age;
          vec4 eye = viewMatrix * wp;
          eye.xy += vec2(cos(k), sin(k)) * (0.025 + 0.02 * aDrop.y);
          vWorld = wp.xyz;
          gl_Position = uSplash.w > 0.0 && age * 4.9 < up ? projectionMatrix * eye : vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform float uTime; uniform vec3 uShallow, uDeep; uniform vec4 uRipple[${RIPPLES}];
      varying vec3 vWorld; varying float vDepth;
      float web(vec2 p) { // bright threads where two bent waves cancel out
        float a = sin(p.x * 2.5 + 1.3 * sin(p.y * 2.1 + uTime * 0.8)), b = sin(p.y * 2.8 + 1.3 * sin(p.x * 2.2 - uTime * 0.7));
        float t = 1.0 - min(1.0, abs(a + b) * 0.9);
        return t * t * t;
      }
      void main() {
        if (vDepth < 0.0) {
          gl_FragColor = vec4(fog(twoTone(vec3(0.86, 0.95, 1.0), vec3(0.0, 1.0, 0.0), 1.0, 1.0), vWorld), 0.9);
        } else {
          vec2 p = vWorld.xz, g = vec2(0.0);
          float far = distance(cameraPosition, vWorld), near = 1.0 - smoothstep(30.0, 90.0, far), crest = 0.0;
          if (near > 0.0) {
            g = near * 0.035 * vec2(cos(p.x * 2.3 + p.y * 1.1 + uTime * 1.5) + cos(p.x * 4.1 - p.y * 2.7 - uTime * 2.1), cos(p.y * 2.6 - p.x * 1.4 + uTime * 1.3) + cos(p.y * 4.7 + p.x * 2.2 + uTime * 1.9));
            for (int i = 0; i < ${RIPPLES}; i++) {
              vec4 r = uRipple[i];
              float age = uTime - r.z;
              if (r.w <= 0.0 || age > 3.0) continue;
              vec2 d = p - r.xy;
              float l = length(d), w = l - 0.15 - 1.1 * age, h = r.w * exp(-1.4 * age) * exp(-14.0 * w * w);
              g += d / max(l, 0.01) * h * w * 3.0;
              crest += h;
            }
          }
          vec3 n = normalize(vec3(g.x, 1.0, g.y)), view = normalize(cameraPosition - vWorld), under = refract(-view, n, 0.75);
          float way = vDepth / max(-under.y, 0.3), deep = 1.0 - exp(-0.42 * way), up = max(dot(view, n), 0.0), fresnel = pow(1.0 - up, 4.0);
          float sun = sunShadow(vWorld, vec3(0.0, 1.0, 0.0));
          vec3 col = twoTone(mix(uShallow, uDeep, deep), vec3(0.0, 1.0, 0.0), sun, 1.0);
          float light = near * web(p + under.xz * way) * (1.0 - 0.55 * deep) * (0.35 + 0.65 * sun);
          col += light * 0.34 * uSunTint + uNight * vec3(0.015, 0.16, 0.21) * (0.6 + light);
          float alpha = mix(0.24, 0.84, deep) + light * 0.12;
          col = mix(col, skyColor(reflect(-view, n)), 0.7 * fresnel);
          alpha = mix(alpha, 0.92, 0.7 * fresnel);
          float glint = near * smoothstep(0.985, 0.999, dot(reflect(-view, n), uSunDir)) * (1.0 - uNight) * sun, foam = min(0.75, crest);
          col = mix(col, uSunTint, max(0.7 * glint, foam * 0.6));
          gl_FragColor = vec4(fog(col, vWorld), max(alpha, max(glint * 0.8, foam)));
        }
        #include <colorspace_fragment>
      }`,
  });
  let next = 0;
  const ripple = (x, z, strength = 1) => { ripples[next++ % RIPPLES].set(x, z, U.uTime.value, strength); };
  const splash = (x, z, strength = 1) => { shot.set(x, z, U.uTime.value, strength); ripple(x, z, strength); };
  return { mesh: new THREE.Mesh(geometry, material), ripple, splash };
}

// Mark only intentional light sources before merging the parts.
export function paintLit(geo, hex, glow = 0) {
  const values = new Float32Array(geo.attributes.position.count).fill(glow);
  geo.setAttribute('aGlow', new THREE.BufferAttribute(values, 1));
  return paint(geo, hex);
}

// Paint a geometry with one colour as a vertex attribute (so differently coloured parts can be merged into one mesh).
export function paint(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
