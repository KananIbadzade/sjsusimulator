// live_format.js: the messages between the page and the live server, and the simple name rules. Both sides import this file.
//
// Every message is a small JSON array. The first item says what it is.
//   page to server    ["h", VERSION, name, look, state]   hello, once, first; state null: not on the campus yet, only choosing a name
//                     ["s", clock, ...state]               I moved; clock: ms on the page's own clock, for even steps
//                     ["i", name, look]                    my name or outfit changed
//                     ["x", text]                          I say this to everybody
//                     ["m", move]                          I wave, clap ... : a number from 0 to MOVES - 1
//                     ["a", id]                            I ask this person near me for a private talk
//                     ["r", id, yes]                       my answer to somebody who asked: 1 or 0
//                     ["y", text]                          I say this in the private talk
//                     ["e"]                                I end the private talk
//                     "p"                                  still here
//   server to page    ["w", id, name, refused, chat]       welcome, and again after "i"; refused: 1 if the wish was not allowed and name is a default one; chat: 0 if it is off, 2 if there are private talks too
//                     ["t", time, news, moves, gone]       people near you; news: [id, name, look, age, ...state],
//                                                          moves: [id, age, ...state], gone: ids, or 0 = forget all others first
//                     ["c", online, dots]                  everybody, slowly; dots: id, x, z, id, x, z ... in metres
//                     ["x", id, name, text]                somebody says this; also your own words come back
//                     ["n", why, seconds]                  what you said goes to nobody: WHY, and how long to wait
//                     ["m", id, move]                      somebody near you waves, claps ...
//                     ["a", id, name]                      somebody asks you for a private talk
//                     ["r", id, reason]                    no talk with this person: NO
//                     ["b", id, name]                      a private talk with this person begins
//                     ["y", id, name, text]                words in it, also your own
//                     ["e", id]                            it is over
//                     "q"                                  answer to "p"
// state: x, y, z in cm, yaw in degrees, mode, flags (1 boost, 2 on the ground, 4 in cap and gown), and only while sitting: height of the seat in cm. While swimming y is the water
// look:  body, hairStyle, then five colors as numbers.   age: how old the state is, in ms.
export const VERSION = 2;
export const SEND_MS = 200;       // at most 5 states a second, and the server's beat
export const PING_MS = 30000;
export const PING = 'p', PONG = 'q';
export const MAX_MESSAGE = 512;
export const MOVES = 6;
export const MAX_TEXT = 200;     // characters in one chat message
export const WHY = { early: 1, same: 2, contact: 3, words: 4, paused: 5, busy: 6, off: 7 };
export const ASK_MS = 20000;      // no answer for so long means no
export const ASK_NEAR = 20;       // metres: only somebody near can be asked
export const NO = { declined: 0, busy: 1, away: 2, later: 3 }; // later: this person said no a short time ago, or you asked too often
export const CLOSE = { full: 4001, version: 4002, tooFast: 4003, bad: 4004, silent: 4005, tooMany: 4006 };

const MODES = ['foot', 'bike', 'scooter', 'fly', 'sit', 'swim', 'lie'];
const BODIES = ['male', 'female'], HAIR = ['short', 'fade', 'ponytail', 'long'], COLORS = ['skin', 'hair', 'top', 'pants', 'backpack'];
const LIMITS = [[-130000, 220000], [-6000, 40000], [-100000, 245000], [0, 359], [0, MODES.length - 1], [0, 7], [0, 150]]; // the baked terrain and a margin

const within = (v, [a, b]) => Number.isInteger(v) && v >= a && v <= b;

export function goodState(s) {
  return Array.isArray(s) && s.length === (s[4] === MODES.indexOf('sit') ? 7 : 6) && s.every((v, i) => within(v, LIMITS[i]));
}
export function goodLook(o) {
  return Array.isArray(o) && o.length === 7 && o.every((v, i) => within(v, [0, i === 0 ? 1 : i === 1 ? 3 : 0xffffff]));
}

