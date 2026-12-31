// Temporarily fades whatever hides the player: a wall the camera has backed
// through (with everything hanging on it) or furniture in the line of sight.
import * as THREE from 'three';
import { ROOM } from '../config.js';

const FADE_SPEED = 12;
const WALL_OPACITY = 0.1;
const FURNITURE_OPACITY = 0.22;
const SIGHT_HEIGHTS = [0.75, 1.35]; // hips and head

const BEYOND_WALL = {
  left: (p) => p.x < -ROOM.width / 2 + 0.08,
  right: (p) => p.x > ROOM.width / 2 - 0.08,
  back: (p) => p.z < -ROOM.depth / 2 + 0.08,
  front: (p) => p.z > ROOM.depth / 2 - 0.08,
};

export class OcclusionSystem {
  /**
   * @param {{ object: THREE.Object3D, wall?: 'left'|'right'|'back'|'front', isWall?: boolean }[]} fadeables
   *   `wall` ties an object to the wall it is part of or hangs on.
   */
  constructor(fadeables) {
    this.ray = new THREE.Ray();
    this.target = new THREE.Vector3();
    this.hit = new THREE.Vector3();
    this.items = fadeables.map(({ object, wall, isWall = false }) => ({
      wall,
      isWall,
      box: new THREE.Box3().setFromObject(object).expandByScalar(0.06),
      materials: collectMaterials(object),
      opacity: 1,
    }));
  }

  update(delta, cameraPosition, playerPosition) {
    const step = 1 - Math.exp(-FADE_SPEED * delta);
    for (const item of this.items) {
      const wanted = this.#wantedOpacity(item, cameraPosition, playerPosition);
      if (item.opacity === wanted) continue;
      item.opacity += (wanted - item.opacity) * step;
      if (Math.abs(item.opacity - wanted) < 0.01) item.opacity = wanted;
      setOpacity(item, item.opacity);
    }
  }

  /** Compiles the see-through shader variants up front, so the first fade does not stutter. */
  prewarm(renderer, scene, camera) {
    for (const item of this.items) setOpacity(item, 0.5);
    renderer.compile(scene, camera);
    for (const item of this.items) setOpacity(item, item.opacity);
  }

  #wantedOpacity(item, cameraPosition, playerPosition) {
    if (item.wall && BEYOND_WALL[item.wall](cameraPosition)) return WALL_OPACITY;
    if (item.isWall) return 1;
    if (item.box.containsPoint(cameraPosition)) return WALL_OPACITY;

    for (const height of SIGHT_HEIGHTS) {
      this.target.copy(playerPosition).setY(height);
      const distance = this.target.distanceTo(cameraPosition);
      this.ray.origin.copy(cameraPosition);
      this.ray.direction.copy(this.target).sub(cameraPosition).divideScalar(distance);
      const hit = this.ray.intersectBox(item.box, this.hit);
      if (hit && hit.distanceTo(cameraPosition) < distance - 0.2) return FURNITURE_OPACITY;
    }
    return 1;
  }
}

function collectMaterials(object) {
  const materials = new Set();
  object.traverse((child) => child.material && materials.add(child.material));
  return [...materials];
}

function setOpacity({ materials }, opacity) {
  for (const material of materials) {
    // Glass is see-through to begin with: `userData.opacity` is its normal value.
    material.opacity = opacity * (material.userData.opacity ?? 1);
    const solid = material.opacity === 1;
    if (material.transparent === solid) {
      material.transparent = !solid;
      material.depthWrite = solid;
      material.needsUpdate = true;
    }
  }
}
