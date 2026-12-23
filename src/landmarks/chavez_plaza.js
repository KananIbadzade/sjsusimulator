// landmarks/chavez_plaza.js: the arch and the small fountain on their round plaza, east of the 7th Street Paseo.
const at = (u, v) => [-16.8 + u * 0.8585 + v * 0.5128, -64.3 - u * 0.5128 + v * 0.8585];
// The two palms beside the way in stand here, not on its axis, where the surveyed row of trees.js has one.
const PALMS = [[-10.8, -4.4], [-10.9, 4.1]];
export const place = {
  name: 'Chavez plaza',
  clear: [[[-12.5, -3.7], [-9.9, -3.7], [-9.9, 0.4], [-12.5, 0.4]].map(p => at(...p))],
  trees: PALMS.map(p => [...at(...p), 2, 9.6, 3]),
};

export default function chavezPlaza({ THREE }) {
  return new THREE.Group();
}
