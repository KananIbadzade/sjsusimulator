import { test } from 'node:test';
import assert from 'node:assert/strict';
import { englishDataset } from 'obscenity';
import { cuss as english } from 'cuss';
import { cuss as spanish } from 'cuss/es';
import { rude, contact } from '../src/sentences.js';
import { NORMAL } from '../src/normal_names.js';
import { NORMAL_WORDS } from '../src/normal_words.js';
import { cleanText, MAX_TEXT, WHY } from '../../src/live_format.js';
import { judge, newTalk, newRoomTalk } from '../src/talk.js';

// As in names.test.js: the samples come from the packages, so no such word stands here. A failure prints numbers only.
const normal = new Set(`${NORMAL} ${NORMAL_WORDS}`.trim().split(/\s+/)), rated = (list, sure) => Object.keys(list).filter(w => list[w] === sure && /^[a-z]{4,13}$/.test(w) && !normal.has(w));
const inside = [];
new Map(englishDataset.build().blacklistedTerms.map(t => [englishDataset.getPayloadWithPhraseMetadata({ termId: t.id }).phraseMetadata.originalWord, t])).forEach((_, w) => { if (/^[a-z]{4,13}$/.test(w) && !normal.has(w)) inside.push(w); });
const samples = { english: rated(english, 2), 'english, maybe': rated(english, 1), spanish: rated(spanish, 2), obscenity: inside };
const l33t = (w, map) => w.replace(/[a-z]/g, c => map[c] || c);
const tricks = {
  'in a sentence': w => `you are a ${w} my friend`, 'with a mark': w => `${w}!!! ok?`, capitals: w => `HEY ${w.toUpperCase()} HEY`, quotes: w => `he said "${w}", really`,
  l33t: w => `so ${l33t(w, { a: 4, e: 3, i: 1, o: 0, s: 5 })} again`, signs: w => `what ${l33t(w, { a: '@', s: '$', i: '!' })} is this`, 'look-alikes': w => `my ${l33t(w, { a: 'а', e: 'е', o: 'о', c: 'с', p: 'р' })} here`,
  spaces: w => `oh ${[...w].join(' ')}`, dots: w => `oh ${[...w].join('.')} yes`, repeats: w => `oh ${[...w].map(c => c + c + c).join('')} yes`,
};
test('offensive words are found in sentences, also with tricks', t => {
  for (const [from, words] of Object.entries(samples)) for (const [name, trick] of Object.entries(tricks)) {
    assert.ok(words.length > 50, from);
    const found = words.filter(w => rude(trick(w))).length;
    t.diagnostic(`${from}, ${name}: ${found} of ${words.length}`);
    assert.ok(found / words.length >= (name === 'signs' ? 0.9 : 0.95), `${from}, ${name}: only ${found} of ${words.length}`);
  }
  const cut = samples.obscenity.filter(w => rude(`you ${w.slice(0, 2)} ${w.slice(2)} there`)).length;
  t.diagnostic(`cut in two: ${cut} of ${samples.obscenity.length}`);
  assert.ok(cut / samples.obscenity.length > 0.6);
});

