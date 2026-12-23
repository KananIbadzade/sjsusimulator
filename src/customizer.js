import { AVATAR_PRESETS } from './avatar.js';
import { cleanName, REFUSED } from './live_format.js';

const key = 'sjsu.avatar', nameKey = 'sjsu.name';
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

export function createCustomizer(camera, player, live) {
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
    live.identify({ outfit });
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

  // ---- the name. The server has the last word; until it answers, the field shows what was saved here.
  const field = document.getElementById('name'), note = document.getElementById('name-note'), HELP = note.textContent;
  let mine = '', saving = null; // mine: the chosen name, '' for the server's "User 3". saving: what to do after the answer
  try { mine = cleanName(localStorage.getItem(nameKey) || '').problem ? '' : localStorage.getItem(nameKey); } catch { /* Storage may be disabled. */ }
  live.identify({ name: mine, outfit });
  let shown = field.value = mine;
  const say = (text, bad = false) => { note.textContent = text; note.classList.toggle('bad', bad); field.setAttribute('aria-invalid', String(bad)); };
  function showName(name) { shown = field.value = name; }
  function keepName(name) {
    mine = name;
    try { if (name) localStorage.setItem(nameKey, name); else localStorage.removeItem(nameKey); } catch { /* Keep it for this visit. */ }
  }
  // Returns false if the name cannot be sent. then() runs when the server has accepted it, or when there is no server.
  function saveName(then = () => {}) {
    const { name, problem } = field.value.trim() ? cleanName(field.value) : { name: '', problem: '' }; // empty: a default name, please
    if (problem) { say(problem, true); field.focus(); return false; }
    saving = { name, then };
    say('Saving …');
    live.identify({ name });
    if (live.state === 'solo') answered('solo');
    return true;
  }
  function answered(what) {
    if (what === 'name') {
      const asked = saving;
      if (live.refused) {
        keepName('');
        showName(live.name);
        say(REFUSED, true);
        field.focus();
        field.select();
      } else if (asked || field.value === shown) { // not while somebody types
        if (asked) { keepName(asked.name && live.name); say('Saved.'); }
        showName(live.name);
      }
      saving = null;
      if (!live.refused) asked?.then();
    } else if (saving && live.state === 'solo') {
      const { name, then } = saving;
      saving = null;
      keepName(name);
      showName(name);
      say('Saved on this device. No connection now.');
      then();
    }
  }
  live.listen(answered);
  document.getElementById('save-name').onclick = () => saveName();
  field.addEventListener('keydown', e => { // no key typed here may reach the game
    e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing) saveName();
    if (e.key === 'Escape') { showName(shown); field.blur(); }
  });
  document.getElementById('rotate').onclick = () => { target = target ? 0 : Math.PI; };

  return {
    open() {
      angle = target = 0;
      player.update(0);
      say(HELP);
      live.start(); // for the name; nobody sees the visitor yet
      document.getElementById('rotate').focus({ preventScroll: true }); // the name at the top stays in view
      document.getElementById('editor').scrollTop = 0;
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
    // Runs then() at once, or after a name that was typed but not saved.
    finish(then) { if (field.value === shown) then(); else saveName(then); },
    close() {
      camera.clearViewOffset();
      player.rig.rotation.y = player.state.yaw;
    },
  };
}
