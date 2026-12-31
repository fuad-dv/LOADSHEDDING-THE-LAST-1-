// Finds the closest usable object in reach and runs its action when asked.

/**
 * @typedef {object} Interactable
 * @property {string} id
 * @property {string} name label shown in the prompt
 * @property {import('three').Vector3} position
 * @property {number} radius reach in metres, measured along the floor
 * @property {() => void} onInteract
 * @property {() => boolean} [isActive] skipped while this returns false
 */
export class InteractionSystem {
  /** @param {(item: Interactable | null) => void} onFocusChange */
  constructor(onFocusChange) {
    this.onFocusChange = onFocusChange;
    /** @type {Interactable[]} */
    this.items = [];
    this.focused = null;
  }

  add(item) {
    this.items.push(item);
  }

  update(playerPosition) {
    let closest = null;
    let closestDistance = Infinity;
    for (const item of this.items) {
      if (item.isActive && !item.isActive()) continue;
      const distance = Math.hypot(item.position.x - playerPosition.x, item.position.z - playerPosition.z);
      if (distance <= item.radius && distance < closestDistance) {
        closest = item;
        closestDistance = distance;
      }
    }
    this.#focus(closest);
  }

  interact() {
    this.focused?.onInteract();
  }

  clear() {
    this.#focus(null);
  }

  #focus(item) {
    if (item === this.focused) return;
    this.focused = item;
    this.onFocusChange(item);
  }
}
