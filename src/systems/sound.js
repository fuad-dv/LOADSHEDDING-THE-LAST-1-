// Sounds made in code with the Web Audio API, so there are no audio files to download.
export class Sound {
  /** Call from a tap or click: browsers keep audio silent until the player touches something. */
  start() {
    if (!this.context) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return; // very old browser: play without sound
      this.context = new Context();
      this.#createBuzz();
    }
    this.context.resume().catch(() => {});
  }

  pause() {
    this.context?.suspend().catch(() => {});
  }

  play(name) {
    if (!this.context) return;
    if (name === 'breeze') this.#breeze();
    if (name === 'switch') this.#switch();
  }

  /** @param {number} volume 0 to 1 */
  setBuzz(volume) {
    // Glides to the new value: sudden jumps in volume make a click.
    this.buzz?.gain.setTargetAtTime(volume * 0.035, this.context.currentTime, 0.1);
  }

  dispose() {
    this.context?.close();
  }

  // Two slightly different high tones, wavering, sound like mosquitoes near your ear.
  #createBuzz() {
    const { context } = this;
    this.buzz = context.createGain();
    this.buzz.gain.value = 0;
    this.buzz.connect(context.destination);
    for (const [frequency, waver] of [[540, 3.1], [607, 4.7]]) {
      const tone = context.createOscillator();
      tone.type = 'sawtooth';
      tone.frequency.value = frequency;
      const wobble = context.createOscillator();
      wobble.frequency.value = waver;
      const depth = context.createGain();
      depth.gain.value = 35; // hertz up and down
      wobble.connect(depth).connect(tone.frequency);
      tone.connect(this.buzz);
      tone.start();
      wobble.start();
    }
  }

  // A wall switch: two very short knocks, "cli-ck".
  #switch() {
    const { context } = this;
    for (const [delay, frequency] of [[0, 1900], [0.045, 1100]]) {
      const start = context.currentTime + delay;
      const knock = context.createOscillator();
      knock.type = 'square';
      knock.frequency.setValueAtTime(frequency, start);
      knock.frequency.exponentialRampToValueAtTime(120, start + 0.03);
      const volume = context.createGain();
      volume.gain.setValueAtTime(0.22, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.04);
      knock.connect(volume).connect(context.destination);
      knock.start(start);
      knock.stop(start + 0.05);
    }
  }

  // Wind is random noise with the high tones filtered out, swelling and fading.
  #breeze() {
    const { context } = this;
    const seconds = 4;
    const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const noise = context.createBufferSource();
    noise.buffer = buffer;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    const now = context.currentTime;
    filter.frequency.setValueAtTime(200, now);
    filter.frequency.linearRampToValueAtTime(900, now + 1.2);
    filter.frequency.linearRampToValueAtTime(250, now + seconds);

    const volume = context.createGain();
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.25, now + 1);
    volume.gain.linearRampToValueAtTime(0, now + seconds);
    noise.connect(filter).connect(volume).connect(context.destination);
    noise.start();
  }
}
