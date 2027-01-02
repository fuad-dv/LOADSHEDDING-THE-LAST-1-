// Draws the walking stick. TouchControls.js decides where it is and what it does.
// Only visible in touch mode (see main.css).
import { element } from './dom.js';

export class Joystick {
  constructor(root) {
    this.element = element('<div class="joystick" aria-hidden="true"><span class="joystick__knob"></span></div>');
    this.knob = this.element.firstElementChild;
    root.append(this.element);
  }

  /** @param {{ baseX: number, baseY: number, knobX: number, knobY: number } | null} stick pixels; null = back to its resting place */
  show(stick) {
    this.element.classList.toggle('is-active', stick !== null);
    this.element.style.left = stick ? `${stick.baseX}px` : ''; // '' = use the stylesheet again
    this.element.style.top = stick ? `${stick.baseY}px` : '';
    this.knob.style.transform = stick ? `translate(${stick.knobX}px, ${stick.knobY}px)` : '';
  }
}
