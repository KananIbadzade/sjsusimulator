// above.js: the campus seen from straight above, drawn once at the start. It answers two questions for the shaders in look.js:
//
//   uAbove   how high is the highest thing at this spot? A point below it lies under an eave, a roof or a crown, and a wall
//            just over it meets the ground there: both get less light from the sky (openSky)
//   uLamps   how much light do the street lamps throw on this spot, and how high is the ground under them? (night only)
//
//   lookFromAbove({ renderer, scene, objects, lamps, size })     lamps: see lamps.js
//
// Nothing in it moves, so it costs one texture and no work per frame.
import * as THREE from 'three';
import { U } from './look.js';

const LAYER = 3, TOP = 300;                    // camera layer; the camera height (m)
const BOX = [-600, -500, 600, 700];            // the main campus: x0, z0, x1, z1
const LIGHT_R = 11;                            // how far a lamp lights the ground (m)

const material = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, side: THREE.DoubleSide, ...more });

export function lookFromAbove({ renderer, scene, objects, lamps = [], size }) {
  const [x0, z0, x1, z1] = BOX, W = x1 - x0, D = z1 - z0;
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0, TOP + 100);
  camera.position.set((x0 + x1) / 2, TOP, (z0 + z1) / 2);
  camera.rotation.x = -Math.PI / 2; // north is up in the picture
  const target = (n, format, depthBuffer) => new THREE.WebGLRenderTarget(n, n, { format, type: THREE.HalfFloatType, depthBuffer, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

  const above = target(size, THREE.RedFormat, true);
  above.texture.generateMipmaps = true; // the height itself is read from a smaller, smoother level
  above.texture.minFilter = THREE.LinearMipmapNearestFilter;
  const top = above.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedShortType); // "is anything above this height?"
  top.compareFunction = THREE.LessEqualCompare; // compares first and mixes after, so a slanted roof edge has no steps
  top.minFilter = top.magFilter = THREE.LinearFilter;
  for (const o of objects) o?.traverse(m => { if (m.isMesh && !m.material.transparent) m.layers.enable(LAYER); });
  camera.layers.set(LAYER);
  scene.overrideMaterial = material(/* glsl */`
    varying float vY;
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
      m = m * instanceMatrix;
      #endif
      vec4 wp = m * vec4(position, 1.0);
      vY = wp.y;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`, 'varying float vY; void main() { gl_FragColor = vec4(vY, 0.0, 0.0, 1.0); }');
  const paint = (to, what) => { renderer.setRenderTarget(to); renderer.render(what, camera); renderer.setRenderTarget(null); };
  paint(above, scene);
  scene.overrideMaterial.dispose();
  scene.overrideMaterial = null;

  if (lamps.length) { // red: light, green: light times the height of the ground, for the mean where two lamps meet
    const glow = target(512, THREE.RGFormat, false), stage = new THREE.Scene(), at = new THREE.Matrix4();
    const discs = new THREE.InstancedMesh(new THREE.PlaneGeometry(2 * LIGHT_R, 2 * LIGHT_R).rotateX(-Math.PI / 2), material(/* glsl */`
      varying vec2 vDisc; varying float vY;
      void main() {
        vec4 wp = instanceMatrix * vec4(position, 1.0);
        vDisc = uv * 2.0 - 1.0; vY = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`, /* glsl */`
      varying vec2 vDisc; varying float vY;
      void main() { float r = min(1.0, length(vDisc)), a = (1.0 - r * r); a *= a * a; gl_FragColor = vec4(a, a * vY, 0.0, 1.0); }`,
    { depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }), lamps.length);
    lamps.forEach(([x, , z, ground], i) => discs.setMatrixAt(i, at.makeTranslation(x, ground, z)));
    discs.frustumCulled = false;
    discs.layers.set(LAYER);
    stage.add(discs);
    paint(glow, stage);
    discs.geometry.dispose(); discs.material.dispose(); discs.dispose();
    U.uLamps.value = glow.texture;
  }
  U.uAbove.value = above.texture;
  U.uAboveTop.value = top;
  U.uAboveY.value.set(TOP, 1 / camera.far);
  U.uAboveBox.value.set(x0, z0, 1 / W, 1 / D);
}
