// ambience.js: procedural campus soundscape (footsteps, bike, scooter, wind, birds, fountains, squirrels, soft music).
const FOUNTAINS = [
  [39.0, 74.3],    // Paseo de San Carlos / 7th Street Plaza fountain
  [-191.0, 60.2],  // Tower Lawn circular fountain
];
// Gentle sunny campus progression (Cmaj9 -> Fmaj7 -> Am7 -> G6)
const CHORDS = [
  [261.63, 329.63, 392.00, 493.88, 587.33],
  [174.61, 261.63, 329.63, 440.00, 523.25],
  [220.00, 261.63, 329.63, 392.00, 493.88],
  [196.00, 293.66, 329.63, 392.00, 440.00],
];

export function createAmbience() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx, sfxBus, musicBus, windGain, windFilter, waterGain, waterFilter;
  let beeGain, bikeRollGain, scooterOsc, scooterSub, scooterGain;
  let started = false, sfxOn = true, musicOn = true;
  let lastHalf = 0, lastMode = 'foot', bikeTickAt = 0, chirpAt = 0, dripAt = 0, squirrelAt = 0, chordAt = 0, chordIdx = 0;

  function makeNoise(ac) {
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function start() {
    if (!Ctx) return;
    if (!ctx) {
      ctx = new Ctx();
      const noise = makeNoise(ctx);
      sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 1 : 0; musicBus.connect(ctx.destination);

      // Continuous wind layer (scales frequency & gain for walking, running, and flying)
      const wSrc = ctx.createBufferSource(); wSrc.buffer = noise; wSrc.loop = true;
      windFilter = ctx.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.frequency.value = 380;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      wSrc.connect(windFilter).connect(windGain).connect(sfxBus);
      wSrc.start();

      // Continuous proximity fountain splash layer
      const fSrc = ctx.createBufferSource(); fSrc.buffer = noise; fSrc.loop = true;
      waterFilter = ctx.createBiquadFilter(); waterFilter.type = 'bandpass'; waterFilter.frequency.value = 1450; waterFilter.Q.value = 0.7;
      waterGain = ctx.createGain(); waterGain.gain.value = 0;
      fSrc.connect(waterFilter).connect(waterGain).connect(sfxBus);
      fSrc.start();

      // Bees at the flower beds: a low hum that trembles
      const hum = ctx.createOscillator(), tremble = ctx.createOscillator(), depth = ctx.createGain(), soft = ctx.createBiquadFilter();
      hum.type = 'sawtooth'; hum.frequency.value = 212; tremble.frequency.value = 7; depth.gain.value = 9; soft.type = 'lowpass'; soft.frequency.value = 760;
      beeGain = ctx.createGain(); beeGain.gain.value = 0;
      tremble.connect(depth).connect(hum.frequency); hum.connect(soft).connect(beeGain).connect(sfxBus);
      hum.start(); tremble.start();

      // Continuous bicycle tire roll layer
      const bSrc = ctx.createBufferSource(); bSrc.buffer = noise; bSrc.loop = true;
      const bFilt = ctx.createBiquadFilter(); bFilt.type = 'bandpass'; bFilt.frequency.value = 260; bFilt.Q.value = 1.4;
      bikeRollGain = ctx.createGain(); bikeRollGain.gain.value = 0;
      bSrc.connect(bFilt).connect(bikeRollGain).connect(sfxBus);
      bSrc.start();

      // Continuous e-scooter electric hub-motor hum layer (subtle pure sine whisper)
      scooterOsc = ctx.createOscillator(); scooterOsc.type = 'sine'; scooterOsc.frequency.value = 180;
      scooterSub = ctx.createOscillator(); scooterSub.type = 'sine'; scooterSub.frequency.value = 360;
      const sFilt = ctx.createBiquadFilter(); sFilt.type = 'lowpass'; sFilt.frequency.value = 700;
      scooterGain = ctx.createGain(); scooterGain.gain.value = 0;
      scooterOsc.connect(sFilt); scooterSub.connect(sFilt);
      sFilt.connect(scooterGain).connect(sfxBus);
      scooterOsc.start(); scooterSub.start();

      chirpAt = ctx.currentTime + 3;
      chordAt = ctx.currentTime + 0.8;
    }
    if (ctx.state === 'suspended') ctx.resume();
    started = true;
  }

  function footstep(t, boost) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    const base = (boost ? 118 : 98) + Math.random() * 20;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.05);
    g.gain.setValueAtTime(boost ? 0.028 : 0.016, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.06);
    o.connect(g).connect(sfxBus);
    o.start(t); o.stop(t + 0.065);
  }

  function bikeTick(t, speed) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    const f = 1350 + Math.min(800, speed * 36) + Math.random() * 120;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(600, t + 0.015);
    g.gain.setValueAtTime(0.0045, t);
    g.gain.exponentialRampToValueAtTime(0.0003, t + 0.017);
    o.connect(g).connect(sfxBus);
    o.start(t); o.stop(t + 0.019);
  }

  // One bird: a few notes of a sine, each [start s, from Hz, to Hz, length s]. It sings from a tree, so it has a direction and a distance.
  const BIRDS = [
    r => { const f = 2200 + r * 700; return [[0, f, f * 1.38, 0.1], [0.14, f, f * 1.38, 0.1]]; },                                  // sparrow, two chirps
    () => [0, 1, 2].map(k => [k * 0.09, 1900 + k * 340, 2500 - k * 160, 0.075]),                                                    // mockingbird, a short trill
    () => [[0, 520, 610, 0.18], [0.18, 600, 480, 0.28], [0.62, 500, 480, 0.24], [0.98, 500, 470, 0.24]],                            // mourning dove
    r => Array.from({ length: 5 + Math.floor(r * 4) }, (_, k) => [k * 0.075, 4300 - k * 260, 3700 - k * 240, 0.055]),               // finch, falling
    r => [0, 1, 2, 3].map(k => [k * 0.27, (k % 2 ? 2350 : 1950) + r * 300, (k % 2 ? 1900 : 2500) + r * 300, 0.2]),                  // robin, up and down
    r => [0, 1].map(k => [k * 0.34, 3300 + r * 400, 5200, 0.05]).concat([[0.72, 4700, 2900, 0.3]]),                                 // hummingbird chips and a slide
  ];
  function birdCall(t, loud, pan) {
    const out = ctx.createGain(), side = ctx.createStereoPanner?.();
    out.gain.value = loud;
    if (side) { side.pan.value = pan; out.connect(side).connect(sfxBus); } else out.connect(sfxBus);
    let end = t;
    for (const [at, from, to, length] of BIRDS[Math.floor(Math.random() * BIRDS.length)](Math.random())) {
      const st = t + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(from, st);
      o.frequency.exponentialRampToValueAtTime(to, st + length * 0.85);
      g.gain.setValueAtTime(0.0004, st);
      g.gain.linearRampToValueAtTime(0.011, st + length * 0.2);
      g.gain.exponentialRampToValueAtTime(0.0004, st + length);
      o.connect(g).connect(out); o.start(st); o.stop(st + length + 0.01);
      o.onended = () => { if (st + length >= end) out.disconnect(); };
      end = Math.max(end, st + length);
    }
  }

  // A lifeguard's whistle: two short notes that tremble. loud: 0 to 1
  function whistle(loud) {
    if (!started || !ctx || loud < 0.02) return;
    for (const [at, length] of [[0, 0.16], [0.24, 0.42]]) {
      const st = ctx.currentTime + at, o = ctx.createOscillator(), pea = ctx.createOscillator(), depth = ctx.createGain(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 2850; pea.frequency.value = 38; depth.gain.value = 170;
      g.gain.setValueAtTime(0.0004, st); g.gain.linearRampToValueAtTime(0.013 * loud, st + 0.02); g.gain.setValueAtTime(0.013 * loud, st + length - 0.05); g.gain.exponentialRampToValueAtTime(0.0004, st + length);
      pea.connect(depth).connect(o.frequency); o.connect(g).connect(sfxBus);
      for (const q of [o, pea]) { q.start(st); q.stop(st + length + 0.02); }
    }
  }

  function waterDrip(t, prox) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    const f = 900 + Math.random() * 900;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.04);
    g.gain.setValueAtTime(0.006 * prox, t);
    g.gain.exponentialRampToValueAtTime(0.0003, t + 0.055);
    o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.06);
  }

  function squirrelChatter(t, prox) {
    // Classic quick "kuk-kuk-chirr" squirrel chatter
    const notes = [0, 0.075, 0.16];
    notes.forEach((off, idx) => {
      const st = t + off, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      const f = idx === 2 ? 2600 : 1850 + idx * 240;
      o.frequency.setValueAtTime(f, st);
      o.frequency.exponentialRampToValueAtTime(idx === 2 ? 1500 : f * 1.32, st + (idx === 2 ? 0.1 : 0.045));
      g.gain.setValueAtTime(0.014 * prox, st);
      g.gain.exponentialRampToValueAtTime(0.0004, st + (idx === 2 ? 0.11 : 0.05));
      o.connect(g).connect(sfxBus); o.start(st); o.stop(st + 0.12);
    });
  }

  function playChord(t) {
    const notes = CHORDS[chordIdx++ % CHORDS.length];
    for (let i = 0; i < notes.length; i++) {
      const st = t + i * 0.12, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(notes[i], st);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.008 : 0.0048, st + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0002, st + 4.4);
      o.connect(g).connect(musicBus);
      o.start(st); o.stop(st + 4.5);
    }
  }

  function setOptions({ sfx, music }) {
    if (typeof sfx === 'boolean') sfxOn = sfx;
    if (typeof music === 'boolean') musicOn = music;
    if (ctx && sfxBus && musicBus) {
      const t = ctx.currentTime;
      sfxBus.gain.setTargetAtTime(sfxOn ? 1 : 0, t, 0.08);
      musicBus.gain.setTargetAtTime(musicOn ? 1 : 0, t, 0.15);
    }
  }

  // green: open leafy ground here. quiet: 0 on a street to 1 far from one. tree(): the place of a tree nearby, or null. bees: metres to the next flower bed.
  function update(player, squirrels, { green = false, quiet = 1, tree = () => null, bees = 99 } = {}) {
    if (!started || !ctx) return;
    const t = ctx.currentTime;
    const st = player.state;
    const { x, z } = player.pos;
    const flying = st.mode === 'fly';
    const speed = Math.hypot(st.vx, st.vz, flying ? st.vy : 0);

    // 1. Wind: very quiet on the ground (even when sprinting), clear soaring rush when flying
    const windVol = flying
      ? 0.012 + Math.min(0.042, speed / 1300)
      : 0.002 + Math.min(0.0065, speed / 2200);
    const windFreq = flying ? 460 + Math.min(1300, speed * 19) : 300 + Math.min(280, speed * 16);
    windGain.gain.setTargetAtTime(windVol, t, 0.14);
    windFilter.frequency.setTargetAtTime(windFreq, t, 0.14);

    // 2. Soft left/right footsteps on foot (twice per stride cycle)
    const half = st.phase < 0.5 ? 0 : 1;
    if (st.mode === 'foot' && st.ground && speed > 0.7 && (half !== lastHalf || lastMode !== 'foot')) {
      footstep(t, st.boost);
    }
    lastHalf = half;
    lastMode = st.mode;

    // 3. Subtle bicycle roll + freewheel ticks vs quiet e-scooter electric whisper
    const bikeActive = st.mode === 'bike' && st.ground && speed > 0.6;
    bikeRollGain.gain.setTargetAtTime(bikeActive ? Math.min(0.011, speed / 1500) : 0, t, 0.08);
    if (bikeActive && t > bikeTickAt) {
      bikeTick(t, speed);
      bikeTickAt = t + Math.max(0.06, 0.36 / Math.max(speed * 0.35, 1));
    }
    const scootActive = st.mode === 'scooter' && st.ground && speed > 0.4;
    scooterGain.gain.setTargetAtTime(scootActive ? 0.002 + Math.min(0.006, speed / 2600) : 0, t, 0.08);
    if (scootActive) {
      const f = 175 + Math.min(310, speed * 15);
      scooterOsc.frequency.setTargetAtTime(f, t, 0.06);
      scooterSub.frequency.setTargetAtTime(f * 2.01, t, 0.06);
    }

    // 4. Gentle proximity fountain splash sound
    let waterProx = 0;
    if (!flying) {
      for (const [fx, fz] of FOUNTAINS) {
        const d = Math.hypot(x - fx, z - fz);
        if (d < 18) waterProx = Math.max(waterProx, Math.pow(1 - d / 18, 1.5));
      }
    }
    waterGain.gain.setTargetAtTime(waterProx * 0.028, t, 0.15);
    waterFilter.frequency.setTargetAtTime(1250 + Math.sin(t * 2.7) * 260, t, 0.1);
    if (waterProx > 0.15 && t > dripAt) {
      waterDrip(t, waterProx);
      dripAt = t + 0.22 + Math.random() * 0.42;
    }

    // 5. Gentle proximity squirrel chatter
    if (!flying && squirrels && t > squirrelAt) {
      const near = squirrels.nearest(x, z);
      if (near && near.dist < 7.5) {
        squirrelChatter(t, Math.max(0.35, 1 - near.dist / 8));
        squirrelAt = t + 3.5 + Math.random() * 4.0;
      }
    }

    // 6. Birds in the trees around: every few seconds under trees and on lawns, now and then elsewhere, quieter near a street
    if (!flying && t > chirpAt) {
      const from = tree();
      if (from) {
        const dx = from[0] - x, dz = from[1] - z, d = Math.hypot(dx, dz) || 1, across = (dx * Math.cos(st.camYaw) - dz * Math.sin(st.camYaw)) / d;
        birdCall(t, (0.4 + 0.6 * quiet) * (green ? 1 : 0.6) * Math.min(1, 9 / (d + 3)), across * 0.8);
      }
      chirpAt = t + (green ? 1.2 + Math.random() * 3.6 : 5 + Math.random() * 7);
    }
    beeGain.gain.setTargetAtTime(flying ? 0 : 0.0055 * Math.max(0, 1 - bees / 5) ** 1.5, t, 0.3);
    if (musicOn && t > chordAt) {
      playChord(t);
      chordAt = t + 4.8;
    }
  }

  addEventListener('pointerdown', start);
  addEventListener('keydown', start);
  return { update, setOptions, whistle };
}
