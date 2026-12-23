// index.js: the Worker that holds the room. Online it has no address of its own: visitors come in through functions/live.js.
// `wrangler dev` uses fetch() below, so that the local server works without Pages.
import { enter } from './gate.js';

export { Room } from './room.js';
export default { fetch: enter };
