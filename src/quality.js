// quality.js: Low / Medium / High / Auto quality presets and frame-time resolution scaler.

export const QUALITY_MODES = [
  { id: 'auto', label: 'Auto' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

const TIERS = ['low', 'medium', 'high'];

export function createQuality({ renderer, camera, trees, shadows, touch, recovering }) {
  const presets = {
    low:    { maxPx: 1.0e6, dpr: touch ? 2 : 1, treeFar: 750,  lodNear: 120, shadow: 0 },
    medium: { maxPx: touch ? 1.6e6 : 2.3e6, dpr: 2, treeFar: 1150, lodNear: 180, shadow: touch ? 0 : 1024 },
    high:   { maxPx: touch ? 2.0e6 : 3.7e6, dpr: 2, treeFar: 1600, lodNear: 240, shadow: touch ? 0 : 2048 },
  };

  let mode = recovering ? 'low' : 'auto';
  let tier = recovering ? 'low' : touch ? 'medium' : 'high';
  let scale = 1.0;
  let lastW = 0, lastH = 0, lastRatio = 0;
  let avgMs = 16.6, sampleCount = 0, cooldown = 0;

  function applySize(force = false) {
    const w = innerWidth || 1280, h = innerHeight || 800;
    const cfg = presets[tier];
    const cap = (recovering ? Math.min(cfg.maxPx, 1.0e6) : cfg.maxPx) * scale * scale;
    const ratio = Math.max(0.5, Math.min(devicePixelRatio, cfg.dpr, Math.sqrt(cap / (w * h))));
    if (!force && w === lastW && h === lastH && Math.abs(ratio - lastRatio) < 0.02) return;
    lastW = w; lastH = h; lastRatio = ratio;
    renderer.setDrawingBufferSize(w, h, ratio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function applyTier() {
    trees.setQuality(presets[tier]);
    shadows.setQuality(presets[tier].shadow);
    applySize(true);
  }

  function setMode(next) {
    if (!QUALITY_MODES.some(m => m.id === next)) return;
    mode = next;
    scale = 1.0;
    avgMs = 16.6;
    sampleCount = 0;
    cooldown = 0;
    tier = next === 'auto' ? (recovering ? 'low' : touch ? 'medium' : 'high') : next;
    applyTier();
  }

  // Called once per real animation frame with raw frame delta in ms.
  function sample(frameMs) {
    if (mode !== 'auto' || frameMs <= 0 || frameMs > 120) return;
    avgMs = avgMs * 0.92 + frameMs * 0.08;
    sampleCount++;
    if (cooldown > 0) { cooldown--; return; }
    if (sampleCount < 45) return;

    const idx = TIERS.indexOf(tier);
    if (avgMs > 20.5) {
      if (scale > 0.72) {
        scale = Math.max(0.68, scale - 0.08);
        applySize();
        cooldown = 35;
      } else if (idx > 0) {
        tier = TIERS[idx - 1];
        scale = 0.95;
        applyTier();
        cooldown = 75;
      }
    } else if (avgMs < 11.5) {
      if (scale < 0.99) {
        scale = Math.min(1.0, scale + 0.06);
        applySize();
        cooldown = 45;
      } else if (idx < (touch ? 1 : 2) && !recovering) {
        tier = TIERS[idx + 1];
        scale = 0.88;
        applyTier();
        cooldown = 90;
      }
    }
  }

  addEventListener('resize', () => applySize(true));
  applyTier();

  return {
    setMode,
    sample,
    resize: () => applySize(true),
    state: () => ({ mode, tier, scale: +scale.toFixed(2) }),
  };
}
