// Turns presses on the 3D view into "use this object".
// A finger or a free cursor uses the exact object it presses. A captured mouse has no visible
// cursor, so its click uses the current target (see TargetSystem).
import * as THREE from 'three';
import { TOUCH } from '../config.js';
import { firstInteractive } from '../utils/picking.js';

const TAP_DISTANCE = 10; // pixels; a press that was ever further away is a drag, not a tap

// A fingertip is far less precise than a mouse. If the exact point misses, a touch
// also tries this ring of points around it.
const FINGER_RADIUS = 16; // pixels
const EXACT = [[0, 0]];
const FINGER = [...EXACT];
for (let i = 0; i < 8; i++) {
  const angle = (i / 8) * Math.PI * 2;
  FINGER.push([Math.cos(angle) * FINGER_RADIUS, Math.sin(angle) * FINGER_RADIUS]);
}

export class PointerPicker {
  /**
   * @param {HTMLElement} surface the canvas
   * @param {THREE.Camera} camera
   * @param {THREE.Object3D} root everything that can be hit or can block the view
   * @param {{ onTap: (id: string) => void, onAimedClick: () => void }} handlers
   */
  constructor(surface, camera, root, { onTap, onAimedClick }) {
    this.surface = surface;
    this.camera = camera;
    this.root = root;
    this.onTap = onTap;
    this.onAimedClick = onAimedClick;

    this.enabled = false; // only pick while playing
    this.presses = new Map(); // pointerId -> where and when that press began; one per finger
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();

    // Pointer events cover mouse, touch and pen with the same code.
    this.listeners = new AbortController();
    const { signal } = this.listeners;
    surface.addEventListener('pointerdown', (event) => this.#onDown(event), { signal });
    surface.addEventListener('pointermove', (event) => this.#onMove(event), { signal });
    surface.addEventListener('pointerup', (event) => this.#onUp(event), { signal });
    surface.addEventListener('pointercancel', (event) => this.presses.delete(event.pointerId), { signal });
    // After a touch the browser also sends a mouse click to the same spot. If the tap just
    // opened a window, that click would press a button in it, so cancel it.
    surface.addEventListener('touchend', (event) => event.preventDefault(), { signal, passive: false });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.presses.clear();
  }

  dispose() {
    this.listeners.abort();
  }

  #onDown(event) {
    // Not `isPrimary`: with a thumb on the joystick, the tapping finger is the second one.
    if (!this.enabled || event.button !== 0) return;
    const touch = event.pointerType === 'touch';
    const aimed = !touch && document.pointerLockElement === this.surface;
    this.presses.set(event.pointerId, { x: event.clientX, y: event.clientY, touch, aimed, time: event.timeStamp, moved: 0 });
  }

  #onMove(event) {
    const press = this.presses.get(event.pointerId);
    // The furthest point counts: a thumb that walked and came back did not tap.
    if (press) press.moved = Math.max(press.moved, Math.hypot(event.clientX - press.x, event.clientY - press.y));
  }

  #onUp(event) {
    const press = this.presses.get(event.pointerId);
    if (!this.enabled || !press) return;
    this.presses.delete(event.pointerId);
    if (press.aimed) {
      this.onAimedClick();
      return;
    }
    if (press.touch && event.timeStamp - press.time > TOUCH.tapMs) return;
    if (press.moved > TAP_DISTANCE) return;
    const object = this.#pick(press);
    if (object) this.onTap(object.userData.id);
  }

  #pick({ x, y, touch }) {
    for (const [dx, dy] of touch ? FINGER : EXACT) {
      // Pixels -> the -1..1 coordinates that three.js expects, with y pointing up.
      this.ndc.set(((x + dx) / this.surface.clientWidth) * 2 - 1, 1 - ((y + dy) / this.surface.clientHeight) * 2);
      this.raycaster.setFromCamera(this.ndc, this.camera);
      const object = firstInteractive(this.raycaster, this.root);
      if (object) return object;
    }
    return null;
  }
}
