// Shows a hint when the player makes no progress for a while. The texts are in data/hints.js.
import { HINT_STAGES, HINT_TIMES } from '../data/hints.js';
import { gameState } from './gameState.js';

export class HintSystem {
  /**
   * @param {object} handlers
   * @param {(hint: { title: string, detail: string } | null) => void} handlers.show null hides the hint
   * @param {() => boolean} handlers.isMessageVisible
   */
  constructor({ show, isMessageVisible }) {
    this.show = show;
    this.isMessageVisible = isMessageVisible;
    this.shown = null; // the hint on the screen now
    this.reset();
  }

  /** Start again at the vague hint. */
  reset() {
    this.hide();
    this.progress = ''; // the flags at the last look; a change means progress
    this.index = 0;
    this.seconds = 0; // in this part: waiting, or showing a hint
    this.showing = false;
    this.wait = HINT_TIMES.first;
  }

  /** Takes the hint off the screen. The next update() brings it back for the time it has left. */
  hide() {
    this.#display(null);
  }

  /** Call once per frame while the player can play. `delta` is in seconds. */
  update(delta) {
    const progress = JSON.stringify(gameState.flags);
    if (progress !== this.progress) {
      this.reset();
      this.progress = progress;
    }
    const stage = findStage();
    // The clock stands still during messages, so nobody misses a hint while reading.
    if (!stage || this.isMessageVisible()) {
      this.hide();
      return;
    }
    this.seconds += delta;
    if (this.seconds >= (this.showing ? HINT_TIMES.visible : this.wait)) this.#next(stage);
    this.#display(this.showing ? stage.hints[this.index] : null);
  }

  /** From waiting to showing, or the other way round. */
  #next(stage) {
    this.seconds = 0;
    if (this.showing) {
      this.index = Math.min(this.index + 1, stage.hints.length - 1);
      this.wait = HINT_TIMES.next;
    }
    this.showing = !this.showing;
  }

  #display(hint) {
    if (hint === this.shown) return;
    this.shown = hint;
    this.show(hint);
  }
}

function findStage() {
  const { flags } = gameState;
  return HINT_STAGES.find(({ until, needs = [] }) => !flags[until] && needs.every((flag) => flags[flag]));
}
