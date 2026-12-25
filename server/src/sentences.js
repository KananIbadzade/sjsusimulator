// sentences.js: may this text go into the chat? It uses the word packages of names.js, but a sentence needs other rules than a name:
// neighbors are normally not parts of one word, and many everyday words stand on the lists (normal_words.js).
// No filter is perfect. It knows English and Spanish well, other languages badly.
import { plain, letters, isWord, matcher, spellings } from './names.js';
import { NORMAL } from './normal_names.js';
import { NORMAL_WORDS } from './normal_words.js';

const normal = new Set(`${NORMAL} ${NORMAL_WORDS}`.trim().split(/\s+/));
// Short words that stand before and after others all the time: they are never taken for a part of a word that was cut in two.
const SHORT = new Set(`a i ad ah al am an as at aw be by de do eh el en es ex go ha he hi hm id if in is it ja la le lo me mi my no ny oh ok on or os
  ow ox pa pm re se si so su ta te tu tv uh um un up us va we ya ye yo yes you the and for are but not all any can was who how her his him its one
  our out she too two use way why now new day get got has had did let may off old see say que por con del los las una uno muy mas son sus`.split(/\s+/));
const SIGNS = { '@': 'a', $: 's', '!': 'i', '|': 'i', '€': 'e', '+': 't' };

const harmless = w => normal.has(w) || (/(.)\1\1/.test(w) && (normal.has(w.replace(/(.)\1\1+/g, '$1')) || normal.has(w.replace(/(.)\1\1+/g, '$1$1')))); // also goooood
const found = w => !harmless(w) && !/^\d+$/.test(w) && [...spellings(w)].some(s => !normal.has(s) && (isWord(s) || matcher.hasMatch(s) || matcher.hasMatch(letters(s))));
const whole = w => !harmless(w) && !/^\d+$/.test(w) && [...spellings(w)].some(s => !normal.has(s) && (isWord(s) || matcher.getAllMatches(s).some(m => m.startIndex === 0 && m.endIndex === s.length - 1)));

export function rude(text) {
  const tokens = [];
  for (const raw of text.split(/[\s,;:?"“”„()[\]{}<>/\\=~^]+/u)) {
    const bare = raw.replace(/^[^\p{L}\p{N}@$!]+|[^\p{L}\p{N}*$@]+$/gu, '').replace(/['’](s|ll|re|ve|d|m|t)$/i, '');
    if (!bare) continue;
    const word = bare.replace(/(?<=[\p{L}\p{N}])[@$!|€+]+(?=[\p{L}\p{N}])|^[@$!]+(?=\p{L})|(?<=\p{L})[@$!]*[@$]$/gu, s => [...s].map(c => SIGNS[c] || c).join('')).replace(/['’]/g, '');
    if (word.includes('*')) { // stars in place of letters
      if (/\p{L}/u.test(word)) for (const v of 'aeiou') if (whole(plain(word.replace(/\*+/g, v)))) return true;
      if (/^\p{L}\*{2,}\p{L}?$/u.test(word)) return true;
    }
    const parts = word.split(/[-_.*·•]+/).filter(Boolean);
    if (parts.length > 1 && parts.every(p => [...p].length <= 2)) tokens.push(plain(parts.join(''))); // w.o.r.d
    else for (const p of parts) { tokens.push(plain(p)); for (const w of p.split(/(?<=\p{Ll})(?=\p{Lu})/u)) if (w !== p && found(plain(w))) return true; }
  }
  if (tokens.some(found)) return true;
  let row = '';
  for (const w of [...tokens, '--']) { // w o r d
    if ([...w].length === 1) row += w;
    else { if (row.length > 2 && whole(row)) return true; row = ''; }
  }
  // wo rd: two neighbors, if one of them is short and no word of its own
  const part = w => !SHORT.has(w) && !/^\d+$/.test(w);
  return tokens.some((w, i) => i > 0 && part(w) && part(tokens[i - 1]) && Math.min(w.length, tokens[i - 1].length) < 4 && whole(tokens[i - 1] + w));
}

// A link, an e-mail address or a phone number, also written a bit differently.
const DOT = String.raw`(?:\s*[.。]\s?|\s*[([]\s*(?:dot|punto)\s*[)\]]\s*|\s+(?:dot|punto)\s+)`;
const ENDS = 'com|net|org|edu|gov|io|gg|tv|co|ru|xyz|app|dev|link|info|biz|uk|de|site|online|shop|club|mx|ly|ai|cc';
const CONTACT = [
  /https?:|www\s*\.|:\/\//i,
  new RegExp(String.raw`[\p{L}\p{N}-]{2,}${DOT}(?:${ENDS})(?![\p{L}\p{N}])`, 'iu'),
  /[\p{L}\p{N}-]+\.\p{L}{2,7}\/\S/u,
  /[\p{L}\p{N}._%+-]+\s*(?:@|[([]\s*(?:at|arroba)\s*[)\]])\s*[\p{L}\p{N}-]+(?:\.|\s+dot\s+|\s*[([]\s*dot)\s*\p{L}{2}/iu,
  /[\p{L}\p{N}._-]{2,}\s+(?:at|arroba)\s+(?:gmail|yahoo|hotmail|outlook|icloud|sjsu)\b/iu,
  /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/,
  /(?<!\d)\d{3}[.-]\d{4}(?!\d)/, /\+\s?\d(?:[\s.-]?\d){7,}/, /\d{9,}/, /(?<!\S)(?:\d[ .-]){6,}\d(?!\S)/,
];
export const contact = text => CONTACT.some(r => r.test(text));
