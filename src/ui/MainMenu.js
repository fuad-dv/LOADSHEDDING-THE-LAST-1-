// Start screen, shown over the live 3D bedroom.
import { version } from '../../package.json';
import { createCreditsPanel } from './CreditsPanel.js';
import { element } from './dom.js';

export class MainMenu {
  constructor(root, { onStart }) {
    this.element = element(`
      <section class="menu" hidden aria-labelledby="game-title">
        <div class="menu__panel">
          <h1 id="game-title" class="title">
            <span class="title__main">LOADSHEDDING:</span>
            <span class="title__sub">THE LAST <span class="title__battery">1%</span></span>
          </h1>
          <p class="tagline" lang="bn">বিদ্যুৎ নাই, চার্জ নাই, শান্তি নাই!</p>
          <button type="button" class="button button--primary" data-start>
            <span lang="bn">খেলা শুরু</span> Start game
          </button>
          <ul class="controls" aria-label="Controls">
            <li><span class="keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> <span lang="bn">হাঁটো</span> Move</li>
            <li><span class="keys"><kbd>Mouse</kbd></span> <span lang="bn">চারপাশ দেখো</span> Look around</li>
            <li><span class="keys"><kbd>E</kbd></span> <span lang="bn">ব্যবহার করো</span> Interact</li>
            <li><span class="keys"><kbd>1</kbd>–<kbd>9</kbd></span> <span lang="bn">জিনিস বাছো</span> Pick an item</li>
            <li><span class="keys"><kbd>Q</kbd></span> <span lang="bn">মাউস ছাড়ো</span> Free the mouse</li>
            <li><span class="keys"><kbd>Esc</kbd></span> <span lang="bn">বিরতি</span> Pause</li>
          </ul>
          <p class="touch-note"><span lang="bn">নিচে বাঁ কোণে আঙুল টেনে হাঁটো, বাকি স্ক্রিনে টেনে চারপাশ দেখো, জিনিসে ট্যাপ করো বা গোল বোতাম চাপো।</span> Drag in the bottom left corner to walk, anywhere else to look around. Tap things, or press the round button.</p>
        </div>
      </section>
    `);
    const credits = createCreditsPanel();
    const versionText = element('<p class="version"></p>');
    versionText.textContent = `v${version}`;
    credits.append(versionText);
    this.element.querySelector('.menu__panel').append(credits);
    this.startButton = this.element.querySelector('[data-start]');
    this.startButton.addEventListener('click', onStart);
    root.append(this.element);
  }

  show() {
    this.element.hidden = false;
    this.startButton.focus({ preventScroll: true });
  }

  hide() {
    this.element.hidden = true;
  }

  dispose() {
    this.element.remove();
  }
}
