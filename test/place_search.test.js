import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listPlaces, searchPlaces } from '../src/place_search.js';
import { SHUTTLE_STOPS } from '../src/minimap.js';

const data = JSON.parse(readFileSync(new URL('../data/sjsu.json', import.meta.url)));
const places = listPlaces(data, SHUTTLE_STOPS);

// What a visitor types, and the code (SJSU) or title (everything else) that must come first.
const WANTED = {
  // codes
  ENG: 'ENG', su: 'SU', mh: 'MH', yuh: 'YUH', isb: 'ISB', CV2: 'CV2', bbc: 'BBC', dmh: 'DMH', wsq: 'WSQ', npg: 'NPG', upd: 'UPD', mda: 'TH / MDA', cefcu: 'CEFCU', th: 'TH / MDA', cl: 'CL', it: 'IT', is: 'IS', art: 'ART',
  // names, parts of names and unfinished words
  'tower hall': 'TH / MDA', 'tower lawn': 'LAWN', 'clark hall': 'CL', clark: 'CL', macq: 'MH', 'engineering building': 'ENG', 'student un': 'SU', 'joe west': 'JWH', washburn: 'WSH', 'king library': 'KING', 'martin luther king': 'KING',
  'washington square': 'WSQ', 'city hall': 'SJCH', 'hammer theater': 'HT', 'campus village b': 'CVB', 'south campus garage': 'SCG', 'north garage': 'NPG', 'west garage': 'WPG', 'rose garden': 'GARDEN', 'the library': 'KING', 'hall tower': 'TH / MDA', 'where is duncan hall': 'DH',
  'san carlos paseo': 'PASEO', 'cesar chavez': '7TH ST', 'event center': 'PCUEC', 'science building': 'SCI', 'student services center': 'NPG', 'international house': 'IH', 'spartan village': 'SVP',
  // nicknames and meanings
  gym: 'SRAC', pool: 'SRAC', climbing: 'SRAC', food: 'DC', dining: 'DC', parking: 'NPG', garage: 'NPG', library: 'KING', mlk: 'KING', dorms: 'CV2', housing: 'CV2', 'computer science': 'MH', cs: 'MH', math: 'MH', business: 'BT', doctor: 'SWC', health: 'HB', police: 'UPD',
  football: 'CEFCU', stadium: 'CEFCU', baseball: 'BASEBALL', basketball: 'PCUEC', judo: 'YUH', journalism: 'DBH', chemistry: 'ISB', music: 'MUS', theater: 'HGH', chapel: 'SPM', shuttle: 'ISB', 'career center': 'ADM', soccer: 'SOCCER', squirrels: 'SU',
  // typing mistakes
  enginering: 'ENG', libary: 'KING', uchida: 'YUH', ucihda: 'YUH', macquarie: 'MH', 'studnet union': 'SU', liberry: 'KING', 'duncan hal': 'DH', busness: 'BT', parkng: 'NPG', recreaton: 'SRAC', stadum: 'CEFCU', boccaro: 'BBC',
  // downtown, with and without accents
  'san jose museum of art': 'San José Museum of Art', 'museum of art': 'San José Museum of Art', 'tech interactive': 'The Tech Interactive', walmart: 'Walmart Supercenter', adobe: 'Adobe World Headquarters', 'california theatre': 'California Theatre', 'la victoria': 'La Victoria Taqueria',
  hilton: 'Hilton San Jose', cathedral: 'Cathedral Basilica of Saint Joseph', 'pho cong ly': 'Phở Công Lý', 'bao han': 'Bảo Hân', '7-eleven': '7-Eleven', dennys: "Denny's", 'the globe': 'The Globe', 'convention center': 'San Jose McEnery Convention Center',
  'saint james park': 'Saint James Park', 'japanese garden': 'Japanese Friendship Garden', marriot: 'San Jose Marriott', 'leos tire': "Leo's Commercial Tire",
};

test('each query finds the wanted place first', () => {
  assert.ok(Object.keys(WANTED).length >= 60);
  const wrong = [];
  for (const [q, want] of Object.entries(WANTED)) {
    const got = searchPlaces(places, q);
    if ((got[0]?.sjsu ? got[0].code : got[0]?.title) !== want) wrong.push(`${q}: wanted ${want}, got ${got.slice(0, 3).map(p => p.sjsu ? p.code : p.title).join(' | ') || 'nothing'}`);
  }
  assert.deepEqual(wrong, []);
});

test('every named building is found by its own name', () => {
  const named = data.buildings.filter(b => b.name);
  assert.equal(named.length, 443);
  const lost = named.filter(b => {
    const x = b.rings[0][0], z = b.rings[0][1];
    return !searchPlaces(places, b.name).some(p => p.id === b.id || Math.hypot(p.x - x, p.z - z) < 300);
  });
  assert.deepEqual(lost.map(b => b.name), []);
});

test('nonsense, blanks and lone signs find nothing, and the list stays short', () => {
  for (const q of ['', '   ', '!!!', 'qwxzvk', 'hogwarts castle']) assert.deepEqual(searchPlaces(places, q), [], q);
  assert.equal(searchPlaces(places, 's').length, 7);
});

test('a zoo office is not the campus administration', () => {
  assert.equal(places.find(p => p.id === 'w186780493').sjsu, false);
});