const FINE = `Hi! Where are you now?
Hello everybody, is this the real campus?
I'm at Tower Hall, come over here.
Let's play soccer on the lawn!
Pass me the ball, please pass it.
You play volleyball? We need one more player.
I'll meet you at the library in 5 minutes.
She'll be here at 4pm, he'll come later.
My class starts at 10:30 in Clark Hall 224.
The assignment for CS 46B is due on 12/24/2026.
Do you know a good cocktail bar? Haha just kidding, I drink cola.
I passed the assessment, my analysis was fine.
How do I ride the bike? Press E.
ok ok ok, a b c, one two three
Ho ho ho, merry Christmas!
What a stupid question, sorry. Where is the pool?
The dog is so cute!! Can I pet him?
Great shot! You hit the ball so hard.
The professor of analytics grades hard, but the class is good.
We won 11 : 7, good game, gg!
Black and white shirts look nice.
God, this is beautiful. Jeez, how long did it take?
Is the screw loose? Use a screwdriver.
I'm from Nigeria, my friend is from Pakistan and Niger.
Mr. Dickinson and Ms. Cummings teach in Sussex.
Turn left at 7th Street, then go straight for 300 m.
I got 100 points and 2000 steps today, 45 s left.
Who wants to dance at the fountain?
lol that was funny, hahahaha
Sooooo gooooood!!!
Nice hat :) where did you get it?
wait, what? no way...
It is 3.14 or so. Version 2.0 is out.
Did you see the squirrel? It took my raisin.
I study chemistry: titanium, arsenic, and cumulative exams.
Go Spartans!
Take a bus, not a taxi. See you at six.
the red one, the big one, as if
is it as hot as in July?
Hola, ¿cómo estás? Muy bien, gracias.
¿Dónde está la biblioteca? Está cerca de la torre.
Vamos a jugar a la pelota en el parque.
Tengo 20 años y estudio computación.
Me gusta la leche y el café, trae una cuchara.
Nos vemos en la fuente a las cinco, ¿vale?
Привет, как дела?
你好,你在哪里?
Merhaba, nasılsın?
👋 hey 😂😂`.split('\n');
test('normal sentences pass', () => {
  assert.deepEqual(FINE.filter(rude), []);
  assert.deepEqual(FINE.filter(contact), []);
});
test('no links, e-mail addresses or phone numbers', () => {
  const bad = ['look at https://example.org/x', 'www.example.org', 'go to example.com now', 'example . com', 'example dot com', 'example (dot) com', 'my.site.io', 'bit.ly/abc', 'HTTP://X', 'example.org.', 'x.example/abc',
    'write to ana@example.org', 'ana @ example . org', 'ana at gmail', 'ana (at) example (dot) org', 'call 408-555-0100', '(408) 555 0100', '4085550100', '+1 408 555 0100', '+49 30 1234567', '555-0100', '4 0 8 5 5 5 0 1 0 0', '408.555.0100'];
  assert.deepEqual(bad.filter(s => !contact(cleanText(s))), []);
});
test('a line of chat is tidy: no hidden signs, line breaks or towers of accents, at most 200 characters', () => {
  assert.equal(cleanText('  a\n\nb\t c\u200b\u202e '), 'a b c');
  assert.equal(cleanText('e' + '\u0301'.repeat(40)).length <= 3, true);
  assert.equal(cleanText('\u200b \u2060'), '');
  assert.equal([...cleanText('😀'.repeat(500))].length, MAX_TEXT);
  assert.ok(JSON.stringify(['x', cleanText('"'.repeat(500))]).length < 512 && JSON.stringify(['x', cleanText('\ud800'.repeat(500))]).length < 512);
  assert.equal(cleanText('<b>hi</b>'), '<b>hi</b>'); // the page shows it as text
});

test('three seconds between two messages; trying too early costs more; after a calm time it is three again', () => {
  const T = newTalk(0), all = newRoomTalk(), say = (now, text = `m${now}`) => judge(T, text, '', now, all);
  assert.deepEqual(say(1000), [WHY.early, 5]); // also the first one, right after coming: then 6 seconds from the start
  assert.equal(say(6000), null);
  assert.equal(say(12100), null);
  assert.deepEqual(say(13000), [WHY.early, 9]); assert.deepEqual(say(13100), [WHY.early, 11]); assert.deepEqual(say(13200), [WHY.early, 14]); assert.deepEqual(say(13300), [WHY.early, 14]); // 15 at most
  assert.equal(say(27200), null);
  assert.equal(say(60000), null); assert.equal(say(63000), null); // calm for 30 seconds
});
test('no repeat, and three refused messages in five minutes mean five minutes without chat', () => {
  const all = newRoomTalk(), bad = `you ${samples.obscenity[0]}`, T = newTalk(0);
  assert.deepEqual(judge(T, 'Hello', 'hello', 10000, all), [WHY.same, 0]);
  assert.equal(judge(T, 'Hello you', 'hello', 10000, all), null);
  assert.equal(judge(T, bad, '', 20000, all)[0], WHY.words); assert.equal(judge(T, bad, '', 30000, all)[0], WHY.words);
  assert.deepEqual(judge(T, bad, '', 40000, all), [WHY.paused, 300]);
  assert.deepEqual(judge(T, 'sorry', '', 41000, all), [WHY.paused, 299]);
  assert.equal(judge(T, 'sorry', '', 341000, all), null);
  assert.equal(judge(T, bad, '', 700000, all)[0], WHY.words); assert.equal(judge(T, bad, '', 1100000, all)[0], WHY.words); assert.equal(judge(T, bad, '', 1500000, all)[0], WHY.words); // far apart
});
test('the whole room together has a limit', () => {
  const all = newRoomTalk(), answers = Array.from({ length: 40 }, () => judge(newTalk(0), 'hi there', '', 10000, all));
  assert.equal(answers.filter(a => a === null).length, 12); assert.ok(answers.slice(12).every(a => a[0] === WHY.busy));
  assert.equal(judge(newTalk(0), 'hi there', '', 11000, all), null);
});
