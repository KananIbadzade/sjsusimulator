import { AVATAR_PRESETS } from './avatar.js';

const key = 'sjsu.avatar';
const choices = {
  body:      [['male', 'Male'], ['female', 'Female']],
  hairStyle: [['short', 'Short'], ['fade', 'Fade'], ['ponytail', 'Ponytail'], ['long', 'Long']],
};
const colors = {
  skin:     ['#e7c6a5', '#f6d5c2', '#d99f70', '#ae704c', '#804930', '#542e22'],
  hair:     ['#2a2420', '#5d3924', '#a55332', '#ddba73', '#88847f', '#453260'],
  top:      ['#0055a2', '#e5a823', '#307860', '#b64450', '#f2efdf', '#323948'],
  pants:    ['#2d3748', '#28384c', '#4a5568', '#5c4b3c', '#1f2937', '#7b8794'],
  backpack: ['#e5a823', '#0055a2', '#90443e', '#3c745e', '#783e86', '#263545'],
};

export function createCustomizer(camera, player) {
  const outfit = { ...AVATAR_PRESETS.male };
  let saved, angle = 0, target = 0;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Storage may be disabled. */ }
  if (saved) {
    if (choices.body.some(([v]) => v === saved.body)) outfit.body = saved.body;
    if (choices.hairStyle.some(([v]) => v === saved.hairStyle)) outfit.hairStyle = saved.hairStyle;
    for (const [part, swatches] of Object.entries(colors)) {
      if (swatches.includes(saved[part])) outfit[part] = saved[part];
    }
  }

  const host = document.getElementById('colors');
  const buttons = {};
  const save = () => {
    player.setOutfit(outfit);
    try { localStorage.setItem(key, JSON.stringify(outfit)); } catch { /* Keep this session's choices. */ }
  };
  const syncPressed = () => {
    for (const [part, list] of Object.entries(buttons)) {
      for (const [val, btn] of list) btn.setAttribute('aria-pressed', String(outfit[part] === val));
    }
  };

  for (const [part, opts] of Object.entries(choices)) {
    const row = document.createElement('fieldset'), label = document.createElement('legend');
    row.className = 'choice-row';
    label.textContent = part === 'body' ? 'Character' : 'Hairstyle';
    row.append(label);
    buttons[part] = [];
    for (const [val, text] of opts) {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = text;
      btn.onclick = () => {
        if (part === 'body') Object.assign(outfit, AVATAR_PRESETS[val]);
        else outfit[part] = val;
        syncPressed();
        save();
      };
      buttons[part].push([val, btn]);
      row.append(btn);
    }
    host.append(row);
  }

  for (const [part, swatches] of Object.entries(colors)) {
    const row = document.createElement('fieldset'), label = document.createElement('legend');
    label.textContent = part[0].toUpperCase() + part.slice(1);
    row.append(label);
    buttons[part] = [];
    for (const hex of swatches) {
      const button = document.createElement('button');
      button.style.setProperty('--color', hex);
      button.setAttribute('aria-label', `${part} ${hex}`);
      button.onclick = () => {
        outfit[part] = hex;
        syncPressed();
        save();
      };
      buttons[part].push([hex, button]);
      row.append(button);
    }
    host.append(row);
  }

  syncPressed();
  player.setOutfit(outfit);
  document.getElementById('rotate').onclick = () => { target = target ? 0 : Math.PI; };

  return {
    open() {
      angle = target = 0;
      player.update(0);
      document.getElementById('rotate').focus();
    },
    update(dt) {
      const { x, y, z } = player.pos;
      const portrait = camera.aspect < 1;
      const distance = portrait ? 3.5 : 2.75;
      angle += (target - angle) * Math.min(1, dt * 12);
      player.rig.rotation.y = angle;
      camera.position.set(x, y + 1.02, z - distance);
      camera.lookAt(x, y + 0.92, z);
      // Offset projection, not the orbit target: the preview stays face-on.
      const w = innerWidth, h = innerHeight;
      camera.setViewOffset(w, h, portrait ? 0 : -0.19 * w, portrait ? h * 0.28 : 0, w, h);
    },
    close() {
      camera.clearViewOffset();
      player.rig.rotation.y = player.state.yaw;
    },
  };
}
