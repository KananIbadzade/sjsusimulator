// sky.js: a painted gradient sky dome. Horizon -> mid -> zenith, a little deeper on the side away from the sun, a
// soft halo and a sun disc. The colours are skyColor() of look.js, which the fog uses too, so terrain and buildings melt
// into the sky with no seam. It follows the camera, so it never gets closer.
import * as THREE from 'three';
import { U, LIGHT, FOG } from './look.js';

export function buildSky() {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(7000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { ...U },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 sky = skyColor(d) + uSunColor * smoothstep(0.9993, 0.9996, dot(d, uSunDir));
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return { mesh, update: cam => mesh.position.copy(cam) };
}
