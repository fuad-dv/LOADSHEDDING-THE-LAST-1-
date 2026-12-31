// Shows a picture from the room, such as the exam routine, large enough to read.
import { Dialog } from './Dialog.js';

export class CloseUpDialog extends Dialog {
  constructor(root, { onClose }) {
    super(root, `
      <h2 data-title></h2>
      <div class="close-up" data-picture></div>
      <button type="button" class="button button--primary" data-close><span lang="bn">দেখা শেষ</span> Close</button>
    `, { onClose });
  }

  /** @param {HTMLCanvasElement} picture the same canvas the 3D object uses as its texture */
  open({ title, description }, picture) {
    picture.setAttribute('role', 'img');
    picture.setAttribute('aria-label', description);
    this.find('title').textContent = title;
    this.find('picture').replaceChildren(picture);
    this.show();
  }
}
