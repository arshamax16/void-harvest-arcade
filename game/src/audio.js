// VOID HARVEST — all sound is synthesized with WebAudio. No audio files,
// no network: every zap, boom and chime is built from oscillators and a
// generated noise buffer at run time.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  // The AudioContext must be created from a user gesture; call from the
  // first click / keypress and it stays warm for the whole session.
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.context = new Ctor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.32;
    this.master.connect(this.context.destination);
    const len = this.context.sampleRate;
    this.noiseBuffer = this.context.createBuffer(1, len, this.context.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  blip(freqFrom, freqTo, seconds, type, volume, when = 0) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume, filterFreq, when = 0) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const src = this.context.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreq * 0.25), t0 + seconds);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
    src.stop(t0 + seconds + 0.02);
  }

  shoot() {
    this.blip(880, 220, 0.09, 'square', 0.12);
  }

  explode(big) {
    this.noise(big ? 0.55 : 0.3, big ? 0.5 : 0.32, big ? 900 : 1400);
    this.blip(big ? 160 : 220, 40, big ? 0.5 : 0.3, 'sawtooth', 0.25);
  }

  pickup(step) {
    const base = 520 + step * 40;
    this.blip(base, base * 1.5, 0.1, 'sine', 0.16);
    this.blip(base * 1.5, base * 2, 0.12, 'sine', 0.12, 0.06);
  }

  graze() {
    this.blip(1560, 2100, 0.07, 'sine', 0.1);
  }

  powerup() {
    this.blip(392, 392, 0.12, 'triangle', 0.18);
    this.blip(523, 523, 0.12, 'triangle', 0.18, 0.09);
    this.blip(659, 784, 0.2, 'triangle', 0.18, 0.18);
  }

  shieldHit() {
    this.blip(300, 90, 0.25, 'sawtooth', 0.3);
    this.noise(0.2, 0.25, 2000);
  }

  shipLost() {
    this.noise(0.8, 0.5, 700);
    this.blip(220, 30, 0.8, 'sawtooth', 0.3);
  }

  waveHorn() {
    this.blip(196, 392, 0.5, 'sawtooth', 0.14);
    this.blip(294, 588, 0.5, 'sawtooth', 0.1, 0.05);
  }

  gameOver() {
    this.blip(392, 392, 0.25, 'triangle', 0.2);
    this.blip(311, 311, 0.25, 'triangle', 0.2, 0.25);
    this.blip(233, 180, 0.6, 'triangle', 0.2, 0.5);
  }

  click() {
    this.blip(700, 900, 0.05, 'sine', 0.12);
  }
}
