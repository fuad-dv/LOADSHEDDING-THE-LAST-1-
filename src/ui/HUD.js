// In-game overlay: objective, status, interaction prompt and short messages.
import { POWER_STATUS } from '../data/ending.js';
import { CHARGING, OBJECTIVE } from '../data/puzzles.js';
import { ActionButton } from './ActionButton.js';
import { element } from './dom.js';
import { InventoryBar } from './InventoryBar.js';
import { Joystick } from './Joystick.js';
import { onPress } from './press.js';

// How long a message stays: long enough to read it, and not longer.
const MESSAGE_SECONDS = { base: 1, perLetter: 0.02, min: 1.6, max: 2.8 };

export class HUD {
  constructor(root, { onPause, onSelectItem, onUse }) {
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
          <span class="status" data-status><span lang="bn" data-status-bn></span><span data-status-en></span></span>
          <button type="button" class="pause-button" aria-label="বিরতি / Pause" title="Pause (Esc)"><span class="pause-button__icon" aria-hidden="true"></span><span class="pause-button__key" aria-hidden="true">Esc</span></button>
        </div>
        <p class="look-hint" data-look-hint hidden><span lang="bn">ক্লিক করে মাউস দিয়ে চারপাশ দেখো</span> Click to look around with the mouse</p>
        <span class="crosshair" data-crosshair aria-hidden="true"></span>
        <div class="prompt" data-prompt hidden>
          <kbd class="prompt__action">E</kbd><span data-prompt-name></span>
        </div>
        <div class="bubble" data-bubble role="status" hidden>
          <span class="bubble__speaker" data-bubble-speaker></span>
          <strong lang="bn" data-bubble-bn></strong>
          <span data-bubble-en></span>
        </div>
        <p class="subtitle" data-subtitle role="status" hidden><span lang="bn" data-subtitle-bn></span> <span data-subtitle-en></span></p>
        <p class="hint" data-hint-line role="status"><span lang="bn" data-hint-bn></span> <span data-hint-en></span></p>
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
    this.status = find('status');
    this.statusBn = find('status-bn');
    this.statusEn = find('status-en');
    this.bubble = find('bubble');
    this.bubbleSpeaker = find('bubble-speaker');
    this.bubbleBn = find('bubble-bn');
    this.bubbleEn = find('bubble-en');
    this.subtitle = find('subtitle');
    this.subtitleBn = find('subtitle-bn');
    this.subtitleEn = find('subtitle-en');
    this.battery = find('battery');
    this.batteryLevel = find('battery-level');
    this.prompt = find('prompt');
    this.promptName = find('prompt-name');
    this.lookHint = find('look-hint');
    this.crosshair = find('crosshair');
    this.hint = find('hint-line');
    this.hintBn = find('hint-bn');
    this.hintEn = find('hint-en');
    this.message = find('message');
    this.messageTitle = find('message-title');
    this.messageDetail = find('message-detail');
    this.pauseButton = this.element.querySelector('.pause-button');
    onPress(this.pauseButton, onPause);
    this.joystick = new Joystick(this.element);
    this.inventory = new InventoryBar(this.element, { onSelect: onSelectItem });
    this.actionButton = new ActionButton(this.element, { onPress: onUse });
    root.append(this.element);
    this.reset();
  }

  show() {
    this.element.hidden = false;
  }

  hide() {
    this.element.hidden = true;
    this.#hideMessage();
  }

  reset() {
    this.#hideMessage();
    this.hideBubble();
    this.subtitle.hidden = true;
    this.crosshair.hidden = false;
  }

  /** Film-style text without a box. Stays until the next round. */
  showSubtitle({ title, detail }) {
    this.#hideMessage();
    this.subtitleBn.textContent = title;
    this.subtitleEn.textContent = detail;
    this.subtitle.hidden = false;
  }

  /** Someone speaks from outside the room. Stays until hideBubble(). */
  showBubble({ speaker, title, detail }) {
    this.#hideMessage();
    this.bubbleSpeaker.textContent = speaker;
    this.bubbleBn.textContent = title;
    this.bubbleEn.textContent = detail;
    this.bubble.hidden = false;
  }

  hideBubble() {
    this.bubble.hidden = true;
  }

  /** Shows the objective, and the phone's battery once the player has the phone. */
  showProgress({ flags }) {
    const done = flags[OBJECTIVE.flag];
    const { title, detail } = done ? OBJECTIVE.after : OBJECTIVE.before;
    this.objective.classList.toggle('is-done', done);
    this.objectiveBn.textContent = title;
    this.objectiveEn.textContent = detail;
    const status = flags.powerBack ? POWER_STATUS.on : POWER_STATUS.off;
    this.status.classList.toggle('is-on', flags.powerBack);
    this.statusBn.textContent = status.title;
    this.statusEn.textContent = status.detail;
    this.battery.hidden = !flags.phoneFound;
    this.battery.classList.toggle('is-charging', flags[CHARGING.flag]);
  }

  showBattery(percent) {
    const text = `${Math.floor(percent)}%`;
    if (text === this.batteryLevel.textContent) return; // called every frame while charging
    this.batteryLevel.textContent = text;
    this.battery.style.setProperty('--level', `${Math.max(percent, 15)}%`); // 1% would be invisible
  }

  setPaused(paused) {
    this.element.classList.toggle('is-paused', paused);
    if (!paused) this.pauseButton.blur(); // so Space or Enter cannot re-trigger it mid-game
  }

  /** Free cursor: explain how to control the camera. */
  setMouseCaptured(captured) {
    this.lookHint.hidden = captured;
    this.inventory.setMouseCaptured(captured);
  }

  /** @param {string | null} name of the object that the player would use now */
  setTarget(name) {
    this.crosshair.classList.toggle('has-target', Boolean(name));
    this.prompt.hidden = !name;
    if (name) this.promptName.textContent = name;
    this.actionButton.setTarget(name);
  }

  /** Draws the walking stick; null puts it back in its resting place. */
  showStick(stick) {
    this.joystick.show(stick);
  }

  /** The small line at the very bottom; null fades it out. */
  showHint(hint) {
    this.hint.classList.toggle('is-visible', hint !== null);
    if (!hint) return; // keep the text while it fades
    this.hintBn.textContent = hint.title;
    this.hintEn.textContent = hint.detail;
  }

  /** For the ending, when nothing can be used any more. It is back in the next round. */
  hideCrosshair() {
    this.crosshair.hidden = true;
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
    const { base, perLetter, min, max } = MESSAGE_SECONDS;
    const seconds = Math.min(max, Math.max(min, base + (title.length + detail.length) * perLetter));
    this.messageTimer = setTimeout(() => this.#hideMessage(), seconds * 1000);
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
