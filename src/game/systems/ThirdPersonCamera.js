// Over-the-shoulder camera. The mouse turns it around the player; it follows
// smoothly, and slides closer when a wall, the floor or the ceiling is in the way.
import * as THREE from 'three';
import { isTouch } from '../../ui/touchMode.js';
import { CAMERA, ROOM } from '../config.js';

const MENU_POSITION = new THREE.Vector3(2.55, 1.75, 2.1);
const MENU_TARGET = new THREE.Vector3(-2.0, 0.95, -1.35);
const MENU_BLEND_SECONDS = 1.1;

export class ThirdPersonCamera {
  constructor() {
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.06, 40);
    this.anchor = new THREE.Vector3(); // smoothed point at the player's shoulders
    this.pivot = new THREE.Vector3(); // anchor moved sideways, over the shoulder
    this.look = new THREE.Vector3();
    this.right = new THREE.Vector3();
    this.forward = new THREE.Vector3();
    this.menuQuaternion = new THREE.Quaternion();
    this.menuPosition = new THREE.Vector3();
    this.menuTarget = new THREE.Vector3();
    this.matrix = new THREE.Matrix4();

    this.yaw = this.targetYaw = Math.PI;
    this.pitch = this.targetPitch = CAMERA.startPitch;
    this.arm = CAMERA.distance;
    this.shoulder = CAMERA.shoulder;
    this.mouseIdle = 0;
    this.menuBlend = 1; // 1 = start screen shot, 0 = gameplay
    this.time = 0;
    this.#updateAxes();
  }

  resize(width, height) {
    const aspect = width / height;
    this.camera.aspect = aspect;
    // Tall windows get a wider lens, otherwise only a slit of the room is visible.
    this.camera.fov = aspect < 1.2 ? Math.min(80, CAMERA.fov * (1.2 / aspect) ** 0.6) : CAMERA.fov;
    this.camera.updateProjectionMatrix();
  }

  /** Puts the camera straight behind the player with no gliding, e.g. on a new round. */
  snapBehind(player) {
    this.yaw = this.targetYaw = player.yaw;
    this.pitch = this.targetPitch = CAMERA.startPitch;
    this.anchor.copy(player.position).setY(CAMERA.height);
    this.arm = CAMERA.distance;
    this.mouseIdle = 0;
    this.#updateAxes();
  }

  /** @param {THREE.Vector2} turn radians to turn since the last frame: x is right, y is down */
  rotate(turn, delta) {
    if (turn.x || turn.y) {
      this.mouseIdle = 0;
      this.targetYaw -= turn.x;
      this.targetPitch += turn.y;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch, CAMERA.minPitch, CAMERA.maxPitch);
    } else {
      this.mouseIdle += delta;
    }
  }

  /** Converts screen-relative input (x right, y forward) into a floor direction. */
  toWorld(input, target) {
    return target.set(0, 0, 0).addScaledVector(this.right, input.x).addScaledVector(this.forward, input.y);
  }

  update(delta, player, moving, inMenu) {
    this.time += delta;
    // Not with fingers: one thumb already turns the camera, so it must not move by itself.
    if (moving && !isTouch()) this.#driftBehind(player, delta);

    const turn = ease(CAMERA.turnSmoothing, delta);
    this.yaw += (this.targetYaw - this.yaw) * turn;
    this.pitch += (this.targetPitch - this.pitch) * turn;
    this.#updateAxes();

    const follow = ease(CAMERA.followSmoothing, delta);
    this.anchor.x += (player.position.x - this.anchor.x) * follow;
    this.anchor.z += (player.position.z - this.anchor.z) * follow;
    this.anchor.y = CAMERA.height;

    // Step over the shoulder, but never into the wall beside the player.
    // Up close the offset shrinks too, or the player would slide off the screen.
    const roomBeside = distanceToRoomSurface(this.anchor, this.right);
    const wantedShoulder = CAMERA.shoulder * Math.min(1, this.arm / CAMERA.distance + 0.1);
    this.shoulder += (wantedShoulder - this.shoulder) * ease(CAMERA.extendSmoothing, delta);
    this.shoulder = Math.min(this.shoulder, wantedShoulder, Math.max(roomBeside, 0));
    this.pivot.copy(this.anchor).addScaledVector(this.right, this.shoulder);

    // Pull in at once when blocked, ease back out when free. Below `minDistance` the
    // camera steps through the wall instead, and OcclusionSystem fades that wall.
    const backward = this.camera.position.copy(this.look).negate();
    const free = Math.max(distanceToRoomSurface(this.pivot, backward), CAMERA.minDistance);
    this.arm += (CAMERA.distance - this.arm) * ease(CAMERA.extendSmoothing, delta);
    this.arm = Math.min(this.arm, free);

    this.camera.position.multiplyScalar(this.arm).add(this.pivot);
    // Seen from the camera, `right` and `look` fix the orientation; no roll is possible.
    this.matrix.lookAt(ORIGIN, this.look, UP);
    this.camera.quaternion.setFromRotationMatrix(this.matrix);

    this.#blendMenuShot(delta, inMenu);
    this.camera.updateMatrixWorld();
  }

  // With the mouse at rest, swing gently behind a walking player.
  #driftBehind(player, delta) {
    if (this.mouseIdle < CAMERA.recenterDelay) return;
    const difference = wrapAngle(player.yaw - this.targetYaw);
    if (Math.abs(difference) > 2.2) return; // walking toward the camera: leave it alone
    this.targetYaw += Math.sin(difference) * CAMERA.recenterSpeed * delta;
  }

  #blendMenuShot(delta, inMenu) {
    if (inMenu) this.menuBlend = 1;
    else this.menuBlend = Math.max(0, this.menuBlend - delta / MENU_BLEND_SECONDS);
    if (this.menuBlend === 0) return;

    this.menuPosition.copy(MENU_POSITION);
    this.menuPosition.y += Math.sin(this.time * 0.5) * 0.02;
    this.menuTarget.copy(MENU_TARGET);
    this.menuTarget.x += Math.sin(this.time * 0.22) * 0.12;
    this.matrix.lookAt(this.menuPosition, this.menuTarget, UP);
    this.menuQuaternion.setFromRotationMatrix(this.matrix);

    const amount = THREE.MathUtils.smoothstep(this.menuBlend, 0, 1);
    this.camera.position.lerp(this.menuPosition, amount);
    this.camera.quaternion.slerp(this.menuQuaternion, amount);
  }

  #updateAxes() {
    const { yaw, pitch } = this;
    this.forward.set(Math.sin(yaw), 0, Math.cos(yaw));
    this.right.set(-this.forward.z, 0, this.forward.x);
    this.look.set(this.forward.x * Math.cos(pitch), -Math.sin(pitch), this.forward.z * Math.cos(pitch));
  }
}

const ORIGIN = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// Inside of the room, shrunk so the camera never touches a surface.
const LIMITS = {
  x: [-ROOM.width / 2 + CAMERA.wallMargin, ROOM.width / 2 - CAMERA.wallMargin],
  y: [CAMERA.lowest, CAMERA.highest],
  z: [-ROOM.depth / 2 + CAMERA.wallMargin, ROOM.depth / 2 - CAMERA.wallMargin],
};

/** How far one can travel from `origin` along the unit vector `direction` and stay in the room. */
function distanceToRoomSurface(origin, direction) {
  let distance = Infinity;
  for (const axis of ['x', 'y', 'z']) {
    const step = direction[axis];
    if (Math.abs(step) < 1e-6) continue;
    const limit = LIMITS[axis][step > 0 ? 1 : 0];
    distance = Math.min(distance, (limit - origin[axis]) / step);
  }
  return distance;
}

function ease(speed, delta) {
  return 1 - Math.exp(-speed * delta);
}

function wrapAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
