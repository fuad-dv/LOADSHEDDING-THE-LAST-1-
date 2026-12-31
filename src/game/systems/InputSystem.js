// Turns keyboard and mouse events into game intent. Uses `event.code` (physical key), so
// WASD keeps working while a Bangla layout such as Bijoy or Avro is switched on.
import { isTouch } from '../../ui/touchMode.js';

const MOVE_KEYS = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const TOUCH_LOOK_SPEED = 2; // a finger has less room to travel than a mouse

const ACTION_KEYS = { KeyE: 'interact', Escape: 'pause', KeyP: 'pause', KeyQ: 'cursor' };

export class InputSystem {
  /**
   * @param {HTMLElement} surface element that captures the mouse
   * @param {{ onAction: (action: 'interact' | 'pause' | 'cursor') => void, onCaptureChange: (captured: boolean) => void }} handlers
   */
  constructor(surface, { onAction, onCaptureChange }) {
    this.surface = surface;
    this.onAction = onAction;
    this.onCaptureChange = onCaptureChange;
    this.lookX = 0;
    this.lookY = 0;
    this.finger = null; // { id, x, y } of the finger that turns the camera
    this.stick = { x: 0, y: 0 }; // on-screen joystick
    this.enabled = false; // movement only counts while playing
    this.held = new Set();
    this.listeners = new AbortController();

    const { signal } = this.listeners;
    window.addEventListener('keydown', (event) => this.#onKeyDown(event), { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.held.clear(), { signal });
    window.addEventListener('mousemove', (event) => this.#onMouseMove(event), { signal });
    // Only a real mouse: a finger tap must not capture the pointer.
    surface.addEventListener('pointerdown', (event) => event.pointerType === 'mouse' && this.captureMouse(), { signal });
    // Dragging a finger turns the camera. PointerPicker treats short presses as taps.
    surface.addEventListener('pointerdown', (event) => this.#onTouch(event), { signal });
    surface.addEventListener('pointermove', (event) => this.#onTouch(event), { signal });
    surface.addEventListener('pointerup', (event) => this.#onTouch(event), { signal });
    surface.addEventListener('pointercancel', (event) => this.#onTouch(event), { signal });
    surface.addEventListener('contextmenu', (event) => event.preventDefault(), { signal }); // long press
    document.addEventListener('pointerlockchange', () => this.onCaptureChange(this.mouseCaptured), { signal });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.held.clear();
    this.lookX = this.lookY = 0;
    this.finger = null;
  }

  /** Called by the on-screen joystick: x is right, y is up, both -1 to 1. */
  setStick(x, y) {
    this.stick.x = x;
    this.stick.y = y;
  }

  get mouseCaptured() {
    return document.pointerLockElement === this.surface;
  }

  /** Hides the cursor and gives the camera unlimited mouse travel. Needs a recent click or key press. */
  async captureMouse() {
    // Never with a finger: on a phone a captured pointer can swallow every touch.
    if (!this.enabled || this.mouseCaptured || isTouch()) return;
    try {
      await this.surface.requestPointerLock();
    } catch {
      // Browsers refuse for about a second after Esc. Dragging still turns the
      // camera meanwhile, and the next click tries again.
    }
  }

  releaseMouse() {
    if (this.mouseCaptured) document.exitPointerLock();
  }

  /** Writes mouse travel since the last call into `target`, in pixels. */
  readLook(target) {
    target.set(this.lookX, this.lookY);
    this.lookX = this.lookY = 0;
    return target;
  }

  /** Writes screen-relative movement into `target`: x is right, y is up. Length never exceeds 1. */
  readMovement(target) {
    target.set(0, 0);
    if (!this.enabled) return target;
    for (const code of this.held) {
      target.x += MOVE_KEYS[code][0];
      target.y += MOVE_KEYS[code][1];
    }
    target.x = Math.sign(target.x); // W and Up together must not double the speed
    target.y = Math.sign(target.y);
    target.x += this.stick.x;
    target.y += this.stick.y;
    return target.lengthSq() > 1 ? target.normalize() : target;
  }

  dispose() {
    this.releaseMouse();
    this.listeners.abort();
    this.held.clear();
  }

  #onMouseMove(event) {
    const dragging = event.buttons === 1 && event.target === this.surface;
    if (!this.enabled || !(this.mouseCaptured || dragging)) return;
    // Some Windows drivers report one huge jump now and then; do not spin the room.
    this.lookX += Math.max(-200, Math.min(200, event.movementX));
    this.lookY += Math.max(-200, Math.min(200, event.movementY));
  }

  #onTouch(event) {
    if (event.pointerType !== 'touch') return;
    const { pointerId: id, clientX: x, clientY: y } = event;
    if (event.type === 'pointerdown') {
      this.finger ??= { id, x, y };
      return;
    }
    // Compare ids: another finger may be on the joystick at the same time.
    if (this.finger?.id !== id) return;
    if (event.type !== 'pointermove') {
      this.finger = null;
      return;
    }
    if (this.enabled) {
      // Minus: the room follows the finger, as if you were pushing the picture.
      this.lookX -= (x - this.finger.x) * TOUCH_LOOK_SPEED;
      this.lookY -= (y - this.finger.y) * TOUCH_LOOK_SPEED;
    }
    this.finger = { id, x, y };
  }

  #onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // leave browser shortcuts alone

    if (this.enabled && event.code in MOVE_KEYS) {
      this.held.add(event.code);
      event.preventDefault();
      return;
    }
    const action = ACTION_KEYS[event.code];
    if (action && !event.repeat) this.onAction(action);
  }
}
