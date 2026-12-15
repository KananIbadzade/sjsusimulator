// debug.js: window.toolkit, the handles that let you (or a coding agent) check your own work from the console.
//
//   await toolkit.snap('north-lawn', 30)  renders 30 frames and saves a PNG: served by tools/serve.py it lands in
//                                         .snaps/north-lawn.png; anywhere else the browser downloads it.
//   toolkit.step(40)                      advances 40 frames of 1/30 s (a hidden tab throttles requestAnimationFrame)
//   toolkit.bench(60)                     GPU-synced ms per frame (median and p90), draw calls, triangles
//   toolkit.go(x, z)                      moves the player (local metres: +x east, +z south)
//   toolkit.look(yaw, pitch)              aims the camera (radians; yaw 0 looks north, pitch < 0 looks down a bit)
//   toolkit.freeCam = { pos: [x, y, z], at: [x, y, z] }   a free camera for overviews; set it back to null after
//   toolkit.flag(note)                    copies & logs current spot [pos, ground, yaw, pitch, mode, near] (hotkey: F)
//   toolkit.info                          what was built: counts, triangles, draw calls, landmarks
// Keep these out of the shipped build if you like, but keep them while you build: you cannot judge what you
// cannot snapshot or measure.
import { setHour } from './look.js';

export function installDebug({ renderer, frame, player, heightAt, info, minimap, play, quality }) {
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
  function flag(note = '') {
    const { x, y, z } = player.pos;
    const ground = heightAt(x, z);
    const yaw = player.state?.camYaw ?? 0;
    const pitch = player.state?.camPitch ?? 0;
    const mode = player.getMode?.() ?? 'foot';
    const placeEl = document.getElementById('place');
    const near = placeEl?.classList.contains('show')
      ? placeEl.querySelector('.title')?.textContent?.trim() || '' : '';
    const fmt = (v, d) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d);
    const parts = [
      `pos: (${fmt(x, 1)}, ${fmt(y, 1)}, ${fmt(z, 1)})`,
      `ground: ${fmt(ground, 2)}`,
      `yaw: ${fmt(yaw, 2)}`,
      `pitch: ${fmt(pitch, 2)}`,
      `mode: ${JSON.stringify(mode)}`,
    ];
    if (near) parts.push(`near: ${JSON.stringify(near)}`);
    if (note) parts.push(`note: ${JSON.stringify(String(note))}`);
    const line = `- [${parts.join(', ')}]`;
    try { navigator.clipboard?.writeText?.(line)?.catch?.(() => {}); } catch { /* clipboard unavailable */ }
    console.info('toolkit.flag:', line);
    showToast(`Copied spot: ${line}`);
    return line;
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    flag();
  });
  window.toolkit = {
    info, renderer, player, heightAt, step, flag, freeCam: null,
    play: () => { play(); step(2); }, // skip the flyover and transition for deterministic gameplay captures
    time: hour => { setHour(hour); step(); },
    quality: mode => { if (mode) quality?.setMode(mode); step(2); return quality?.state(); },
    go: (x, z) => { player.go(x, z); step(2); return [x, +heightAt(x, z).toFixed(2), z]; },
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