// null if the person is outside the world or a number is not finite
export function packState({ x, y, z, yaw, mode, boost, ground, seat = 0.46, gown }) {
  const cm = v => Math.round(v * 100) + 0; // + 0: no minus zero
  const s = [cm(x), cm(y), cm(z), ((Math.round(yaw * 180 / Math.PI) % 360) + 360) % 360, MODES.indexOf(mode), (boost ? 1 : 0) + (ground ? 2 : 0) + (gown ? 4 : 0)];
  if (mode === 'sit') s.push(cm(seat));
  return goodState(s) ? s : null;
}
export function unpackState([x, y, z, yaw, mode, flags, seat = 46]) {
  return { x: x / 100, y: y / 100, z: z / 100, yaw: yaw * Math.PI / 180, mode: MODES[mode], boost: !!(flags & 1), ground: !!(flags & 2), gown: !!(flags & 4), seat: seat / 100 };
}

export function packLook(outfit) {
  return [Math.max(0, BODIES.indexOf(outfit.body)), Math.max(0, HAIR.indexOf(outfit.hairStyle)),
    ...COLORS.map(k => parseInt(String(outfit[k]).slice(1), 16) || 0)];
}
export function unpackLook([body, hair, ...colors]) {
  return { body: BODIES[body], hairStyle: HAIR[hair], ...Object.fromEntries(COLORS.map((k, i) => [k, '#' + colors[i].toString(16).padStart(6, '0')])) };
}

// What the server accepts. null means: not from our page.
export function readMessage(text) {
  if (typeof text !== 'string' || text.length > MAX_MESSAGE) return null;
  let m;
  try { m = JSON.parse(text); } catch { return null; }
  if (!Array.isArray(m)) return null;
  const [kind, ...rest] = m;
  if (kind === 's') return within(rest[0], [0, 1e12]) && goodState(rest.slice(1)) ? { kind, clock: rest[0], state: rest.slice(1) } : null;
  if (kind === 'i') return rest.length === 2 && typeof rest[0] === 'string' && goodLook(rest[1]) ? { kind, name: rest[0], look: rest[1] } : null;
  if (kind === 'x') return rest.length === 1 && typeof rest[0] === 'string' ? { kind, text: rest[0] } : null;
  if (kind === 'm') return rest.length === 1 && within(rest[0], [0, MOVES - 1]) ? { kind, move: rest[0] } : null;
  const isId = v => within(v, [1, Number.MAX_SAFE_INTEGER]);
  if (kind === 'y') return rest.length === 1 && typeof rest[0] === 'string' ? { kind, text: rest[0] } : null;
  if (kind === 'a') return rest.length === 1 && isId(rest[0]) ? { kind, id: rest[0] } : null;
  if (kind === 'r') return rest.length === 2 && isId(rest[0]) && within(rest[1], [0, 1]) ? { kind, id: rest[0], yes: rest[1] === 1 } : null;
  if (kind === 'e') return rest.length ? null : { kind };
  if (kind !== 'h') return null;
  const [version, name, look, state] = rest;
  if (version !== VERSION) return { kind, version }; // another version may look different: do not judge the rest
  return rest.length === 4 && typeof name === 'string' && goodLook(look) && (state === null || goodState(state)) ? { kind, version, name, look, state } : null;
}

// 2 to 15 characters: letters of any language, digits, space, - _ and . Returns the tidy name, and in plain words what is wrong with it.
// The server also refuses offensive names. The page then shows this; it does not say which part was wrong.
export const REFUSED = 'This name is not allowed. Please choose another one.';
const HIDDEN = /[\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}]/gu; // invisible and direction characters
const ALLOWED = /^(?:[\p{L}\p{Nd}]\p{M}{0,2}|[ ._-])+$/u;            // at most two accents or vowel signs on one letter
export function cleanName(raw) {
  const name = String(raw).slice(0, 200).replace(/\s+/gu, ' ').replace(HIDDEN, '').normalize('NFKC').replace(/ +/g, ' ').trim();
  const n = [...name].length;
  let problem = '';
  if (n < 2 || n > 15) problem = 'Use 2 to 15 characters.';
  else if (!ALLOWED.test(name) || !/[\p{L}\p{Nd}]/u.test(name)) problem = 'Use letters, digits, spaces and - _ . only.';
  return { name, problem };
}

// One line of chat: no invisible or direction signs, no line breaks, no towers of accents, at most MAX_TEXT characters. '' if nothing is left.
export function cleanText(raw) {
  const text = String(raw).slice(0, 2000).toWellFormed().replace(/\s+/gu, ' ').replace(HIDDEN, '').normalize('NFKC').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/ +/g, ' ').trim();
  return [...text].slice(0, MAX_TEXT).join('').trim();
}
