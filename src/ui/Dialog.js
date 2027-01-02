// Base for windows that open over the running game (keypad, close-up picture).
import { element } from './dom.js';
import { onPress } from './press.js';

export class Dialog {
  /** `html` is the content of the window. Any element with `data-close` closes it. */
  constructor(root, html, { onClose }) {
    this.wanted = false;
    // A native modal dialog keeps keyboard focus inside and blocks taps on the room.
    this.element = element(`<dialog class="dialog">${html}</dialog>`);
    onPress(this.element.querySelector('[data-close]'), onClose);
    // Esc is handled by InputSystem; stop the dialog from also closing itself.
    this.element.addEventListener('cancel', (event) => event.preventDefault());
    // The browser may still close it, such as with Android's back gesture.
    this.element.addEventListener('close', () => {
      if (this.wanted && !this.element.open) onClose();
    });
    root.append(this.element);
  }

  find(name) {
    return this.element.querySelector(`[data-${name}]`);
  }

  show() {
    this.wanted = true;
    if (!this.element.open) this.element.showModal();
  }

  hide() {
    this.wanted = false;
    if (this.element.open) this.element.close();
  }

  dispose() {
    this.element.remove();
  }
}
