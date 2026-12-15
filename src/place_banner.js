// place_banner.js: resolves nearby named buildings & campus areas (<= 4 Hz) and drives the top notification bar.
import { toPts, inside, area, closest } from './geom.js';
import { lookupPlace } from './sjsu_places.js';

const NEAR_DIST_SQ = 15 * 15; // trigger building info when walking/riding within 15 m of a facade

export function createPlaceBanner({ data, buildings, el }) {
  const codeEl = el.querySelector('.code');
  const titleEl = el.querySelector('.title');
  const noteEl = el.querySelector('.note');

  const namedAreas = data.areas
    .filter(a => a.name)
    .map(a => ({ name: a.name, rings: a.rings.map(toPts) }))
    .map(a => ({ ...a, size: Math.abs(area(a.rings[0])) }))
    .sort((a, b) => a.size - b.size);

  let lastAt = -1000;
  let activeKey = '';

  function nearestBuilding(x, z) {
    const seen = new Set();
    let best = null;
    for (const [ox, oz] of [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]]) {
      for (const b of buildings.grid.at(x + ox, z + oz)) {
        if (!b.name || seen.has(b)) continue;
        seen.add(b);
        const [x0, z0, x1, z1] = b.box;
        if (x < x0 - 15 || x > x1 + 15 || z < z0 - 15 || z > z1 + 15) continue;
        let d2 = inside(b.rings, x, z) ? 0 : Infinity;
        if (d2 > 0) {
          const outer = b.rings[0];
          for (let i = 0; i < outer.length; i++) {
            const c = closest(x, z, ...outer[i], ...outer[(i + 1) % outer.length]);
            if (c[2] < d2) d2 = c[2];
          }
        }
        if (d2 > NEAR_DIST_SQ) continue;
        const info = lookupPlace(b.name);
        const score = d2 - (info.priority === 2 ? 40 : 0); // prefer SJSU campus landmarks over adjacent shops
        if (!best || score < best.score) best = { key: `b:${b.id}`, info, score };
      }
    }
    return best;
  }

  function render(info) {
    if (!info) {
      el.classList.remove('show');
      return;
    }
    codeEl.textContent = info.code;
    titleEl.textContent = info.title;
    noteEl.textContent = info.note;
    el.classList.add('show');
  }

  function update(pos, now, force = false) {
    if (!force && now - lastAt < 250) return;
    lastAt = now;
    const hit = nearestBuilding(pos.x, pos.z);
    let key = '';
    let info = null;
    if (hit) {
      key = hit.key;
      info = hit.info;
    } else {
      const a = namedAreas.find(ar => inside(ar.rings, pos.x, pos.z));
      if (a) {
        key = `a:${a.name}`;
        info = lookupPlace(a.name);
      }
    }
    if (key === activeKey) return;
    activeKey = key;
    render(info);
  }

  return { update, current: () => activeKey };
}
