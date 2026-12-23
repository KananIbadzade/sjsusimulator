// shadows.js: soft shadows of the sun, and weak ones of the moon.
//
// Three depth maps seen from the sun. Buildings, landmarks, trees and props never move, so their two maps (near: sharp, far:
// wide) are drawn once and again only after the camera has gone some metres. That costs nothing in most frames, and the edges
// cannot crawl. People, rides and squirrels have a small map of their own, drawn in every frame.
//
//   const shadows = createShadows({ renderer, scene, heightAt });
//   shadows.add(object, moving)     every mesh in it casts a shadow; see-through ones do not
//   shadows.setQuality(size)        side of the maps in texels; 0 switches all shadows off and frees the memory
//   shadows.update(camera)          before the scene is drawn
//
// sunShadow() in look.js reads the maps.
import * as THREE from 'three';
import { U, NO_MAP } from './look.js';

const STILL = 1, MOVING = 2;  // camera layers
const TALL = 45;              // height above the ground (m) that a map covers for sure

const toMap = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); // clip space to 0..1

export function createShadows({ renderer, scene, heightAt }) {
  const depth = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2,
    vertexShader: /* glsl */`
      void main() {
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
      }`,
    fragmentShader: 'void main() {}',
  });
  const light = new THREE.OrthographicCamera(), sun = new THREE.Vector3(), centre = new THREE.Vector3(), ahead = new THREE.Vector3(), eye = new THREE.Vector3();
  const map = (name, layer) => ({ map: U[`uShadow${name}`], matrix: U[`uShadow${name}M`], texel: U[`uShadow${name}T`], layer, target: null, at: new THREE.Vector3(), want: new THREE.Vector3(), reach: 0 });
  const near = map('Near', STILL), far = map('Far', STILL), move = map('Move', MOVING), maps = [near, far, move];
  let size = 0;

  function add(object, moving = false) {
    object?.traverse(o => { if (o.isMesh && !o.material.transparent) o.layers.enable(moving ? MOVING : STILL); });
  }

  function setQuality(next) {
    if (next === size) return;
    size = next;
    for (const m of maps) {
      m.target?.dispose();
      m.target?.depthTexture.dispose();
      m.target = null;
      m.map.value = NO_MAP;
      m.reach = 0;
      if (!size) continue;
      const depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
      depthTexture.compareFunction = THREE.LessEqualCompare; // one read gives the soft mix of four texels
      depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter;
      m.target = new THREE.WebGLRenderTarget(size, size, { format: THREE.RedFormat, depthTexture });
    }
    U.uShadow.value = size ? 1 : 0;
  }

  // Draw one map: `reach` metres of ground around `at`, seen from the sun.
  function draw(m, at, reach) {
    m.at.copy(at); m.reach = reach;
    const up = Math.max(sun.y, 0.15), flat = Math.sqrt(1 - up * up);
    const h = reach, v = Math.min(reach, reach * up + TALL * flat), back = reach + Math.min(400, 60 / up); // a low sun needs less height
    light.position.set(0, 0, 0); light.up.set(0, 1, 0); light.lookAt(-sun.x, -sun.y, -sun.z);
    light.updateMatrixWorld();
    centre.copy(at).applyMatrix4(light.matrixWorldInverse); // whole texels, so that a new map has its edges in the old places
    centre.x = Math.round(centre.x / (2 * h / size)) * (2 * h / size);
    centre.y = Math.round(centre.y / (2 * v / size)) * (2 * v / size);
    light.position.copy(centre.applyMatrix4(light.matrixWorld)).addScaledVector(sun, back);
    light.left = -h; light.right = h; light.top = v; light.bottom = -v; light.near = 0; light.far = back + reach + 60;
    light.updateProjectionMatrix(); light.updateMatrixWorld();
    light.layers.set(m.layer);
    renderer.setRenderTarget(m.target);
    renderer.render(scene, light);
    m.matrix.value.multiplyMatrices(toMap, light.projectionMatrix).multiply(light.matrixWorldInverse);
    m.texel.value = 2 * h / size;
    m.map.value = m.target.depthTexture; // only now: a map that was never drawn has no real texture yet
  }

  function update(camera) {
    if (!size) return;
    if (!sun.equals(U.uSunDir.value)) { sun.copy(U.uSunDir.value); near.reach = far.reach = 0; }
    camera.updateMatrixWorld();
    camera.getWorldPosition(eye);
    ahead.setFromMatrixColumn(camera.matrixWorld, 2).setY(0).normalize().negate();
    const ground = heightAt(eye.x, eye.z), high = Math.max(0, eye.y - ground);
    scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate = false;
    scene.overrideMaterial = depth;
    eye.y = Math.min(eye.y, ground + 10);
    // From high up the still maps grow, in steps, and lie further ahead. After the first time one frame draws only one of them.
    const step = high < 60 ? 1 : high < 140 ? 2 : 3.2;
    const stale = (m, reach, lead) => m.want.copy(eye).addScaledVector(ahead, lead).distanceTo(m.at) > reach * 0.2 || m.reach !== reach;
    const redraw = stale(near, 60 * step, high < 60 ? 0 : high * 0.8);
    if (redraw) draw(near, near.want, 60 * step);
    if (stale(far, 280 * step, high < 60 ? 0 : high * 1.2) && (!redraw || !far.reach)) draw(far, far.want, 280 * step);
    if (high < 60) draw(move, eye.addScaledVector(ahead, 24), 34);
    else if (move.reach) { move.reach = 0; move.map.value = NO_MAP; move.matrix.value.makeScale(0, 0, 0); } // people are dots from up there; (0, 0) is outside the map
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
  }

  return { add, setQuality, update };
}
