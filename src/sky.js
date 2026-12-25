// sky.js: a painted sky dome. The gradient is skyColor() of look.js, which the fog uses too, so terrain and buildings melt into
// the sky with no seam. In front of it: the sun, or at night the stars, a shooting star now and then and the moon, and before
// all of them clouds that drift with the wind and slowly change their shape. The dome follows the camera, so it never gets closer.
//
// The moon stands where the light of the night comes from (uSunDir), so the shadows fit. On Low and on phones (uDetail 0) the
// clouds have fewer bumps and one tone less. It is drawn after everything solid, so hidden sky costs nothing.
import * as THREE from 'three';
import { U, LIGHT, FOG } from './look.js';
import { rng } from './geom.js';

const SHOOT = { every: 40, time: 0.9 }; // seconds: one shooting star somewhere in each 40, and how long it is seen

// The shooting star at `time`: where it comes from and how far it is, or null most of the time.
export function shootingStar(time) {
  const n = Math.floor(time / SHOOT.every), r = rng(n * 31 + 7), f = (time - n * SHOOT.every - 2 - r() * (SHOOT.every - 5)) / SHOOT.time;
  if (f < 0 || f > 1) return null;
  const at = (turn, up) => new THREE.Vector3(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up));
  const turn = r() * Math.PI * 2, up = 0.45 + r() * 0.5, side = (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.25);
  return { from: at(turn, up), to: at(turn + side, up - 0.2 - r() * 0.1), f };
}

