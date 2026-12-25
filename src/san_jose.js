// san_jose.js: the time in San José, for the clock at the top of the screen and for the light on the campus. Every visitor sees the
// same, wherever they are: nothing here looks at the time zone of the device.
import { setHour } from './look.js';

const LON = -121.8811, LAT = 37.3352 * Math.PI / 180;
const clockFace = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }); // knows about daylight saving
export const timeText = ms => clockFace.format(ms).replace(/\s/g, ' ');

// The hour for setHour() of look.js at a moment. Its looks have fixed hours (TIMES: 8 morning, 14 afternoon, 18 golden hour, 21 night),
// but the sun does not: it sets before five in December and after half past eight in June. So the looks follow the sun of the day.
export function lookHour(ms) {
  const day = ms / 864e5 % 365.2422 + 1, b = 2 * Math.PI * (day - 81) / 365; // 1 January 1970 was day 1; good to a day or so
  const late = (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60, tilt = 23.44 * Math.PI / 180 * Math.sin(b);
  const sun = ((ms / 36e5 + LON / 15 + late) % 24 + 24) % 24; // 12 when the sun is highest
  const half = Math.acos((Math.sin(-0.833 * Math.PI / 180) - Math.sin(LAT) * Math.sin(tilt)) / (Math.cos(LAT) * Math.cos(tilt))) * 12 / Math.PI, rise = 12 - half, set = 12 + half;
  const looks = [[rise - 0.6, 5.5], [rise + 1.2, 8], [13, 14], [set - 2, 15], [set - 0.5, 18], [set + 0.6, 21]];
  const i = looks.findIndex(([at]) => sun < at);
  if (i <= 0) return i ? 21 : 5.5; // night
  const [[a, from], [c, to]] = [looks[i - 1], looks[i]];
  return from + (to - from) * (sun - a) / (c - a);
}

// el: the clock. fix(hour) holds one hour of look.js for pictures and tests; fix() goes back to the time in San José.
export function createClock({ el, now = () => Date.now() }) {
  let minute = null, fixed = null;
  function update() { // once a minute is enough: nobody sees the light move
    const ms = now(), m = Math.floor(ms / 6e4);
    if (m === minute) return;
    minute = m;
    el.textContent = timeText(ms);
    if (fixed === null) setHour(lookHour(ms));
  }
  function fix(hour) { fixed = Number.isFinite(hour) ? hour : null; if (fixed !== null) setHour(fixed); else { minute = null; update(); } }
  update();
  return { update, fix };
}
