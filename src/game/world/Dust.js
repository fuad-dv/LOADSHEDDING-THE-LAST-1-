// Dust floating in the moonlight. Like the mosquitoes, it is one THREE.Points object and
// costs a single draw call.
import * as THREE from 'three';
import { softDotTexture } from './textures.js';

const COUNT = 40;

/** @param {(across: number, up: number, along: number) => THREE.Vector3} pointInBeam see Lighting.js */
export function createDust(pointInBeam) {
  const homes = Array.from({ length: COUNT }, () => pointInBeam(Math.random(), Math.random(), Math.random()));
  const positions = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);

  const dust = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      map: softDotTexture(),
      color: '#a9c8ff',
      size: 0.022,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false; // the dots move, so the stored bounds would be wrong
  dust.raycast = () => {}; // nobody aims at dust

  return {
    object: dust,
    update(time) {
      homes.forEach(({ x, y, z }, i) => {
        positions.setXYZ(
          i,
          x + Math.sin(time * 0.21 + i * 1.7) * 0.09,
          y + Math.sin(time * 0.16 + i * 2.9) * 0.11,
          z + Math.cos(time * 0.18 + i * 0.8) * 0.09,
        );
      });
      positions.needsUpdate = true;
    },
  };
}