export function buildSky() {
  const shoot = { uShootA: { value: new THREE.Vector3() }, uShootB: { value: new THREE.Vector3() }, uShoot: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { ...U, ...shoot },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w * 0.999999; // behind everything
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform sampler2D uGrain;
      uniform float uTime, uShoot;
      uniform vec3 uShootA, uShootB;
      varying vec3 vDir;
      float noise(vec2 p) { // 0 to 1, soft
        vec2 i = floor(p), f = p - i;
        return textureLod(uGrain, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 64.0, 0.0).r;
      }
      float puff(vec2 p) { return abs(2.0 * noise(p) - 1.0); } // round bumps with sharp folds between them
      // How thick the clouds are at a point of their layer: over 0 there is one.
      float cloud(vec2 p) {
        vec2 slow = vec2(uTime * 0.004, 0.0);
        vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p, r = mat2(0.28, 0.96, -0.96, 0.28) * p; // turned, or the squares of the noise would add up
        float h = noise(p * 0.9 + 7.3) * 0.42 + noise(q * 1.6 - slow) * 0.50 + puff(r * 3.1 + slow) * 0.20;
        h += uDetail > 0.0 ? puff(p * 6.9 - slow * 2.0) * 0.11 + puff(q * 15.0) * 0.05 : 0.055;
        return h - 0.655; // in an hour the clouds cover between a tenth and a third of the sky
      }
      vec3 stars(vec3 d) {
        vec2 p = d.xz / (1.0 + d.y) * 62.0, c = floor(p), f = p - c; // round cells of 1 to 2 degrees
        ivec2 i = ivec2(c) & 127;
        i = (i + ivec2(19 * (i.y >> 6), 37 * (i.x >> 6))) & 63;
        float a = texelFetch(uGrain, i, 0).r, b = texelFetch(uGrain, (i + ivec2(23, 5)) & 63, 0).r, k = texelFetch(uGrain, (i + ivec2(7, 41)) & 63, 0).r, t = texelFetch(uGrain, (i + ivec2(51, 29)) & 63, 0).r;
        if (k < 0.72) return vec3(0.0);
        float bright = pow((k - 0.72) / 0.28, 5.0), px = length(fwidth(d)) * 45.0, r = 0.028 + 0.055 * bright; // px: a pixel, in cells
        float disc = smoothstep(r + px, max(0.0, r - px), length(f - 0.2 - 0.6 * vec2(a, b))) * min(1.0, r / px);
        float twinkle = 1.0 - (0.25 + 0.2 * t) * (0.5 + 0.5 * sin(uTime * (1.1 + 2.6 * t) + a * 40.0));
        return mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.88, 0.70), step(0.7, b)) * disc * (0.30 + 0.9 * bright) * twinkle;
      }
      // The moon: a pale disc with a few drawn seas and craters. a: how much of it covers the sky behind.
      vec4 moon(vec3 d) {
        const float R = 0.052; // three degrees: larger than the real one, as in a picture
        vec3 x = normalize(cross(vec3(0.0, 1.0, 0.0), uSunDir)), y = cross(uSunDir, x);
        vec2 q = vec2(dot(d, x), dot(d, y)) / R;
        float r = length(q), px = length(fwidth(d)) / R;
        if (r > 1.0 + px) return vec4(0.0);
        float dark = 0.0;
        vec3 spots[8] = vec3[8](vec3(-0.34, 0.36, 0.34), vec3(0.10, 0.52, 0.22), vec3(-0.50, -0.10, 0.24), vec3(0.42, 0.18, 0.20), vec3(0.18, -0.46, 0.17), vec3(-0.18, -0.62, 0.12), vec3(0.60, -0.28, 0.13), vec3(-0.06, 0.02, 0.10));
        for (int i = 0; i < 8; i++) {
          float e = length(q - spots[i].xy) / spots[i].z;
          dark = max(dark, smoothstep(1.0 + px * 4.0, 0.9 - px * 4.0, e) * (i < 4 ? 0.20 : 0.26));
          if (i > 3) dark -= 0.10 * smoothstep(0.25, 0.0, abs(e - 1.12)); // a light rim
        }
        vec3 col = vec3(0.92, 0.90, 0.80) * (1.0 - dark) * (1.0 - 0.22 * r * r);
        return vec4(col, smoothstep(1.0 + px, 1.0 - px, r));
      }
      void main() {
        vec3 d = normalize(vDir), sky = skyColor(d);
        float toSun = max(dot(d, uSunDir), 0.0), high = smoothstep(0.015, 0.16, d.y), lit = 1.0 - uNight; // high: at the horizon there is only the color of the fog
        sky += lit * uSunColor * smoothstep(0.9993, 0.9996, toSun);
        if (uNight > 0.0 && d.y > 0.0) {
          vec3 night = stars(d) * high;
          if (uShoot > 0.0) { // a line with a bright head and a tail that fades
            vec3 way = uShootB - uShootA; float t = clamp(dot(d - uShootA, way) / dot(way, way), 0.0, 1.0);
            night += vec3(0.85, 0.93, 1.0) * uShoot * 1.3 * t * smoothstep(0.0065 * t, 0.0, length(d - uShootA - way * t));
          }
          vec4 m = moon(d);
          float glow = (1.0 - toSun) * 60.0;
          sky += uNight * (night * (1.0 - m.a) + high * vec3(0.30, 0.38, 0.52) * (0.55 * exp(-glow * 7.0) + 0.28 * exp(-glow)));
          sky = mix(sky, m.rgb, m.a * uNight);
        }
        if (d.y > 0.015) {
          vec2 p = d.xz / (d.y + 0.16) * 1.5 + uTime * vec2(0.014, 0.006);
          float h = cloud(p), a = smoothstep(0.0, 0.055, h) * high;
          if (a > 0.0) {
            vec2 to = uSunDir.xz / (uSunDir.y + 0.35) * 0.16; // a step to the light: thinner there means a bright side
            float side = uDetail > 0.0 ? clamp(0.5 + (h - cloud(p + to)) * 3.2, 0.0, 1.0) : 0.62, body = smoothstep(0.02, 0.36, h), warm = smoothstep(0.6, 0.15, uSunColor.b); // warm: 1 at golden hour
            side = smoothstep(0.15, 0.85, side) * (1.0 - 0.45 * body) + 0.12;
            float near = pow(toSun, 6.0);
            vec3 light = mix(mix(vec3(1.0), uSunColor, 0.7) * (1.0 + 0.12 * warm), vec3(0.13, 0.19, 0.33) + vec3(0.42, 0.47, 0.52) * near * (1.0 - body), uNight);
            vec3 shade = mix(mix(mix(uSkyMid, uHorizon, 0.45) * 0.90, mix(uSkyMid, uSkyTop, 0.55) * vec3(1.05, 0.85, 0.95), warm), vec3(0.035, 0.060, 0.135) + vec3(0.03, 0.04, 0.06) * near, uNight);
            sky = mix(sky, mix(shade, light, side), a * mix(0.94, 0.90, uNight));
          }
        }
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  function update(cam) {
    mesh.position.copy(cam);
    const star = U.uNight.value > 0.5 ? shootingStar(U.uTime.value) : null;
    shoot.uShoot.value = star ? Math.sin(star.f * Math.PI) : 0;
    if (!star) return;
    const at = f => star.from.clone().lerp(star.to, f).normalize(), head = Math.min(1, star.f * 1.15);
    shoot.uShootA.value.copy(at(Math.max(0, head - 0.7))); shoot.uShootB.value.copy(at(head));
  }
  return { mesh, update };
}
