// Keeps a circle (the player) inside the room and outside the furniture.
import { ROOM } from '../config.js';

export class CollisionSystem {
  /** @param {{minX: number, maxX: number, minZ: number, maxZ: number}[]} colliders */
  constructor(colliders) {
    this.colliders = colliders;
  }

  /** Moves `position` to the nearest free spot. Sliding along surfaces falls out of this. */
  resolve(position, radius) {
    // Two passes settle corners where two pieces of furniture meet.
    for (let pass = 0; pass < 2; pass++) {
      for (const collider of this.colliders) pushOut(position, radius, collider);
      this.#keepInside(position, radius);
    }
  }

  // Runs last in every pass: whatever furniture does, the walls always win.
  #keepInside(position, radius) {
    const limitX = ROOM.width / 2 - radius;
    const limitZ = ROOM.depth / 2 - radius;
    position.x = Math.min(limitX, Math.max(-limitX, position.x));
    position.z = Math.min(limitZ, Math.max(-limitZ, position.z));
  }
}

function pushOut(position, radius, { minX, maxX, minZ, maxZ }) {
  const nearestX = Math.min(maxX, Math.max(minX, position.x));
  const nearestZ = Math.min(maxZ, Math.max(minZ, position.z));
  const dx = position.x - nearestX;
  const dz = position.z - nearestZ;
  const distance = Math.hypot(dx, dz);

  if (distance >= radius) return;
  if (distance > 0) {
    position.x = nearestX + (dx / distance) * radius;
    position.z = nearestZ + (dz / distance) * radius;
    return;
  }

  // Centre is inside the box: leave through the closest side.
  const exits = [
    [position.x - minX, 'x', minX - radius],
    [maxX - position.x, 'x', maxX + radius],
    [position.z - minZ, 'z', minZ - radius],
    [maxZ - position.z, 'z', maxZ + radius],
  ];
  const [, axis, value] = exits.sort((a, b) => a[0] - b[0])[0];
  position[axis] = value;
}
