// Small helpers that keep the prop-building code readable.
import * as THREE from 'three';

/**
 * `flatShading: false` in the options gives round shapes instead of visible facets.
 * Lambert: the simplest material that still reacts to light. The realistic "Standard" one
 * took about twice as long per pixel, and low-poly models hardly look different.
 */
export function material(color, options = {}) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true, ...options });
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

/** Invisible block that makes a small object easier to tap. Put it in the object's group. */
export function hitArea(size, position) {
  const invisible = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true });
  invisible.userData.opacity = 0.99; // keeps OcclusionSystem from treating it as solid
  const area = box(size, invisible, position, { cast: false, receive: false });
  area.userData.hitArea = true; // PointerPicker does not highlight it
  return area;
}

export function group(...children) {
  const result = new THREE.Group();
  if (children.length) result.add(...children);
  return result;
}
