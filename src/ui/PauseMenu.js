// Pause dialog: resume, restart, or leave to the start screen.
import { element } from './dom.js';

export class PauseMenu {
  constructor(root, { onResume, onRestart, onQuit }) {
    this.wanted = false;

    // A native modal dialog keeps keyboard focus inside while it is open.
    this.element = element(`
      <dialog class="pause" aria-labelledby="pause-title">
        <h2 id="pause-title"><span lang="bn">বিরতি</span> Paused</h2>
        <p><span lang="bn">মশারা অপেক্ষা করছে।</span> The mosquitoes will wait.</p>
        <button type="button" class="button button--primary" data-resume><span lang="bn">চালিয়ে যাও</span> Resume</button>
        <button type="button" class="button" data-restart><span lang="bn">আবার শুরু</span> Restart</button>
        <button type="button" class="button" data-quit><span lang="bn">মেনুতে ফিরি</span> Main menu</button>
      </dialog>
    `);
    this.element.querySelector('[data-resume]').addEventListener('click', onResume);
    this.element.querySelector('[data-restart]').addEventListener('click', onRestart);
    this.element.querySelector('[data-quit]').addEventListener('click', onQuit);
    // Esc is handled by InputSystem; stop the dialog from also closing itself.
    this.element.addEventListener('cancel', (event) => event.preventDefault());
    // If the browser closes it anyway (such as Android's back gesture), carry on playing.
    // `close` fires late, so check that it was not our own hide().
    this.element.addEventListener('close', () => {
      if (this.wanted && !this.element.open) onResume();
    });
    root.append(this.element);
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
