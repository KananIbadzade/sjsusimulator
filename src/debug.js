// debug.js: window.toolkit, the handles that let you (or a coding agent) check your own work from the console.
//
//   await toolkit.snap('north-lawn', 30)  renders 30 frames and saves a PNG: served by tools/serve.py it lands in
//                                         .snaps/north-lawn.png; anywhere else the browser downloads it.
//   toolkit.step(40)                      advances 40 frames of 1/30 s (a hidden tab throttles requestAnimationFrame)
//   toolkit.bench(60)                     GPU-synced ms per frame (median and p90), draw calls, triangles
//   toolkit.go(x, z)                      moves the player (local metres: +x east, +z south)
//   toolkit.look(yaw, pitch)              aims the camera (radians; yaw 0 looks north, pitch < 0 looks down a bit)
//   toolkit.freeCam = { pos: [x, y, z], at: [x, y, z] }   a free camera for overviews; set it back to null after
//   toolkit.flag(note)                    copies the aim circle in the middle of the view.
//                                         Q or F copies 10 m. Z, then Q or F, copies 20 m.
//   toolkit.info                          what was built: counts, triangles, draw calls, landmarks
// Keep these out of the shipped build if you like, but keep them while you build: you cannot judge what you
// cannot snapshot or measure.
import * as THREE from 'three';
import { inside, closest } from './geom.js';

const AIM_NEAR = 10, AIM_FAR = 20;

