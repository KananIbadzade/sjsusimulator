// ambience.js: quiet generated wind, footfalls, and bird chirps. No audio files.
export function createAmbience() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx, windGain, stepGain, chirpAt = 0, lastPhase = 0, started = false;

  function start() {
    if (!Ctx) return;
    if (!ctx) {
      ctx = new Ctx();
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      src.connect(filter).connect(windGain).connect(ctx.destination);
      src.start();
      const stepSrc = ctx.createBufferSource();
      stepSrc.buffer = noise;
      stepSrc.loop = true;
      const stepFilter = ctx.createBiquadFilter();
      stepFilter.type = 'bandpass';
      stepFilter.frequency.value = 160;
      stepGain = ctx.createGain();
      stepGain.gain.value = 0;
      stepSrc.connect(stepFilter).connect(stepGain).connect(ctx.destination);
      stepSrc.start();
    }
    ctx.resume();
    started = true;
  }

  function chirp() {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1600 + Math.random() * 900, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(2200 + Math.random() * 400, ctx.currentTime + 0.07);
    g.gain.setValueAtTime(0.015, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.13);
  }

  function update(player) {
    if (!started || !ctx) return;
    const st = player.state;
    const flying = st.mode === 'fly';
    const speed = Math.hypot(st.vx, st.vz, flying ? st.vy : 0);
    const wind = flying ? 0.02 + Math.min(0.06, speed / 1400) : 0.008 + Math.min(0.018, speed / 900);
    windGain.gain.setTargetAtTime(wind, ctx.currentTime, 0.15);
    if (!flying && st.ground && speed > 0.7 && st.phase < lastPhase) {
      stepGain.gain.cancelScheduledValues(ctx.currentTime);
      stepGain.gain.setValueAtTime(st.boost ? 0.045 : 0.028, ctx.currentTime);
      stepGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    }
    lastPhase = st.phase;
    if (!flying && ctx.currentTime > chirpAt) {
      chirp();
      chirpAt = ctx.currentTime + 3 + Math.random() * 5;
    }
  }

  addEventListener('pointerdown', start);
  addEventListener('keydown', start);
  return { update };
}
