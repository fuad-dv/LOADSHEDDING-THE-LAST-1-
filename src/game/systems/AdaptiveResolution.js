// Watches the real frame rate. If the device cannot keep up, the picture is drawn with
// fewer pixels: slightly softer, but smooth. It never goes back up, to avoid flickering.
// When even the fewest pixels are too slow, it says so once.
const CHECK_SECONDS = 1.5;
const GOOD_FPS = 48;
const STEP = 0.85;
const WARM_UP_SECONDS = 2; // loading and compiling are slow anywhere, so ignore the start

export class AdaptiveResolution {
  /**
   * @param {{ start: number, min: number }} ratios pixels drawn per screen pixel
   * @param {(ratio: number) => void} onChange
   * @param {() => void} onStillSlow
   */
  constructor({ start, min }, onChange, onStillSlow) {
    this.ratio = start;
    this.min = Math.min(min, start);
    this.onChange = onChange;
    this.onStillSlow = onStillSlow;
    this.finished = false; // nothing left to lower
    this.restart();
  }

  /** Call when the loop starts again, so that a pause does not count as a slow frame. */
  restart() {
    this.warmUp = WARM_UP_SECONDS;
    this.seconds = 0;
    this.frames = 0;
  }

  /** @param {number} seconds since the previous frame, not clamped */
  update(seconds) {
    if (this.finished) return;
    if (this.warmUp > 0) {
      this.warmUp -= seconds;
      return;
    }
    this.seconds += seconds;
    this.frames++;
    if (this.seconds < CHECK_SECONDS) return;
    const fps = this.frames / this.seconds;
    this.seconds = 0;
    this.frames = 0;
    if (fps >= GOOD_FPS) return;
    if (this.ratio <= this.min) {
      this.finished = true;
      this.onStillSlow();
      return;
    }
    this.ratio = Math.max(this.min, this.ratio * STEP);
    this.onChange(this.ratio);
  }
}
