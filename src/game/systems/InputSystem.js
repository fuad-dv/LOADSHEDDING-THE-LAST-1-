// Turns keyboard, mouse and touch events into game intent. Uses `event.code` (physical key), so
// WASD keeps working while a Bangla layout such as Bijoy or Avro is switched on.
import { isTouch } from '../../ui/touchMode.js';
import { CAMERA } from '../config.js';
import { TouchControls } from './TouchControls.js';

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

const ACTION_KEYS = { KeyE: 'interact', Escape: 'pause', KeyP: 'pause', KeyQ: 'cursor' };

export class InputSystem {
  /**
   * @param {HTMLElement} surface element that captures the mouse
   * `onNumber` gets the number of a pressed digit key, 1 to 9.
   * @param {{ onAction: (action: 'interact' | 'pause' | 'cursor') => void, onNumber: (number: number) => void, onCaptureChange: (captured: boolean) => void, onStick: (stick: object | null) => void }} handlers
   */
  constructor(surface, { onAction, onNumber, onCaptureChange, onStick }) {
    this.surface = surface;
    this.onAction = onAction;
    this.onNumber = onNumber;
    this.onCaptureChange = onCaptureChange;
    this.lookX = 0; // radians to turn since the last frame
    this.lookY = 0;
    this.enabled = false; // movement only counts while playing
    this.held = new Set();
    this.listeners = new AbortController();

    const { signal } = this.listeners;
    const onLook = (x, y) => {
      this.lookX += x;
      this.lookY += y;
    };
    this.touch = new TouchControls(surface, { onLook, onStick }, signal);
    window.addEventListener('keydown', (event) => this.#onKeyDown(event), { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.held.clear(), { signal });
    window.addEventListener('mousemove', (event) => this.#onMouseMove(event), { signal });
    // Only a real mouse: a finger tap must not capture the pointer.
    surface.addEventListener('pointerdown', (event) => event.pointerType === 'mouse' && this.captureMouse(), { signal });
    surface.addEventListener('contextmenu', (event) => event.preventDefault(), { signal }); // long press
    document.addEventListener('pointerlockchange', () => this.onCaptureChange(this.mouseCaptured), { signal });
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.held.clear();
    this.lookX = this.lookY = 0;
    this.touch.setEnabled(enabled);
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

  /** Writes how far to turn since the last call into `target`, in radians. */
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
    target.x += this.touch.move.x;
    target.y += this.touch.move.y;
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
    this.lookX += Math.max(-200, Math.min(200, event.movementX)) * CAMERA.sensitivity;
    this.lookY += Math.max(-200, Math.min(200, event.movementY)) * CAMERA.sensitivity;
  }

  #onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return; // leave browser shortcuts alone

    if (this.enabled && event.code in MOVE_KEYS) {
      this.held.add(event.code);
      event.preventDefault();
      return;
    }
    // `defaultPrevented`: the keypad already used this digit, and may have closed because of it.
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code);
    if (digit && !event.repeat && !event.defaultPrevented) this.onNumber(Number(digit[1]));
    const action = ACTION_KEYS[event.code];
    if (action && !event.repeat) this.onAction(action);
  }
}
