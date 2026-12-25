// The clock and the light follow San José, wherever the visitor is.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClock, lookHour, timeText } from '../src/san_jose.js';
import { isNight, setHour, U } from '../src/look.js';

const at = Date.parse, file = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

test('the clock shows San José time, also in summer and for a visitor in another city', () => {
  const home = process.env.TZ, seen = ['Asia/Baku', 'America/New_York', 'UTC'].map(zone => {
    process.env.TZ = zone;
    return ['2026-12-25T22:18Z', '2026-07-01T22:18Z', '2027-03-14T09:59Z', '2027-03-14T10:00Z', '2026-11-01T08:30Z', '2026-11-01T09:30Z', '2026-12-25T08:05Z'].map(t => [timeText(at(t)), lookHour(at(t))]);
  });
  if (home === undefined) delete process.env.TZ; else process.env.TZ = home;
  assert.deepEqual(seen[0].map(s => s[0]), ['2:18 PM', '3:18 PM', '1:59 AM', '3:00 AM', '1:30 AM', '1:30 AM', '12:05 AM']);
  assert.deepEqual(seen[1], seen[0]); assert.deepEqual(seen[2], seen[0]);
});

test('night falls and day breaks when they do in San José', () => {
  const night = t => { setHour(lookHour(at(t))); return isNight(); };
  // Sunrise and sunset: 7:20 and 4:56 PM on 25 December, 5:48 and 8:31 PM on 21 June
  for (const [rise, set] of [['2026-12-25T15:20Z', '2026-12-26T00:56Z'], ['2026-06-21T12:48Z', '2026-06-22T03:31Z']]) for (const [t, side] of [[rise, 1], [set, -1]]) {
    const later = min => new Date(at(t) + min * 6e4).toISOString();
    assert.equal(night(later(-25)), side > 0, `25 minutes before ${t}`); assert.equal(night(later(25)), side < 0, `25 minutes after ${t}`);
  }
  assert.equal(lookHour(at('2026-12-26T08:00Z')) % 15.5, 5.5, 'midnight'); setHour(14);
});

test('the light changes smoothly through every day, and the sun or the moon always stands over the horizon', () => {
  for (const day of ['2026-12-25', '2026-06-21', '2027-03-14']) {
    let last = null;
    for (let m = 0; m < 1440; m++) {
      const h = lookHour(at(`${day}T08:00Z`) + m * 6e4);
      assert.ok(h >= 5.5 && h <= 21); setHour(h);
      const sky = U.uSkyMid.value.clone(), night = U.uNight.value;
      if (last) assert.ok(Math.abs(night - last.night) < 0.03 && ['r', 'g', 'b'].every(k => Math.abs(sky[k] - last.sky[k]) < 0.03), `${day}, minute ${m}`);
      assert.ok(U.uSunDir.value.y > 0.01 && Math.abs(U.uSunDir.value.length() - 1) < 1e-9);
      last = { sky, night };
    }
  }
  setHour(14);
});

test('a fixed hour stays for pictures and tests, and without a number the time comes back', () => {
  let ms = at('2026-12-26T04:00Z'); const el = {}, clock = createClock({ el, now: () => ms });
  assert.equal(el.textContent, '8:00 PM'); assert.ok(isNight());
  clock.fix(14); assert.ok(!isNight());
  ms += 6e4; clock.update(); assert.equal(el.textContent, '8:01 PM'); assert.ok(!isNight(), 'still held');
  clock.fix(); assert.ok(isNight()); setHour(14);
});

test('the settings have no time of day, and save none', () => {
  assert.ok(!/time of day|id="hours"/i.test(file('index.html'))); assert.ok(!/hour/i.test(file('src/ui.js')));
});
