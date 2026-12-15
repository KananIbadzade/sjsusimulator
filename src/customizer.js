const key = 'sjsu.avatar';
const colors = {
  skin: ['#e7c6a5', '#f6d5c2', '#d99f70', '#ae704c', '#804930', '#542e22'],
  hair: ['#2a2420', '#5d3924', '#a55332', '#ddba73', '#88847f', '#453260'],
  top: ['#0055a2', '#e5a823', '#307860', '#b64450', '#f2efdf', '#323948'],
  backpack: ['#e5a823', '#0055a2', '#90443e', '#3c745e', '#783e86', '#263545'],
};

export function createCustomizer(camera, player) {
  const outfit = {};
  let saved, angle = 0, target = 0;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Storage may be disabled. */ }

  for (const [part, swatches] of Object.entries(colors)) {
    const row = document.createElement('fieldset'), label = document.createElement('legend');
    label.textContent = part[0].toUpperCase() + part.slice(1);
    row.append(label);
    outfit[part] = swatches.includes(saved?.[part]) ? saved[part] : swatches[0];
    for (const hex of swatches) {
      const button = document.createElement('button');
      button.style.setProperty('--color', hex);
      button.setAttribute('aria-label', `${part} ${hex}`);
      button.setAttribute('aria-pressed', String(hex === outfit[part]));
      button.onclick = () => {
        row.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        outfit[part] = hex;
        player.setOutfit(outfit);
        try { localStorage.setItem(key, JSON.stringify(outfit)); } catch { /* Keep this session's colors. */ }
      };
      row.append(button);
    }
    document.getElementById('colors').append(row);
  }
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
      const distance = portrait ? 3.65 : 2.85;
      angle += (target - angle) * Math.min(1, dt * 12);
      player.rig.rotation.y = angle;
      camera.position.set(x, y + 1.04, z - distance);
      camera.lookAt(x, y + 0.94, z);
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
