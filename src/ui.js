import { createCustomizer } from './customizer.js';
import { TIMES, setHour } from './look.js';
import { QUALITY_MODES } from './quality.js';

// Camera tracks are anchored to the SJSU bake. Drift across the facade, then
// dissolve through blue instead of flying through intervening buildings.
const tour = [
  ['Tower Hall', -214, 16, 36, -188, 13, 0],
  ['Diaz Compean Student Union', 43, 32, -56, 38, 9, -133],
  ['Dr. Martin Luther King, Jr. Library', -266, 31, 18, -334, 15, -32],
  ['Spartan Recreation and Aquatic Center', 40, 36, 68, 112, 9, 85],
];

const $ = id => document.getElementById(id);
const state = document.body.dataset;
const settings = $('settings');
export const playing = () => state.screen === 'play' && !settings.open;

function setupSettings(player, quality, ambience, others, chat) {
  const slider = $('sensitivity'), hours = $('hours'), qualities = $('qualities'), audio = $('audio');
  let saved;
  try { saved = JSON.parse(localStorage.getItem('sjsu.settings')); } catch { /* Use defaults. */ }
  let hour = TIMES.some(t => t.hour === saved?.hour) ? saved.hour : 14;
  let qual = QUALITY_MODES.some(q => q.id === saved?.quality) ? saved.quality : quality.state().mode;
  let sfx = saved?.sfx !== false, music = saved?.music !== false;
  others.show.names = saved?.names !== false;
  others.show.people = saved?.people !== false;
  others.show.chat = saved?.chat !== false;
  if (Number.isFinite(saved?.sensitivity)) slider.value = saved.sensitivity;

  const sfxBtn = document.createElement('button'), musicBtn = document.createElement('button');
  audio.append(sfxBtn, musicBtn);
  const toggles = [['names', 'Show names'], ['people', 'Show other players'], ['chat', 'Chat']].map(([key, text]) => {
    const button = document.createElement('button');
    button.textContent = text;
    button.onclick = () => { others.show[key] = !others.show[key]; apply(true); };
    $('others').append(button);
    return [key, button];
  });

  function apply(save) {
    player.state.sensitivity = slider.valueAsNumber;
    $('speed').value = `${slider.value}×`;
    setHour(hour);
    quality.setMode(qual);
    ambience?.setOptions({ sfx, music });
    sfxBtn.textContent = `Sound: ${sfx ? 'On' : 'Off'}`;
    sfxBtn.setAttribute('aria-pressed', String(sfx));
    musicBtn.textContent = `Music: ${music ? 'On' : 'Off'}`;
    musicBtn.setAttribute('aria-pressed', String(music));
    for (const [key, btn] of toggles) btn.setAttribute('aria-pressed', String(others.show[key]));
    others.refresh(); chat.draw();
    $('touch-chat').hidden = !others.show.chat;
    for (const btn of hours.children) btn.setAttribute('aria-pressed', String(+btn.value === hour));
    for (const btn of qualities.children) btn.setAttribute('aria-pressed', String(btn.value === qual));
    if (save) {
      try {
        localStorage.setItem('sjsu.settings', JSON.stringify({ hour, quality: qual, sensitivity: player.state.sensitivity, sfx, music, ...others.show }));
      } catch { /* Settings still work without persistent storage. */ }
    }
  }
  sfxBtn.onclick = () => { sfx = !sfx; apply(true); };
  musicBtn.onclick = () => { music = !music; apply(true); };
  for (const time of TIMES) {
    const button = document.createElement('button');
    button.textContent = time.label;
    button.value = time.hour;
    button.onclick = () => { hour = time.hour; apply(true); };
    hours.append(button);
  }
  for (const q of QUALITY_MODES) {
    const button = document.createElement('button');
    button.textContent = q.label;
    button.value = q.id;
    button.onclick = () => { qual = q.id; apply(true); };
    qualities.append(button);
  }
  slider.oninput = () => apply(true);
  apply(false);
}

export function createUI(camera, player, campus, quality, ambience, live, others, chat) {
  const curtain = $('curtain'), sight = $('sight');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = 0, transition = 0;
  state.screen = campus ? 'title' : 'play';
  setupSettings(player, quality, ambience, others, chat);
  const showOnline = () => { const on = live.state === 'online'; $('online').textContent = on ? `${live.online} online` : 'Solo'; $('online').classList.toggle('on', on); };
  live.listen(showOnline);
  showOnline();
  $('title-settings').onclick = $('game-settings').onclick = () => {
    if (transition) return;
    if (document.pointerLockElement) document.exitPointerLock();
    player.clearInput();
    settings.showModal();
  };
  $('close-settings').onclick = () => settings.close();
  const editor = createCustomizer(camera, player, live);
  $('customize').onclick = () => {
    if (transition) return;
    curtain.style.opacity = '0';
    state.screen = 'edit';
    editor.open();
  };
  $('done').onclick = () => editor.finish(() => {
    if (state.screen !== 'edit') return;
    editor.close();
    state.screen = 'title';
    $('customize').focus();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.screen === 'edit') $('done').click();
  });

  function play() {
    if (settings.open) settings.close();
    if (state.screen === 'edit') editor.close();
    transition = 0;
    curtain.style.opacity = '0';
    state.screen = 'play';
    live.start();
    camera.fov = camera.aspect < 1 ? 75 : 55;
    camera.updateProjectionMatrix();
    player.rig.visible = true;
    $('view').focus({ preventScroll: true });
  }
  $('play').onclick = () => {
    if (reduced.matches) return play();
    if (!transition) transition = 0.001;
  };

  function fly(dt) {
    if (!reduced.matches) elapsed += dt;
    const index = Math.floor(elapsed / 10) % tour.length, second = elapsed % 10;
    const [name, x, y, z, ax, ay, az] = tour[index];
    if (sight.textContent !== name) sight.textContent = name;
    const radius = Math.hypot(x - ax, z - az);
    const angle = Math.atan2(x - ax, z - az) + 0.032 * (second - 3);
    const s = Math.sin(angle), c = Math.cos(angle), portrait = camera.aspect < 1;
    const shift = radius * (portrait ? (index === 0 ? 0.22 : 0) : 0.31);
    const fov = portrait ? 75 : 55;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.set(ax + radius * s, y, az + radius * c);
    camera.lookAt(ax - shift * c, ay - (portrait ? radius * 0.23 : 0), az + shift * s);
    player.rig.visible = false;
    if (!transition) {
      const fade = Math.min(1, (10 - second) * 2, elapsed < 1 ? 1 : second * 2);
      curtain.style.opacity = String(1 - fade);
    }
  }

  function update(dt) {
    if (transition) {
      const previous = transition;
      transition += dt;
      if (previous < 0.16 && transition >= 0.16) {
        // Always present a fully covered frame, even at low frame rates.
        play();
        transition = 0.16;
      }
      curtain.style.opacity = String(Math.max(0, 1 - Math.abs(transition - 0.16) / 0.16));
      if (transition >= 0.32) transition = 0;
    }
    if (state.screen === 'title') fly(dt);
    if (state.screen === 'edit') editor.update(dt);
  }
  return { update, play };
}
