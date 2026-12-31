// Small helpers that keep the prop-building code readable.
import * as THREE from 'three';

export function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...options });
}

export function mesh(geometry, mat, [x, y, z] = [0, 0, 0], { cast = true, receive = true } = {}) {
  const result = new THREE.Mesh(geometry, mat);
  result.position.set(x, y, z);
  result.castShadow = cast;
  result.receiveShadow = receive;
  return result;
}

export function box(size, mat, position, shadows) {
  return mesh(new THREE.BoxGeometry(...size), mat, position, shadows);
}

export function cylinder(top, bottom, height, segments, mat, position, shadows) {
  return mesh(new THREE.CylinderGeometry(top, bottom, height, segments), mat, position, shadows);
}

export function group(...children) {
  const result = new THREE.Group();
  if (children.length) result.add(...children);
  return result;
}
