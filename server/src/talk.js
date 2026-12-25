// talk.js: when may somebody say something? The rules of the chat, without a connection: judge() gives null for yes, or [reason, seconds].
//
// A person's `talk` goes into the attachment of the connection, so that a pause also outlives hibernation. It never holds a text.
import { WHY } from '../../src/live_format.js';
import { rude, contact } from './sentences.js';

const GAP = 3000, GAP_MAX = 15000, CALM = 30000; // between two messages; each early try adds GAP; after a calm time it is GAP again
const STRIKES = 3, STRIKE_MS = 300000, PAUSE = 300000; // so many refused words in this time, and no chat for so long
const ROOM_RATE = 4, ROOM_BURST = 12;            // messages a second for everybody together

export const newTalk = now => ({ gap: GAP, said: now, tried: now, bad: [], pause: 0 }); // the first message has to wait too: a reload does not help
export const newRoomTalk = () => ({ tokens: ROOM_BURST, at: 0 });

// last: what this person said last, or ''. all: what the room can take.
export function judge(talk, text, last, now, all) {
  const seconds = until => Math.max(1, Math.ceil((until - now) / 1000));
  if (now < talk.pause) return [WHY.paused, seconds(talk.pause)];
  if (now - talk.tried > CALM) talk.gap = GAP;
  talk.tried = now;
  if (now < talk.said + talk.gap) {
    talk.gap = Math.min(GAP_MAX, talk.gap + GAP);
    return [WHY.early, seconds(talk.said + talk.gap)];
  }
  if (contact(text)) return [WHY.contact, 0];
  if (rude(text)) {
    talk.bad = [...talk.bad.filter(t => now - t < STRIKE_MS), now];
    if (talk.bad.length < STRIKES) return [WHY.words, 0];
    talk.bad = []; talk.pause = now + PAUSE;
    return [WHY.paused, PAUSE / 1000];
  }
  if (text.toLowerCase() === last.toLowerCase()) return [WHY.same, 0];
  all.tokens = Math.min(ROOM_BURST, all.tokens + (now - all.at) * ROOM_RATE / 1000); all.at = now;
  if (all.tokens < 1) return [WHY.busy, 0];
  all.tokens--;
  talk.said = now;
  return null;
}
