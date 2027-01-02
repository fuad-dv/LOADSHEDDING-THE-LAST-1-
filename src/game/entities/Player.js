// The student: glasses, white vest, checked lungi. Handles its own movement and animation.
import * as THREE from 'three';
import { PLAYER } from '../config.js';
import { bake, keepSeparate } from '../utils/bake.js';
import { box, cylinder, group, material, mesh } from '../utils/build.js';
import { disposeObject } from '../utils/dispose.js';
import { lungiTexture, softDotTexture } from '../world/textures.js';

export class Player {
  constructor() {
    this.object = new THREE.Group();
    this.object.name = 'player';
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.stride = 0;
    this.time = 0;
    this.object.scale.setScalar(PLAYER.scale);
    this.#buildBody();
    this.reset();
  }

  get position() {
    return this.object.position;
  }

  reset() {
    const { x, z, yaw } = PLAYER.spawn;
    this.position.set(x, 0, z);
    this.velocity.set(0, 0, 0);
    this.yaw = yaw;
    this.object.rotation.y = yaw;
  }

  /**
   * @param {number} delta seconds
   * @param {THREE.Vector3} direction wanted direction on the floor, length 0 to 1
   * @param {import('../systems/CollisionSystem.js').CollisionSystem} collision
   */
  update(delta, direction, collision) {
    // Exponential smoothing: same feel at 30, 60 or 144 frames per second.
    const ease = 1 - Math.exp(-PLAYER.acceleration * delta);
    this.velocity.x += (direction.x * PLAYER.speed - this.velocity.x) * ease;
    this.velocity.z += (direction.z * PLAYER.speed - this.velocity.z) * ease;

    const beforeX = this.position.x;
    const beforeZ = this.position.z;
    this.position.addScaledVector(this.velocity, delta);
    collision.resolve(this.position, PLAYER.radius);

    if (direction.lengthSq() > 0.001) {
      const wanted = Math.atan2(direction.x, direction.z);
      const difference = Math.atan2(Math.sin(wanted - this.yaw), Math.cos(wanted - this.yaw));
      this.yaw += difference * (1 - Math.exp(-PLAYER.turnSpeed * delta));
      this.object.rotation.y = this.yaw;
    }

    // Animate from distance really covered, so legs stop when a wall stops us.
    const travelled = Math.hypot(this.position.x - beforeX, this.position.z - beforeZ);
    this.#animate(delta, travelled);
  }

  dispose() {
    disposeObject(this.object);
  }

  #animate(delta, travelled) {
    this.time += delta;
    this.stride += travelled * 6.2;
    const amount = delta > 0 ? Math.min(travelled / delta / PLAYER.speed, 1) : 0;
    const swing = Math.sin(this.stride) * amount;
    const breath = Math.sin(this.time * 2.2) * 0.008;

    this.legs[0].rotation.x = swing * 0.6;
    this.legs[1].rotation.x = -swing * 0.6;
    this.arms[0].rotation.x = -swing * 0.65;
    this.arms[1].rotation.x = swing * 0.65;
    this.lungi.rotation.z = swing * 0.05;
    this.upper.position.y = breath + Math.abs(Math.cos(this.stride)) * 0.03 * amount;
    this.head.rotation.z = swing * 0.04;
  }

  #buildBody() {
    // The player is always close to the camera, so it gets round shapes instead of facets.
    // All parts are smooth: one kind of material per body part means one draw call.
    const smooth = (colour) => material(colour, { flatShading: false });
    const skin = smooth('#cf8d5e');
    const vest = smooth('#f6f2e6');
    const hair = smooth('#2a2530');
    const sandal = smooth('#7a3b2a');
    const lungiCloth = new THREE.MeshLambertMaterial({ map: lungiTexture() });

    this.legs = [-0.09, 0.09].map((x) => {
      const leg = group(
        cylinder(0.05, 0.045, 0.34, 7, skin, [0, -0.17, 0]),
        box([0.1, 0.05, 0.2], sandal, [0, -0.365, 0.035]),
      );
      leg.position.set(x, 0.39, 0);
      return leg;
    });

    this.lungi = cylinder(0.17, 0.235, 0.46, 12, lungiCloth, [0, 0.42, 0]);
    this.lungi.scale.z = 0.82;

    const torso = cylinder(0.19, 0.165, 0.36, 18, vest, [0, 0.81, 0]);
    torso.scale.z = 0.72;
    const knot = mesh(new THREE.SphereGeometry(0.045, 6, 5), lungiCloth, [0, 0.64, 0.135]);
    const neck = cylinder(0.055, 0.06, 0.09, 10, skin, [0, 1.02, 0]);

    this.arms = [-1, 1].map((side) => {
      const arm = group(
        mesh(new THREE.SphereGeometry(0.062, 12, 8), skin),
        cylinder(0.045, 0.038, 0.34, 10, skin, [0, -0.18, 0]),
        mesh(new THREE.SphereGeometry(0.048, 10, 8), skin, [0, -0.37, 0]),
      );
      arm.position.set(side * 0.225, 0.94, 0);
      arm.rotation.z = side * 0.14;
      return arm;
    });

    this.head = this.#buildHead(skin, hair);
    this.head.position.y = 1.22;

    this.upper = group(torso, knot, neck, ...this.arms, this.head);
    this.object.add(...this.legs, this.lungi, this.upper);
    // These move on their own; the small parts within each of them are merged.
    for (const part of [...this.legs, ...this.arms, this.lungi, this.upper, this.head]) keepSeparate(part);
    bake(this.object);
    this.object.add(createSoftShadow());
  }

  #buildHead(skin, hair) {
    const dark = material('#17151c', { flatShading: false });
    const head = group(mesh(new THREE.SphereGeometry(0.195, 20, 14), skin));

    const cap = mesh(new THREE.SphereGeometry(0.212, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, [0, 0.03, -0.022]);
    cap.rotation.x = -0.28;
    head.add(cap);
    for (const [x, y, z, tilt] of [[-0.09, 0.19, 0.1, 0.5], [0.02, 0.215, 0.1, 0.1], [0.11, 0.18, 0.09, -0.5]]) {
      const tuft = mesh(new THREE.ConeGeometry(0.06, 0.13, 5), hair, [x, y, z]);
      tuft.rotation.set(0.9, 0, tilt);
      head.add(tuft);
    }

    // Glasses, eyes, and a mouth that has given up.
    const flat = { cast: false };
    for (const side of [-1, 1]) {
      const rim = mesh(new THREE.TorusGeometry(0.05, 0.009, 5, 14), dark, [side * 0.068, 0.005, 0.188], flat);
      const eye = mesh(new THREE.SphereGeometry(0.019, 7, 6), dark, [side * 0.068, 0.005, 0.18], flat);
      const ear = mesh(new THREE.SphereGeometry(0.035, 6, 5), skin, [side * 0.195, -0.01, 0], flat);
      head.add(rim, eye, ear);
    }
    head.add(box([0.04, 0.009, 0.009], dark, [0, 0.01, 0.198], flat));
    const mouth = mesh(new THREE.TorusGeometry(0.03, 0.007, 4, 8, Math.PI), dark, [0, -0.105, 0.163], flat);
    head.add(mouth);
    return head;
  }
}

/** Dark round spot under the feet. It ties the player to the floor where no light makes a shadow. */
function createSoftShadow() {
  const spot = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: softDotTexture(), color: '#05060f', transparent: true, opacity: 0.6, depthWrite: false }),
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.018; // just above the floor mat
  return spot;
}
