// place_search.js: find a place by name, code, nickname, meaning, word part or a near miss. Runs in the page, no service.
import { toPts, centroid } from './geom.js';
import { outsideZone } from './ground.js';
import { lookupPlace, buildingName, WORDS } from './sjsu_places.js';

const FILLER = new Set(['the', 'a', 'an', 'of', 'at', 'to', 'in', 'on', 'for', 'and', 'is', 'where', 'go', 'my']);
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const split = s => { const all = plain(s).split(' ').filter(Boolean), some = all.filter(w => !FILLER.has(w)); return some.length ? some : all; };
const where = (x, z) => outsideZone(x, z) === 'campus' ? 'Main campus'
  : `${(Math.hypot(x, z) / 1000).toFixed(1)} km ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2(x, -z) / (Math.PI / 4) + 8) % 8]} of the campus center`;

// Every named building and area once; parts of one place with the same title nearby count as one.
export function listPlaces({ buildings, areas }, stops = []) {
  const places = [], byTitle = new Map();
  const add = (name, info, x, z, id) => {
    const near = (byTitle.get(info.title) || []).some(p => Math.hypot(p.x - x, p.z - z) < 250);
    if (near) return;
    const names = [info.title, name, ...(WORDS[info.code] || '').split(',')].map(plain).filter(Boolean);
    const p = { ...info, sjsu: info.priority === 2, id, x, z, where: where(x, z), names, codes: info.priority === 2 ? info.code.split('/').map(plain) : [],
      words: new Set(names.flatMap(split)), about: new Set(info.priority === 2 ? split(info.note) : []) };
    places.push(p);
    byTitle.set(info.title, [...(byTitle.get(info.title) || []), p]);
  };
  for (const [list, nameOf] of [[buildings, buildingName], [areas, a => a.name]]) for (const o of list) {
    const name = nameOf(o);
    if (name) add(name, lookupPlace(name), ...centroid(toPts(o.rings[0])), list === buildings ? o.id : undefined);
  }
  for (const s of stops) if (/shuttle/i.test(s.label)) add(s.label, { code: s.code, title: s.label, note: '', priority: 2 }, s.x, s.z);
  return places;
}

// Edits between two words (a swap of neighbours counts as one), or more than max.
function edits(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    two = one; one = row;
  }
  return one[b.length];
}

// How well one typed word fits a place: whole word, start, middle, near miss (also of an unfinished word), then its note.
function fit(q, p) {
  let best = 0;
  const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
  for (const w of p.words) {
    if (w === q) return 10;
    if (w.startsWith(q)) best = Math.max(best, 8);
    else if (q.length >= 3 && w.includes(q)) best = Math.max(best, 5);
    else if (max && best < 5) {
      const d = Math.min(edits(q, w, max), w.length > q.length ? edits(q, w.slice(0, q.length), max) + 0.5 : 9);
      if (d <= max) best = Math.max(best, 5 - d);
    }
  }
  if (best < 5) for (const w of p.about) if (w === q || (q.length >= 4 && w.startsWith(q))) best = Math.max(best, 4.5);
  return best;
}

export function searchPlaces(places, text, limit = 7) {
  const phrase = plain(text), words = split(text), short = words.join(' ');
  if (!phrase) return [];
  const hits = [];
  for (const p of places) {
    const code = p.codes.includes(phrase) || p.codes.includes(short);
    let score = 0;
    for (const q of words) { const s = fit(q, p); if (!s && !code) { score = -1; break; } score += s / words.length; }
    if (score < 0) continue;
    if (code) score += 24;
    else if (p.names.includes(phrase) || p.names.includes(short)) score += 20;
    else if (p.names.some(n => ` ${n}`.includes(` ${phrase}`)) || p.codes.some(c => c.startsWith(phrase))) score += 4;
    hits.push({ p, score: score + (p.sjsu ? 4 : 0) });
  }
  return hits.sort((a, b) => b.score - a.score || (a.p.rank ?? 99) - (b.p.rank ?? 99)).slice(0, limit).map(h => h.p);
}

// The search field with its list of suggestions (the ARIA combobox pattern): the focus stays in the field, the first
// suggestion is chosen until the arrow keys move on, Enter or a click goes there.
export function createSearchBox({ input, list, status, places, onPick, onMark }) {
  let all = null, found = [], active = -1;
  const mark = i => {
    active = i;
    [...list.children].forEach((li, k) => li.setAttribute('aria-selected', k === i));
    if (i >= 0) { input.setAttribute('aria-activedescendant', list.children[i].id); list.children[i].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant');
    onMark(found[i] || null);
  };
  const row = (p, i) => {
    const li = document.createElement('li');
    li.id = `place-${i}`;
    li.setAttribute('role', 'option');
    for (const [cls, text] of [['stop-code', p.sjsu && p.code], ['name', p.title], ['where', p.where]]) if (text) li.append(Object.assign(document.createElement('span'), { className: cls, textContent: text }), ' ');
    li.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && active !== i) mark(i); });
    li.addEventListener('pointerdown', e => e.preventDefault()); // the focus stays in the field
    li.addEventListener('click', () => onPick(p));
    return li;
  };
  function show() {
    const text = input.value.trim();
    all ||= places();
    found = searchPlaces(all, text);
    list.replaceChildren(...found.map(row));
    list.hidden = !found.length;
    input.setAttribute('aria-expanded', String(!!found.length));
    status.textContent = text && !found.length ? 'No place matches. Try another word or a code such as ENG, or pick from the map.' : '';
    mark(found.length ? 0 : -1);
  }
  input.addEventListener('input', show);
  input.addEventListener('keydown', e => {
    if (e.isComposing || !found.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); mark((active + step + found.length) % found.length); }
    if (e.key === 'Enter') { e.preventDefault(); onPick(found[active]); }
  });
  return { clear() { const had = input.value !== ''; input.value = ''; if (had) show(); return had; } };
}