export function installDebug({ renderer, scene, buildings, frame, player, heightAt, info, minimap, play, quality, students, live, others, seats, clock }) {
  const step = (n = 1) => { for (let i = 0; i < n; i++) frame(1 / 30); };
  let toast = null, toastTimer = 0;
  function showToast(text) {
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'dev-flag-toast';
      toast.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);padding:7px 12px;' +
        'border-radius:6px;background:rgba(8,37,66,.92);color:#fffefa;font:12px/1.35 ui-monospace,SFMono-Regular,monospace;' +
        'box-shadow:0 4px 16px rgba(0,0,0,.25);border-left:3px solid #e5a823;max-width:min(90vw,680px);' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:60;opacity:0;transition:opacity .2s;';
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
  }
  const marker = new THREE.Group();
  marker.name = 'aim-marker';
  marker.visible = false;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({ color: '#e5a823' }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(AIM_NEAR, AIM_NEAR, 1);
  let nextRadius = AIM_NEAR;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#e5a823' }),
  );
  marker.add(ring, dot);
  scene?.add(marker);

  function nearest(b, x, z) {
    if (inside(b.rings, x, z)) return { x, z };
    let best = null;
    for (const r of b.rings) for (let i = 0; i < r.length; i++) {
      const q = r[(i + 1) % r.length];
      const c = closest(x, z, r[i][0], r[i][1], q[0], q[1]);
      if (!best || c[2] < best[2]) best = c;
    }
    return { x: best?.[0] ?? x, z: best?.[1] ?? z, d: best ? Math.sqrt(best[2]) : Infinity };
  }
  function inCircle(x, z, px, pz, radius) {
    return (x - px) ** 2 + (z - pz) ** 2 <= radius * radius;
  }
  function aim(radius) {
    const st = player.state ?? {};
    const yaw = st.camYaw ?? 0, pitch = st.camPitch ?? 0;
    const ox = Math.sin(yaw) * Math.cos(pitch), oy = -Math.sin(pitch), oz = Math.cos(yaw) * Math.cos(pitch);
    const eye = player.pos.y + 1.62;
    const x0 = player.pos.x - ox * 0.4, y0 = eye - oy * 0.4, z0 = player.pos.z - oz * 0.4;
    let hit = null;
    for (let t = 1; t < 200 && !hit; t += 0.75) {
      const x = x0 - ox * t, y = y0 - oy * t, z = z0 - oz * t;
      const g = heightAt(x, z);
      if (y <= g + 0.15) { hit = { x, y: g, z, kind: 'ground' }; break; }
      const rec = buildings?.records?.find(b => {
        const [a, c, d, e] = b.box;
        return x >= a && x <= d && z >= c && z <= e && y < b.top + 1 && y > b.base - 2 && inside(b.rings, x, z);
      });
      if (rec) hit = { x, y, z, kind: 'building', id: rec.id };
    }
    if (!hit) {
      const x = player.pos.x - ox * 25, z = player.pos.z - oz * 25;
      hit = { x, y: heightAt(x, z), z, kind: 'far' };
    }
    const around = (buildings?.records ?? [])
      .map(b => { const n = nearest(b, hit.x, hit.z); return { id: b.id, name: b.name || '', d: n.d ?? 0, ok: inCircle(n.x, n.z, hit.x, hit.z, radius) }; })
      .filter(b => b.ok)
      .sort((a, b) => a.d - b.d);
    return { hit, around, yaw, pitch, radius };
  }
  function showAim(spot) {
    marker.visible = true;
    ring.scale.set(spot.radius, spot.radius, 1);
    marker.position.set(spot.hit.x, spot.hit.y + 0.15, spot.hit.z);
    dot.position.set(0, 0.5, 0);
  }
  function flag(note = '') {
    const { x, y, z } = player.pos;
    const mode = player.getMode?.() ?? 'foot';
    const radius = nextRadius;
    nextRadius = AIM_NEAR;
    const spot = aim(radius);
    const fmt = (v, d) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
    const names = spot.around.map(b => `${b.name || b.id} (${b.id}, ${b.d.toFixed(0)}m)`).join('; ') || `none within ${radius}m`;
    const parts = [
      `view: (${fmt(x, 1)}, ${fmt(y, 1)}, ${fmt(z, 1)})`,
      `yaw: ${fmt(spot.yaw, 2)}`,
      `pitch: ${fmt(spot.pitch, 2)}`,
      `mode: ${JSON.stringify(mode)}`,
      `aim: (${fmt(spot.hit.x, 1)}, ${fmt(spot.hit.y, 1)}, ${fmt(spot.hit.z, 1)})`,
      `aimKind: ${spot.hit.kind}`,
      `radius: ${radius}`,
      `buildings: ${JSON.stringify(names)}`,
    ];
    if (note) parts.push(`note: ${JSON.stringify(String(note))}`);
    const line = `- [${parts.join(', ')}]`;
    try { navigator.clipboard?.writeText?.(line)?.catch?.(() => {}); } catch { /* clipboard unavailable */ }
    console.info('toolkit.flag:', line);
    showAim(spot);
    showToast(`Copied ${radius}m circle: ${names}`);
    return line;
  }
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.code === 'KeyZ' && !e.shiftKey) {
      nextRadius = nextRadius === AIM_FAR ? AIM_NEAR : AIM_FAR;
      showToast(nextRadius === AIM_FAR ? 'Next Q or F copies a 20 m circle.' : 'Next Q or F copies a 10 m circle.');
    }
    if ((e.code === 'KeyQ' || e.code === 'KeyF') && !e.shiftKey) flag();
  });
  window.toolkit = {
    info, renderer, player, students, live, others, seats, heightAt, step, flag, freeCam: null,
    play: () => { play(); step(2); }, // skip the flyover and transition for deterministic gameplay captures
    time: hour => { clock.fix(hour); step(); }, // holds one hour (8, 14, 18, 21); without a number it is the time in San José again
    quality: mode => { if (mode) quality?.setMode(mode); step(2); return quality?.state(); },
    go: (x, z, y) => { player.go(x, z, y); step(2); return [x, +player.pos.y.toFixed(2), z]; },
    look: (yaw, pitch) => { player.look(yaw, pitch); step(2); },
    mode: m => { player.setMode(m); step(2); return player.getMode(); },
    map: open => { minimap?.setOpen(open); step(2); return minimap?.isOpen(); },
    async snap(name = 'snap', frames = 30) {
      step(frames);
      const blob = await new Promise(r => renderer.domElement.toBlob(r, 'image/png')); // copies the frame just drawn
      try {
        const res = await fetch(`/__snap/${encodeURIComponent(name)}.png`, { method: 'POST', body: blob });
        if (res.ok) return `.snaps/${name}.png`;
      } catch { /* not served by tools/serve.py: download instead */ }
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${name}.png` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return `downloaded ${name}.png`;
    },
    bench(n = 60) {
      const gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
      for (let i = 0; i < n + 5; i++) {
        const t0 = performance.now();
        frame(1 / 30);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // blocks until the GPU has finished the frame
        if (i >= 5) ms.push(performance.now() - t0);
      }
      ms.sort((a, b) => a - b);
      const { calls, triangles } = renderer.info.render;
      return { ms: +ms[n >> 1].toFixed(2), p90: +ms[Math.floor(n * 0.9)].toFixed(2), calls, triangles,
        px: [renderer.domElement.width, renderer.domElement.height], glError: gl.getError() };
    },
  };
  console.info('toolkit: built', info);
  return () => window.toolkit?.freeCam;
}
