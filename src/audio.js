export class Audio {
  constructor() { this.ctx = null; this.muted = false; }

  _ensure() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) this.ctx = new C();
    }
    return this.ctx;
  }

  setMuted(b) { this.muted = b; }

  blip(type) {
    if (this.muted) return;
    const ctx = this._ensure(); if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    const now = ctx.currentTime;
    const freq = type === 'win' ? 660 : type === 'levelup' ? 520 : 320;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(freq * (type === 'swallow' ? 0.6 : 1.6), now + 0.12);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    o.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.2);
  }
}
