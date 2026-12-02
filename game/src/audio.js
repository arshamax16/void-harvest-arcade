// Synthesized WebAudio sound effects — no audio files, everything is
// generated in code. A tiny helper builds one-shot blips and sweeps.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      } catch (e) { /* audio unavailable: stay silent */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, low) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = low || 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(this.master);
    src.start(t);
  }

  shoot() { this.blip(720, 0.09, 'square', 0.16, 240); }
  shard() { this.blip(1180 + Math.random() * 320, 0.08, 'sine', 0.3, 1760); }
  fracture() { this.noise(0.22, 0.5, 1400); this.blip(190, 0.18, 'sawtooth', 0.3, 60); }
  chainLink() { this.blip(660, 0.1, 'sine', 0.35, 990); this.blip(990, 0.12, 'sine', 0.25, 1480); }
  rush() {
    this.noise(0.5, 0.6, 2400);
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'triangle', 0.4), i * 70);
    });
  }
  hit() { this.noise(0.3, 0.7, 700); this.blip(140, 0.3, 'sawtooth', 0.5, 40); }
  droneDown() { this.blip(420, 0.14, 'square', 0.3, 90); }
  cell() { this.blip(880, 0.1, 'triangle', 0.35, 1320); }
  wave() { this.blip(392, 0.14, 'triangle', 0.3, 587); this.blip(587, 0.18, 'triangle', 0.3, 784); }
  over() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => this.blip(f, 0.3, 'sawtooth', 0.3), i * 160)); }
}
