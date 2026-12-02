// Nova Harvest — every sound the game makes, synthesized live with
// WebAudio. No audio files, no network: oscillators and filtered noise,
// started only after the player's first gesture (browsers demand it).
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
    this.musicOn = false;
  }

  // Create the context on the first user gesture; safe to call repeatedly.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A single oscillator blip that slides from one pitch to another.
  tone({ from = 440, to = null, dur = 0.12, type = 'sine', gain = 0.2, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // A burst of white noise through a low-pass filter: whooshes and thuds.
  noise({ dur = 0.2, gain = 0.25, cutoff = 1200, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  // Pickup: pitch climbs with the combo, so a hot streak sounds hot.
  pickup(combo) {
    const step = Math.min(combo, 16);
    const base = 520 * Math.pow(1.059463, step);
    this.tone({ from: base, to: base * 1.5, dur: 0.1, type: 'sine', gain: 0.22 });
    this.tone({ from: base * 2, dur: 0.06, type: 'triangle', gain: 0.08 });
  }

  // Ember spore: a brighter, richer chime.
  ember(combo) {
    const base = 660 * Math.pow(1.059463, Math.min(combo, 16));
    this.tone({ from: base, to: base * 1.5, dur: 0.14, type: 'sine', gain: 0.22 });
    this.tone({ from: base * 1.5, to: base * 2, dur: 0.16, type: 'triangle', gain: 0.12, delay: 0.05 });
  }

  dash() {
    this.noise({ dur: 0.18, gain: 0.18, cutoff: 2600 });
    this.tone({ from: 300, to: 720, dur: 0.14, type: 'sawtooth', gain: 0.05 });
  }

  hit() {
    this.tone({ from: 160, to: 40, dur: 0.35, type: 'square', gain: 0.3 });
    this.noise({ dur: 0.3, gain: 0.3, cutoff: 500 });
  }

  waveClear(wave) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone({ from: f, dur: 0.16, type: 'triangle', gain: 0.16, delay: i * 0.09 }));
    void wave;
  }

  gameOver() {
    const notes = [392, 311.13, 261.63, 196];
    notes.forEach((f, i) => this.tone({ from: f, dur: 0.3, type: 'triangle', gain: 0.18, delay: i * 0.16 }));
  }

  start() {
    this.tone({ from: 440, to: 880, dur: 0.2, type: 'triangle', gain: 0.18 });
  }

  // The music bed: a slow bass pulse with a sparse pentatonic pluck,
  // scheduled from the game loop so it stays in time with play.
  updateMusic(dt, playing) {
    if (!this.ctx || this.muted) return;
    if (!playing) {
      this.musicOn = false;
      return;
    }
    this.musicOn = true;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.46;
    const bass = [55, 55, 65.41, 49][this.musicStep % 4];
    this.tone({ from: bass, dur: 0.4, type: 'sine', gain: 0.1 });
    const penta = [220, 261.63, 293.66, 329.63, 392];
    if (this.musicStep % 2 === 0) {
      const note = penta[(this.musicStep * 7 + 3) % penta.length];
      this.tone({ from: note, dur: 0.22, type: 'triangle', gain: 0.045 });
    }
    this.musicStep++;
  }
}
