// In-game overlay: objective, status, interaction prompt and short messages.
import { CHARGING, OBJECTIVE } from '../data/puzzles.js';
import { element } from './dom.js';
import { InventoryBar } from './InventoryBar.js';
import { Joystick } from './Joystick.js';

const MESSAGE_SECONDS = 4;

export class HUD {
  constructor(root, { onPause, onSelectItem, onStick }) {
    this.element = element(`
      <div class="hud" hidden>
        <div class="objective" data-objective>
          <span class="objective__box" aria-hidden="true"></span>
          <span><strong lang="bn" data-objective-bn></strong><span data-objective-en></span></span>
        </div>
        <div class="hud__right">
          <span class="battery" data-battery hidden>
            <span class="battery__icon" aria-hidden="true"></span>
            <span class="visually-hidden">Phone battery</span><span data-battery-level></span>
          </span>
          <span class="status"><span lang="bn">কারেন্ট নাই</span> Power cut</span>
          <button type="button" class="pause-button" aria-label="বিরতি / Pause" title="Pause (Esc)"><span class="pause-button__icon" aria-hidden="true"></span><span class="pause-button__key" aria-hidden="true">Esc</span></button>
        </div>
        <p class="look-hint" data-look-hint hidden><span lang="bn">ক্লিক করে মাউস দিয়ে চারপাশ দেখো</span> Click to look around with the mouse</p>
        <span class="aim-dot" data-aim-dot aria-hidden="true" hidden></span>
        <div class="prompt" data-prompt hidden>
          <span class="prompt__name" data-prompt-name></span>
          <span class="prompt__action"><kbd>E</kbd> - Interact</span>
        </div>
        <div class="message" data-message role="status">
          <strong data-message-title></strong>
          <span data-message-detail></span>
        </div>
      </div>
    `);
    const find = (name) => this.element.querySelector(`[data-${name}]`);
    this.objective = find('objective');
    this.objectiveBn = find('objective-bn');
    this.objectiveEn = find('objective-en');
    this.battery = find('battery');
    this.batteryLevel = find('battery-level');
    this.prompt = find('prompt');
    this.promptName = find('prompt-name');
    this.lookHint = find('look-hint');
    this.aimDot = find('aim-dot');
    this.message = find('message');
    this.messageTitle = find('message-title');
    this.messageDetail = find('message-detail');
    this.pauseButton = this.element.querySelector('.pause-button');
    this.pauseButton.addEventListener('click', onPause);
    this.joystick = new Joystick(this.element, onStick);
    this.inventory = new InventoryBar(this.element, { onSelect: onSelectItem });
    root.append(this.element);
    this.reset();
  }

  show() {
    this.element.hidden = false;
  }

  hide() {
    this.joystick.release();
    this.element.hidden = true;
    this.#hideMessage();
  }

  reset() {
    this.#hideMessage();
  }

  /** Shows the objective, and the phone's battery once the player has the phone. */
  showProgress({ flags }) {
    const done = flags[OBJECTIVE.flag];
    const { title, detail } = done ? OBJECTIVE.after : OBJECTIVE.before;
    this.objective.classList.toggle('is-done', done);
    this.objectiveBn.textContent = title;
    this.objectiveEn.textContent = detail;
    this.battery.hidden = !flags.phoneFound;
    this.battery.classList.toggle('is-charging', flags[CHARGING.flag]);
  }

  showBattery(percent) {
    this.batteryLevel.textContent = `${Math.floor(percent)}%`;
    this.battery.style.setProperty('--level', `${Math.max(percent, 15)}%`); // 1% would be invisible
  }

  setPaused(paused) {
    this.element.classList.toggle('is-paused', paused);
    if (paused) this.joystick.release();
    if (!paused) this.pauseButton.blur(); // so Space or Enter cannot re-trigger it mid-game
  }

  /** Free cursor: explain how to control the camera. Captured: show where the player aims. */
  setMouseCaptured(captured) {
    this.lookHint.hidden = captured;
    this.aimDot.hidden = !captured;
    this.inventory.setMouseCaptured(captured);
  }

  /** @param {{ name: string } | null} item */
  setPrompt(item) {
    this.prompt.hidden = !item;
    if (item) this.promptName.textContent = item.name;
  }

  /** x and y are fractions of the window, 0 to 1. */
  movePrompt(x, y) {
    const left = Math.min(0.88, Math.max(0.12, x)) * window.innerWidth;
    const top = Math.min(window.innerHeight - 150, Math.max(150, y * window.innerHeight));
    this.prompt.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px) translate(-50%, calc(-100% - 22px))`;
  }

  get isMessageVisible() {
    return this.message.classList.contains('is-visible');
  }

  showMessage({ title, detail, kind = 'info' }) {
    clearTimeout(this.messageTimer);
    this.messageTitle.textContent = title;
    this.messageDetail.textContent = detail;
    this.message.classList.toggle('is-danger', kind === 'danger');
    this.message.classList.add('is-visible');
    this.messageTimer = setTimeout(() => this.#hideMessage(), MESSAGE_SECONDS * 1000);
  }

  dispose() {
    clearTimeout(this.messageTimer);
    this.inventory.dispose();
    this.element.remove();
  }

  #hideMessage() {
    clearTimeout(this.messageTimer);
    this.message.classList.remove('is-visible');
  }
}
