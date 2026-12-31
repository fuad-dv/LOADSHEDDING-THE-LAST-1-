// On-screen stick for walking. Only visible in touch mode (see main.css).
import { element } from './dom.js';

const REACH = 40; // pixels the knob can travel from the centre
const DEAD_ZONE = 0.15; // ignore tiny movements of a resting thumb

export class Joystick {
  /** @param {(x: number, y: number) => void} onMove x is right, y is up, both -1 to 1 */
  constructor(root, onMove) {
    this.onMove = onMove;
    this.finger = null; // pointerId of the finger on the stick
    this.element = element('<div class="joystick" aria-hidden="true"><span class="joystick__knob"></span></div>');
    this.knob = this.element.firstElementChild;

    this.element.addEventListener('pointerdown', (event) => {
      if (this.finger !== null) return;
      this.finger = event.pointerId;
      this.element.setPointerCapture(event.pointerId); // keep following outside the circle
      this.#follow(event);
    });
    this.element.addEventListener('pointermove', (event) => event.pointerId === this.finger && this.#follow(event));
    // Fires after pointerup, pointercancel and when the stick gets hidden.
    this.element.addEventListener('lostpointercapture', (event) => event.pointerId === this.finger && this.release());
    root.append(this.element);
  }

  release() {
    this.finger = null;
    this.#set(0, 0);
  }

  #follow(event) {
    const box = this.element.getBoundingClientRect();
    const x = (event.clientX - box.left - box.width / 2) / REACH;
    const y = (box.top + box.height / 2 - event.clientY) / REACH; // screen y points down
    const length = Math.hypot(x, y);
    if (length < DEAD_ZONE) this.#set(0, 0);
    else this.#set(x / Math.max(length, 1), y / Math.max(length, 1));
  }

  #set(x, y) {
    this.knob.style.transform = `translate(${x * REACH}px, ${-y * REACH}px)`;
    this.onMove(x, y);
  }
}
