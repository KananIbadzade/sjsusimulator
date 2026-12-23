// live.js: a Cloudflare Pages Function for /live. It checks the visitor and hands the connection to the room (see server/README.md).
// All other addresses of the site stay static files.
import { enter } from '../server/src/gate.js';

export const onRequest = ({ request, env }) => enter(request, env);
