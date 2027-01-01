// Notices that every puzzle is done and then plays the steps from data/ending.js in order.
import { ENDING, PUZZLE_FLAGS } from '../data/ending.js';
import { getFlag } from './gameState.js';

export class EndingSequence {
  /**
   * @param {object} handlers
   * @param {() => void} handlers.onStart
   * @param {(step: object) => void} handlers.onStep called when a step's turn has come
   */
  constructor({ onStart, onStep }) {
    this.onStart = onStart;
    this.onStep = onStep;
    this.reset();
  }

  reset() {
    this.running = false;
    this.next = 0; // index of the coming step
    this.seconds = 0; // since the last step
  }

  /** Call once per frame while playing, so that it stops during a pause. */
  update(delta) {
    if (!this.running) {
      if (!PUZZLE_FLAGS.every(getFlag) || getFlag(ENDING.waitFor)) return;
      this.running = true;
      this.onStart();
    }
    const step = ENDING.steps[this.next];
    if (!step) return;
    this.seconds += delta;
    if (this.seconds < step.wait) return;
    this.seconds = 0;
    this.next++;
    this.onStep(step);
  }
}
