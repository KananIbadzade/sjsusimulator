// names.js: decides which name a visitor gets. The simple rules (length, characters) are in src/live_format.js.
// The offensive words come from two maintained packages, so that none of them stands in this repository:
//   cuss       many words with a rating, also racist ones, English and Spanish. Compared with whole words.
//   obscenity  fewer words, but it also finds them inside longer ones.
// Real names that only look like such a word are in normal_names.js.
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';
import { cuss as english } from 'cuss';
import { cuss as spanish } from 'cuss/es';
import { cleanName } from '../../src/live_format.js';
import { NORMAL } from './normal_names.js';

// Letters of other alphabets that look like a to z.
const TWINS = new Map();
for (const [latin, twins] of Object.entries({
  a: 'аαɑᴀꓮ', b: 'вьβʙꓐ', c: 'сϲᴄꓚ', d: 'ԁđᴅꓓ', e: 'еєεɛᴇꓰ', f: 'ƒꜰꓝ', g: 'ɡɢꓖ', h: 'һнħʜꓧ', i: 'іιıɩɪꓲ', j: 'јᴊꓙ', k: 'кκᴋꓗ',
  l: 'ӏłʟꓡ', m: 'мᴍꓟ', n: 'пηɴꓠ', o: 'оοøσᴏꓳ', p: 'рρᴘꓑ', q: 'ԛ', r: 'гʀꓣ', s: 'ѕꜱꓢß', t: 'тτŧᴛꓔ', u: 'υцᴜʊꓴ', v: 'ѵνᴠꓦ', w: 'ԝωᴡꓪ',
  x: 'хχꓫ', y: 'уγʏꓬ', z: 'ᴢꓜ',
})) for (const t of twins) TWINS.set(t, latin);
export const plain = s => [...s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')].map(c => TWINS.get(c) || c).join('');

const DIGITS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 6: 'g', 7: 't', 8: 'b', 9: 'g' };
const unleet = (s, one) => s.replace(/\d/g, d => (d === '1' ? one : DIGITS[d] || d));

// Repeated letters: a word is kept as its letters without repeats, and how often each one stands there. A name may repeat a letter
// more often than the word, never less, so that a short name is not taken for a word with a double letter.
export const letters = s => s.replace(/(.)\1+/g, '$1');
const runs = s => s.match(/(.)\1*/g).map(r => r.length);
const words = new Map();
for (const [list, least] of [[english, 1], [spanish, 2]]) for (const [phrase, sure] of Object.entries(list)) {
  const w = plain(phrase).replace(/[^a-z]/g, '');
  if (sure < least || w.length < 3) continue; // English also with rating 1, "maybe": some of the worst are there
  words.set(letters(w), [...(words.get(letters(w)) || []), runs(w)]);
}
export const isWord = s => {
  const found = words.get(letters(s));
  return !!found && found.some(word => { const r = runs(s); return word.every((n, i) => r[i] >= n); });
};
export const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
const normal = new Set(NORMAL.trim().split(/\s+/));

// The spellings that a word can stand for: digits as letters, and without a frame as in xXnameXx99.
export function spellings(w) {
  const bare = w.replace(/^\d+|\d+$/g, ''), late = bare.replace(/^x+/, '');
  return new Set([w, bare, late, late.replace(/x+$/, '')].flatMap(s => [unleet(s, 'i'), unleet(s, 'l')]).filter(Boolean));
}

export function blocked(name) {
  const parts = name.split(/[ ._-]+/).filter(Boolean);
  if (normal.has(plain(parts.join('')))) return false;
  const single = new Set(parts);
  for (const p of parts) for (const w of p.split(/(?<=\p{Ll})(?=\p{Lu})/u)) single.add(w); // BigWord: also Big and Word
  let row = '';
  for (const p of [...parts, '--']) { // w o r d: single letters in a row
    if ([...p].length === 1) row += p;
    else { if (row) single.add(row); row = ''; }
  }
  for (const w of [...single].map(plain)) {
    if (/^\d+$/.test(w) || normal.has(w)) continue; // a number is a number
    for (const s of spellings(w)) if (isWord(s) || matcher.hasMatch(s) || matcher.hasMatch(letters(s))) return true;
  }
  // wo rd: neighbors together. Only as a whole, and not if each part looks like a name of its own (Mei Ling): normal names in a row
  // could be taken for a word.
  for (let i = 0; i < parts.length; i++) for (let j = i + 2; j <= parts.length; j++) {
    const some = parts.slice(i, j), joined = plain(some.join(''));
    if (some.every(p => /^\p{Lu}\p{Ll}{2,}$/u.test(p))) continue;
    if (/^\d+$/.test(joined) || normal.has(joined)) continue;
    for (const s of spellings(joined)) if (isWord(s) || matcher.getAllMatches(s).some(m => m.startIndex === 0 && m.endIndex === s.length - 1)) return true;
  }
  return false;
}

// "User 1", "User 2" ...: the lowest number that nobody has now. Nobody can take another visitor's default name.
const DEFAULT = /^User [1-9]\d*$/i;
function defaultName(taken) {
  for (let n = 1; ; n++) if (!taken.has(`User ${n}`)) return `User ${n}`;
}

// raw: what the visitor typed; '' for no wish. now: the name so far. taken: the names of the others.
export function giveName(raw, now, taken) {
  const { name, problem } = cleanName(raw);
  const wantsDefault = !raw || DEFAULT.test(name);
  if (!wantsDefault && !problem && !blocked(name)) return { name, refused: false };
  const free = [now, wantsDefault ? name : ''].find(n => DEFAULT.test(n) && !taken.has(n));
  return { name: free || defaultName(taken), refused: !wantsDefault };
}

// For a name that is already in use and turns out to be offensive, for example after an update of the packages.
export const orStars = name => (name && blocked(name) ? '*****' : name);
