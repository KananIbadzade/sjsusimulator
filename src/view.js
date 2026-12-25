// view.js: how far the camera can go back from a person before something is in the way.
//
//   floor(x, z, y)      the ground or water under the probe. It may answer with a step a little over y: that keeps the
//                       camera out of ramps and off their undersides
//   roofed(x, y, z)     inside the mass of a landmark
//   grid                the outlines of all buildings; rings(b) picks the ones that count
import { inside } from './geom.js';

export const NEAR = 1.2;                // closer than this the person is not drawn: they would fill the view
const UNDER = 0.5, ROOM = 2;            // the second try below: how far under a flight, and how far back at most (m)

export function createView({ floor, roofed, grid, rings = b => b.collide || b.rings }) {
  const solid = (x, y, z, under) => y < floor(x, z, y - under) + 0.25 || roofed?.(x, y, z) || // the floor under the probe, not under the player
    grid.at(x, z).some(b => y < b.top + 0.7 && y > b.base - 3 && inside(rings(b), x, z));
  const free = (p, d, want, under) => {
    for (let t = 0.3; t <= want; t += 0.25) if (solid(p.x + d.x * t, p.y + d.y * t, p.z + d.z * t, under)) return Math.max(0.3, t - 0.3);
    return want;
  };
  // Free metres from the point p along the direction d, at most `want`. On a winding stair the next flight is always close
  // over the camera. Before that hides the person, the camera may go close under the flight.
  return (p, d, want) => {
    const far = free(p, d, want, 0);
    return far > NEAR ? far : Math.max(far, free(p, d, Math.min(want, ROOM), UNDER));
  };
}
