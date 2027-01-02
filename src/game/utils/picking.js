// Small helpers for finding interactive objects with a ray.
// An object takes part when its `userData` has `interactive: true` and an `id`.
import * as THREE from 'three';

const FADED_OPACITY = 0.5; // OcclusionSystem fades things below this: look through them

/** Everything in `root` that the player can use. */
export function collectInteractive(root) {
  const found = [];
  root.traverse((object) => object.userData.interactive && found.push(object));
  return found;
}

/** Writes a rough outline of the object into `box`. Smoke and glow (sprites) do not count. */
export function measure(object, box) {
  box.makeEmpty();
  object.updateWorldMatrix(true, true);
  object.traverse((part) => {
    if (!part.isMesh || !part.visible) return;
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
    box.union(partBox.copy(part.geometry.boundingBox).applyMatrix4(part.matrixWorld));
  });
  return box;
}
const partBox = new THREE.Box3();

/** The object the ray reaches first, or null when it is nothing or something solid. */
export function firstInteractive(raycaster, root) {
  // Hits come sorted, nearest first.
  for (const { object } of raycaster.intersectObject(root, true)) {
    if (!canBeSeen(object)) continue;
    const target = findInteractive(object);
    if (target) return target;
    if (!object.material.transparent) return null; // something solid is in the way
  }
  return null;
}

/** True when nothing solid lies between the start of the ray and `target`, `distance` metres away. */
export function isInSight(raycaster, root, target, distance) {
  for (const hit of raycaster.intersectObject(root, true)) {
    if (hit.distance > distance - 0.05) return true;
    const { object } = hit;
    if (!canBeSeen(object)) continue;
    if (findInteractive(object) === target) return true;
    if (!object.userData.hitArea && !object.material.transparent) return false;
  }
  return true;
}

// The raycaster also reports hidden objects, such as an item that was already picked up.
export function isShown(object) {
  for (let node = object; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

function canBeSeen(object) {
  return isShown(object) && !object.isSprite && object.material.opacity >= FADED_OPACITY; // not smoke, glow, faded walls
}

// The ray hits a single mesh, such as a book cover; the mark sits on the group above it.
function findInteractive(object) {
  for (let node = object; node; node = node.parent) {
    if (node.userData.interactive) return node;
  }
  return null;
}
