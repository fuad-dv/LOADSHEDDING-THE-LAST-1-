// Big round button for the right thumb: the touch version of the E key.
// Only visible in touch mode (see main.css).
import { element } from './dom.js';
import { onPress } from './press.js';

export class ActionButton {
  constructor(root, { onPress: handler }) {
    this.element = element(`
      <button type="button" class="action-button">
        <span lang="bn" data-bn></span><span data-en></span>
      </button>
    `);
    this.bangla = this.element.querySelector('[data-bn]');
    this.english = this.element.querySelector('[data-en]');
    onPress(this.element, handler);
    root.append(this.element);
    this.setTarget(null);
  }

  /** @param {string | null} name such as 'ফোন · Phone'; null fades the button */
  setTarget(name) {
    const [bangla, english] = (name ?? 'ব্যবহার · Use').split(' · ');
    this.bangla.textContent = bangla;
    this.english.textContent = english;
    // Not `disabled`: the button must keep catching touches, or they would hit the room behind it.
    this.element.classList.toggle('is-idle', !name);
    this.element.setAttribute('aria-disabled', String(!name));
  }
}
