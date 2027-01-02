// Keypad for a code lock. Works with taps, clicks and the number keys.
import { Dialog } from './Dialog.js';
import { element } from './dom.js';
import { onPress } from './press.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0'];

export class LockDialog extends Dialog {
  /**
   * @param {object} handlers
   * @param {(id: string, code: string) => { title: string, detail: string } | null} handlers.onCode
   *   returns the message for a wrong code, or null if it was right
   */
  constructor(root, { onCode, onClose }) {
    super(root, `
      <h2 data-title></h2>
      <p class="lock__code" data-code aria-live="polite"></p>
      <p class="lock__text" data-text role="status"><strong lang="bn" data-text-bn></strong><span data-text-en></span></p>
      <div class="lock__keys" data-keys></div>
      <button type="button" class="button" data-close><span lang="bn">থাক, পরে</span> Close</button>
    `, { onClose });
    this.onCode = onCode;
    this.onClose = onClose;

    for (const key of KEYS) {
      const button = element('<button type="button" class="button lock__key"></button>');
      button.textContent = key === 'back' ? '⌫' : key;
      if (key === 'back') button.setAttribute('aria-label', 'মুছো / Delete');
      onPress(button, () => this.#press(key));
      this.find('keys').append(button);
    }
    this.element.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key === 'Backspace' ? 'back' : event.key;
      if (!KEYS.includes(key)) return;
      event.preventDefault(); // tells InputSystem that this digit is not for the inventory
      this.#press(key);
    });
  }

  open(id, lock) {
    this.id = id;
    this.length = lock.digits;
    this.find('title').textContent = lock.title;
    this.#setCode('');
    this.#setText(lock.hint, false);
    this.show();
  }

  #press(key) {
    this.#setCode(key === 'back' ? this.code.slice(0, -1) : this.code + key);
    if (this.code.length < this.length) return;

    const wrong = this.onCode(this.id, this.code);
    if (!wrong) {
      this.onClose();
      return;
    }
    this.#setCode('');
    this.#setText(wrong, true);
  }

  #setCode(code) {
    this.code = code;
    this.find('code').textContent = code.padEnd(this.length, '–');
  }

  #setText({ title, detail }, isError) {
    this.find('text-bn').textContent = title;
    this.find('text-en').textContent = detail;
    this.find('text').classList.toggle('is-danger', isError);
  }
}
