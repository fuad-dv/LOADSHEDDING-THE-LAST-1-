// Gives every finger on the 3D view one job when it lands: walk or look around.
// The finger keeps that job until it lifts, wherever it goes. Buttons lie above the
// canvas, so their touches never arrive here.
import { TOUCH } from '../config.js';

export class TouchControls {
  /**
   * @param {HTMLElement} surface the canvas
   * @param {object} handlers
   * @param {(x: number, y: number) => void} handlers.onLook how far to turn, in radians
   * @param {(stick: object | null) => void} handlers.onStick for drawing the stick; null = not in use
   * @param {AbortSignal} signal removes the listeners
   */
  constructor(surface, { onLook, onStick }, signal) {
    this.onLook = onLook;
    this.onStick = onStick;
    this.enabled = false;
    this.move = { x: 0, y: 0 }; // x is right, y is up, length 0 to 1
    this.walkFinger = null; // { id, baseX, baseY, pushed }: the base is the centre of the stick
    this.lookFinger = null; // { id, x, y }: where the finger was last

    // The browser keeps sending a finger's events to the element where it landed.
    const on = (type, handler) =>
      surface.addEventListener(type, (event) => event.pointerType === 'touch' && handler(event), { signal });
    on('pointerdown', (event) => this.#onDown(event));
    on('pointermove', (event) => this.#onMove(event));
    on('pointerup', (event) => this.#onEnd(event));
    on('pointercancel', (event) => this.#onEnd(event));
  }

  /** Also lets go of both fingers. Without that the player would keep walking behind a window. */
  setEnabled(enabled) {
    this.enabled = enabled;
    this.lookFinger = null;
    this.#releaseStick();
  }

  #onDown({ pointerId: id, clientX: x, clientY: y }) {
    if (!this.enabled) return;
    if (!this.walkFinger && isInWalkZone(x, y)) {
      this.walkFinger = { id, baseX: x, baseY: y, pushed: false };
    } else if (!this.lookFinger) {
      this.lookFinger = { id, x, y };
    }
  }

  #onMove({ pointerId: id, clientX: x, clientY: y }) {
    if (id === this.walkFinger?.id) this.#pushStick(x, y);
    if (id !== this.lookFinger?.id) return;

    // Measured against the screen, so the same swipe turns the same angle on every phone.
    const fraction = 1 / Math.min(window.innerWidth, window.innerHeight);
    this.onLook(
      (x - this.lookFinger.x) * fraction * TOUCH.turnPerSwipe,
      (y - this.lookFinger.y) * fraction * TOUCH.tiltPerSwipe,
    );
    this.lookFinger.x = x;
    this.lookFinger.y = y;
  }

  #onEnd({ pointerId: id }) {
    if (id === this.walkFinger?.id) this.#releaseStick();
    if (id === this.lookFinger?.id) this.lookFinger = null;
  }

  #pushStick(x, y) {
    const finger = this.walkFinger;
    const radius = TOUCH.stickRadius;
    let dx = x - finger.baseX;
    let dy = y - finger.baseY;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) {
      // Past the edge: drag the base along, so turning back reacts at once.
      const keep = radius / distance;
      dx *= keep;
      dy *= keep;
      finger.baseX = x - dx;
      finger.baseY = y - dy;
    }
    // Speed grows from 0 at the edge of the dead zone to 1 at the edge of the stick.
    const push = Math.min(distance / radius, 1);
    const speed = Math.max(0, (push - TOUCH.deadZone) / (1 - TOUCH.deadZone));
    this.move.x = distance ? (dx / (push * radius)) * speed : 0;
    this.move.y = distance ? (-dy / (push * radius)) * speed : 0; // screen y points down
    // Stay in the resting place until the thumb really pushes, so a tap does not move the picture.
    finger.pushed ||= speed > 0;
    if (finger.pushed) this.onStick({ baseX: finger.baseX, baseY: finger.baseY, knobX: dx, knobY: dy });
  }

  #releaseStick() {
    this.walkFinger = null;
    this.move.x = this.move.y = 0;
    this.onStick(null);
  }
}

function isInWalkZone(x, y) {
  const { width, maxWidth, top } = TOUCH.walkZone;
  return x < Math.min(window.innerWidth * width, maxWidth) && y > window.innerHeight * top;
}
