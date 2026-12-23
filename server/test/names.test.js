import { test } from 'node:test';
import assert from 'node:assert/strict';
import { englishDataset } from 'obscenity';
import { cuss as english } from 'cuss';
import { cuss as spanish } from 'cuss/es';
import { blocked, giveName, orStars } from '../src/names.js';
import { NORMAL } from '../src/normal_names.js';

// The samples come from the packages, so no such word stands here. A failure prints numbers only.
const rated = (list, sure) => Object.keys(list).filter(w => list[w] === sure && /^[a-z]{3,13}$/.test(w));
const inside = [];
new Map(englishDataset.build().blacklistedTerms.map(t => [englishDataset.getPayloadWithPhraseMetadata({ termId: t.id }).phraseMetadata.originalWord, t]))
  .forEach((_, w) => { if (/^[a-z]{3,13}$/.test(w)) inside.push(w); });
const normal = new Set(NORMAL.trim().split(/\s+/));
const samples = { english: rated(english, 2), 'english, maybe': rated(english, 1), spanish: rated(spanish, 2), obscenity: inside };

const l33t = (w, map) => w.replace(/[a-z]/g, c => map[c] || c);
const twin = { a: 'а', e: 'е', o: 'о', c: 'с', p: 'р', x: 'х' }; // Cyrillic
const tricks = {
  plain: w => w, capitals: w => w.toUpperCase(), 'l33t vowels': w => l33t(w, { a: 4, e: 3, i: 1, o: 0 }), 'l33t all': w => l33t(w, { a: 4, e: 3, i: 1, o: 0, s: 5, t: 7, b: 8 }),
  'look-alikes': w => l33t(w, twin), accents: w => w.replace(/[aeiou]/g, c => c + '\u0301'), spaces: w => [...w].join(' '), dots: w => [...w].join('.'),
  'mixed signs': w => [...w].join('_-'), repeats: w => [...w].map(c => c + c + c).join(''), 'two parts': w => w.slice(0, 2) + ' ' + w.slice(2),
  'number behind': w => w + '99', 'xX frame': w => 'xX' + w + 'Xx', BigWord: w => 'Big' + w[0].toUpperCase() + w.slice(1), 'in a phrase': w => 'the ' + w,
};

test('offensive names are found, also with tricks', t => {
  for (const [from, words] of Object.entries(samples)) {
    const wanted = words.filter(w => !normal.has(w));
    assert.ok(wanted.length > 50, from);
    for (const [name, trick] of Object.entries(tricks)) {
      const names = wanted.map(trick).filter(n => !/^\d+$/.test(n)); // a plain number is always allowed
      const found = names.filter(blocked).length, part = found / names.length;
      t.diagnostic(`${from}, ${name}: ${found} of ${names.length} (${(100 * part).toFixed(1)} %)`);
      assert.ok(part >= 0.95, `${from}, ${name}: only ${found} of ${names.length}`);
    }
  }
});

test('normal names pass', () => {
  const names = `Cassandra Dickson Nishit Assad Hassan Cass Bass Lassen Cassidy Massimo Hancock Babcock Cockburn Woodcock Hitchcock Peacock Dickens Dickinson
    Benedick Cummings Cumberland Titus Titian Tito Letitia Essex Sussex Middlesex Sexton Shitara Takeshita Yamashita Kinoshita Matsushita
    Dikshit Harshit Rakshit Lakshita Ashita Fukuda Fukui Fuka Phuc Phuong Dong Bich Bichngoc Supaporn Pornthip Siriporn Analise Analia Anali
    Banal Canale Janus Uranus Scunthorpe Penelope Nigel Niger Nigeria Nigar Pakistan Pakize Chinkara Montenegro Spicer Kikelomo Coonan Raccoon
    Rapunzel Grape Draper Rapp Rappe Fagan Fagin Nazia Nazim Nazir Ignazio Putin Putnam Putta Putri Shital Arsenal Arsen Arselia Pissarro
    Sergey Cuckoo Vergara Culotta Jotokki Japheth Japan Prickett Wankel Swanke Shih Shi Therapist Rapper Tilt Milford Assunta Kass Kassandra As
    Asa Cam Can Jizelle Pedro Pedi Wang Hung Li Ngo Ho Tran Clinton Clitheroe Mike Ike Kiki Hoe Gaylord Butts Buttigieg Weiner Beaver Cox Koch
    Kuntz Schmidt Shittu Bastian Molly Moles Retta McKenzie DeShawn Χρήστος`.split(/\s+/);
  assert.deepEqual(names.filter(blocked), []);
  assert.deepEqual([...normal].filter(blocked), []);
  for (const name of ['Van Dyke', 'Marc Untermeyer', 'Shi Ting', 'Lucas Smith', 'Chris Hitchens', 'Thomas Sato', 'Ana Lopez', 'Anas S', 'J. A. Smith', 'Mary Ann U.', 'Class of 455', 'Room 455', 'Spartan 8008', '1980', 'Buff Uckfield', 'Kim Dong Hyun', 'Cesar Se', 'Bus Hit', 'Pass It', 'Magic Umbrella', 'Анна Ли', 'Willie Dix', 'User 12']) assert.equal(blocked(name), false, name);
});

test('default names: the lowest free number, and nobody takes another one\'s', () => {
  const none = new Set(), some = new Set(['User 1', 'User 2', 'Ana', 'User 4']);
  assert.deepEqual(giveName('', '', none), { name: 'User 1', refused: false });
  assert.deepEqual(giveName('', '', some), { name: 'User 3', refused: false });
  assert.deepEqual(giveName('User 4', '', some), { name: 'User 3', refused: false }); // taken
  assert.deepEqual(giveName('User 7', '', some), { name: 'User 7', refused: false }); // back after a short break
  assert.deepEqual(giveName(' Ana  Maria ', 'User 3', some), { name: 'Ana Maria', refused: false });
});

test('a refused name is replaced by the default name; a late find becomes stars', () => {
  const bad = samples.english.find(w => !normal.has(w) && blocked(w));
  for (const wish of ['x', '<script>', 'a'.repeat(16), bad]) {
    assert.deepEqual(giveName(wish, 'User 6', new Set(['User 1'])), { name: 'User 6', refused: true });
    assert.deepEqual(giveName(wish, 'Ana', new Set(['User 1'])), { name: 'User 2', refused: true });
  }
  assert.equal(orStars(bad) === '*****', true);
  assert.equal(orStars('Ana'), 'Ana');
  assert.equal(orStars(''), '');
});
