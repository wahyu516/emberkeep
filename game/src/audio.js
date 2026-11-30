// Emberkeep — all sound is synthesized with WebAudio oscillators.
// No audio files are shipped; every effect is a few lines of envelope
// shaping, and the context is created lazily on the first input so the
// page never complains about autoplay.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Call from any user gesture; safe to call repeatedly.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.ctx.destination);
  }

  // One oscillator note with a quick attack and an exponential fade.
  tone(freq, dur, type = 'sine', vol = 1, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  chop() {
    this.tone(190, 0.08, 'triangle', 0.9, 90);
    this.tone(90, 0.06, 'square', 0.35, 60);
  }
  pickup() {
    this.tone(660, 0.09, 'sine', 0.8);
    this.tone(990, 0.12, 'sine', 0.7, null, 0.07);
  }
  craft() {
    this.tone(392, 0.12, 'triangle', 0.8);
    this.tone(523, 0.12, 'triangle', 0.8, null, 0.09);
    this.tone(659, 0.2, 'triangle', 0.8, null, 0.18);
  }
  denied() {
    this.tone(160, 0.16, 'square', 0.5, 110);
  }
  eat() {
    this.tone(420, 0.07, 'sine', 0.7, 300);
    this.tone(520, 0.07, 'sine', 0.6, 360, 0.09);
  }
  hurt() {
    this.tone(220, 0.22, 'sawtooth', 0.8, 70);
  }
  swing() {
    this.tone(500, 0.12, 'sine', 0.4, 180);
  }
  wolfDie() {
    this.tone(300, 0.35, 'sawtooth', 0.6, 60);
  }
  howl() {
    // A lone wolf howl: a slow rising then falling sine.
    this.tone(620, 0.9, 'sine', 0.5, 880);
    this.tone(880, 0.7, 'sine', 0.35, 540, 0.55);
  }
  dawn() {
    [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.6, null, i * 0.12));
  }
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.7, null, i * 0.14));
  }
  lose() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.6, null, i * 0.16));
  }
}
