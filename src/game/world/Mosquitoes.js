// A few mosquitoes circling the player. All of them are one THREE.Points object, so the
// phone draws them in a single call, and there are no lights, shadows or physics.
import * as THREE from 'three';
import { mosquitoTexture } from './textures.js';

const COUNT = 12;
const APPEAR_SECONDS = 2;
const VANISH_SECONDS = 6; // slowly, one after the other

export class Mosquitoes {
  constructor() {
    this.positions = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
    this.positions.setUsage(THREE.DynamicDrawUsage);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', this.positions);
    this.object = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({ map: mosquitoTexture(), size: 0.075, alphaTest: 0.4 }),
    );
    this.object.frustumCulled = false; // the dots move, so the stored bounds would be wrong
    this.object.visible = false;
    this.centre = new THREE.Vector3();
    this.active = false;
    this.amount = 0; // 0 = none, 1 = all of them; also used as the volume of the buzz
  }

  setActive(active, instantly = false) {
    this.active = active;
    if (instantly) this.amount = active ? 1 : 0;
  }

  update(delta, time, playerPosition) {
    const step = this.active ? delta / APPEAR_SECONDS : -delta / VANISH_SECONDS;
    this.amount = THREE.MathUtils.clamp(this.amount + step, 0, 1);
    this.object.visible = this.amount > 0;
    if (!this.object.visible) return;

    this.object.geometry.setDrawRange(0, Math.ceil(this.amount * COUNT));
    // They follow with a little delay, so running helps for a moment.
    this.centre.lerp(playerPosition, 1 - Math.exp(-3 * delta));
    for (let i = 0; i < COUNT; i++) {
      // Different speeds and a fast wobble make a circle look like a nervous insect.
      const angle = time * (1.1 + (i % 4) * 0.35) * (i % 2 ? 1 : -1) + i * 2.4;
      const radius = 0.42 + (i % 3) * 0.13 + Math.sin(time * 5.3 + i) * 0.08;
      this.positions.setXYZ(
        i,
        this.centre.x + Math.cos(angle) * radius,
        1.15 + (i % 5) * 0.13 + Math.sin(time * 3.7 + i * 1.9) * 0.12,
        this.centre.z + Math.sin(angle) * radius,
      );
    }
    this.positions.needsUpdate = true;
  }

  dispose() {
    this.object.geometry.dispose();
    this.object.material.map.dispose();
    this.object.material.dispose();
    this.object.removeFromParent();
  }
}
