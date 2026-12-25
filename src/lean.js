// lean.js: shapes that never change need little memory. A phone shares its memory between the page and the graphics chip, so
// the parts that hold many triangles are packed, and the page lets go of its copy as soon as the chip has one.
//
//   lean(group)   after everybody has read the shapes, before the first frame
//
// A normal takes 4 bytes instead of 12. The colour and the light (aGlow) share 8 bytes instead of 16. The shaders see the same
// numbers as before. A lost graphics context cannot be repaired without the copies; main.js asks for a reload then anyway.
import * as THREE from 'three';

const PACK = { normal: [Int8Array, 127], color: [Uint16Array, 65535] };
const drop = attribute => attribute.onUpload(function () { this.array = null; });

// One vec3 and, if given, one number beside it, in steps of four so that every vertex starts at a full word.
function pack([Type, full], three, one) {
  const { count, array, itemSize } = three, out = new Type(count * 4);
  if (three.normalized || itemSize < 3 || three.isInterleavedBufferAttribute) throw new Error('lean: plain numbers only');
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(array[i * itemSize + k] * full);
    if (one) out[i * 4 + 3] = Math.round(one.array[i] * full);
  }
  return new THREE.InterleavedBuffer(out, 4);
}

export function lean(root) {
  const done = new Set();
  root.traverse(({ geometry: g }) => {
    if (!g || done.has(g)) return;
    done.add(g);
    if (!g.boundingSphere) g.computeBoundingSphere(); // the renderer needs it for shapes that it has not drawn yet
    const { normal, color, aGlow } = g.attributes;
    if (normal) g.setAttribute('normal', new THREE.InterleavedBufferAttribute(pack(PACK.normal, normal), 3, 0, true));
    if (color) {
      const both = pack(PACK.color, color, aGlow);
      g.setAttribute('color', new THREE.InterleavedBufferAttribute(both, 3, 0, true));
      if (aGlow) g.setAttribute('aGlow', new THREE.InterleavedBufferAttribute(both, 1, 3, true));
    }
    for (const a of [...Object.values(g.attributes), g.index]) if (a) drop(a.data || a);
  });
}
