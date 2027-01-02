// Chooses the ONE object that E, the round button and a click will use: the one nearest to
// the screen centre that the player can also reach. What is right under the crosshair goes
// first. When the player aims loosely, puzzle objects go before joke objects.
import * as THREE from 'three';
import { isTouch } from '../../ui/touchMode.js';
import { AIM } from '../config.js';
import { collectInteractive, isInSight, isShown, measure } from '../utils/picking.js';

const UPDATE_MS = 60; // looking for a target is slow; 16 times a second is plenty
const CENTRE = new THREE.Vector2(0, 0);

export class TargetSystem {
  /**
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} root everything that can be used or can block the view
   * @param {object} handlers
   * @param {(id: string) => boolean} handlers.isUseful true while a puzzle still needs the object
   * @param {(target: { id: string, object: THREE.Object3D, box: THREE.Box3 } | null) => void} handlers.onChange
   */
  constructor(camera, root, { isUseful, onChange }) {
    this.camera = camera;
    this.root = root;
    this.isUseful = isUseful;
    this.onChange = onChange;
    this.current = null;
    this.challenger = undefined; // won the last search, but is not the target yet
    this.lastUpdate = 0;
    this.raycaster = new THREE.Raycaster();
    this.centreRay = new THREE.Ray();
    this.point = new THREE.Vector3();
    // `box` is a rough outline of the object in the room. Measuring to its edge instead of
    // its middle makes big things, such as the bed, as easy to reach as small ones.
    this.candidates = collectInteractive(root).map((object) => ({
      id: object.userData.id,
      object,
      box: new THREE.Box3(),
      near: new THREE.Vector3(), // the point of the box closest to the line of sight
      score: 0, // lower is better: the angle in degrees, plus penalties, minus bonuses
    }));
  }

  /** Call once per frame. `now` skips the waiting time, for example right after using something. */
  update(playerPosition, now = false) {
    const time = performance.now();
    if (!now && time - this.lastUpdate < UPDATE_MS) return;
    this.lastUpdate = time;
    const best = this.#choose(playerPosition);
    // A new object must win twice in a row. Otherwise a shaky hand on the edge between two
    // objects would make the name flicker.
    const sure = now || !this.current || best === this.challenger;
    this.challenger = best;
    if (sure) this.#set(best);
  }

  clear() {
    this.challenger = undefined;
    this.#set(null);
  }

  /** Is the edge of this object close enough to the player, measured along the floor? */
  isInReach(id, playerPosition) {
    const candidate = this.candidates.find((entry) => entry.id === id);
    measure(candidate.object, candidate.box);
    return floorDistance(candidate.box, playerPosition) <= AIM.reach;
  }

  #choose(playerPosition) {
    this.raycaster.setFromCamera(CENTRE, this.camera);
    this.centreRay.copy(this.raycaster.ray);
    const cone = isTouch() ? AIM.coneTouch : AIM.cone;

    const inCone = this.candidates.filter((candidate) => {
      if (!isShown(candidate.object)) return false;
      measure(candidate.object, candidate.box); // again each time: drawers and windows move
      const extra = candidate === this.current ? AIM.stickyReach : 0;
      if (floorDistance(candidate.box, playerPosition) > AIM.reach + extra) return false;
      const angle = this.#angleTo(candidate);
      // The current target gets a small bonus, so two close objects do not take turns.
      const sticky = candidate === this.current ? AIM.sticky : 0;
      const size = candidate.box.min.distanceTo(candidate.box.max);
      candidate.score = angle - sticky + AIM.bigPenalty * Math.min(size / AIM.bigSize, 1);
      if (this.#isUnderCrosshair(candidate)) candidate.score -= AIM.exact;
      else if (!this.isUseful(candidate.id)) candidate.score += AIM.joke;
      return angle - sticky <= cone && this.#isAhead(candidate.near, playerPosition);
    });
    inCone.sort((a, b) => a.score - b.score);
    return inCone.find((candidate) => this.#isVisible(candidate)) ?? null; // rays are slow: best one first
  }

  /** Angle in degrees between the line of sight and the closest part of the object. */
  #angleTo({ box, near }) {
    const { origin, direction } = this.centreRay;
    box.getCenter(near);
    // Going back and forth between line and box a few times ends at their closest points.
    for (let i = 0; i < 6; i++) {
      this.centreRay.closestPointToPoint(near, this.point);
      box.clampPoint(this.point, near);
    }
    return THREE.MathUtils.radToDeg(this.point.copy(near).sub(origin).angleTo(direction));
  }

  // Uses the outline, not the exact shape: the middle of the radio, between its body and its
  // antenna, is air, and the crosshair would hit the window behind it.
  #isUnderCrosshair(candidate) {
    return this.centreRay.intersectBox(candidate.box, this.point) !== null && this.#canSee(candidate, this.point);
  }

  // The camera is behind the player, so things behind the player's back can be in view too.
  #isAhead(point, playerPosition) {
    const { x, z } = this.centreRay.direction;
    return (point.x - playerPosition.x) * x + (point.z - playerPosition.z) * z > -AIM.behind;
  }

  #isVisible(candidate) {
    // The closest point can be covered, so try a few others. The screwdriver only sticks out
    // at the top of the trophy, and the drawer only shows its front.
    const { box, near } = candidate;
    return (
      this.#canSee(candidate, near) ||
      this.#canSee(candidate, box.getCenter(this.point)) ||
      this.#canSee(candidate, this.point.setY(box.max.y - 0.01)) ||
      this.#canSee(candidate, box.clampPoint(this.centreRay.origin, this.point))
    );
  }

  #canSee({ object }, point) {
    const { ray } = this.raycaster;
    ray.direction.copy(point).sub(ray.origin);
    const distance = ray.direction.length();
    ray.direction.normalize();
    return isInSight(this.raycaster, this.root, object, distance);
  }

  #set(target) {
    if (target === this.current) return;
    this.current = target;
    this.onChange(target);
  }
}

function floorDistance(box, { x, z }) {
  return Math.hypot(Math.max(box.min.x - x, 0, x - box.max.x), Math.max(box.min.z - z, 0, z - box.max.z));
}
