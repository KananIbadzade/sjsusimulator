// gate.js: the door. It lets only pages of this project in, before the room is asked, and picks the room.
const SITE = 'sjsu-simulator.pages.dev'; // for a domain of its own, add it here and in allowed()
const LOCAL = /^(localhost|127\.0\.0\.1)$/;

// The live site, its previews (<name>.SITE), and pages on this computer, but those only for a server on this computer.
export function allowed(origin, host) {
  let page;
  try { page = new URL(origin); } catch { return false; }
  if (LOCAL.test(page.hostname)) return LOCAL.test(host);
  return page.protocol === 'https:' && !page.port && (page.hostname === SITE || page.hostname.endsWith('.' + SITE));
}

export function enter(request, env) {
  const { hostname } = new URL(request.url);
  const no = (status, text) => new Response(text, { status });
  if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return no(426, 'This address is for live players only.');
  if (!allowed(request.headers.get('Origin'), hostname)) return no(403, 'Wrong origin.');
  if (!env.ROOM) return no(503, 'No room.');
  // Previews get a room of their own. The hint counts once, when the room is first made: near San José.
  return env.ROOM.getByName(hostname === SITE ? 'campus' : 'preview', { locationHint: 'wnam' }).fetch(request);
}
