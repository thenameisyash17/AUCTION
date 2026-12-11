class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playBid(isHuman = false) {
    if (isHuman) {
      this.playTone(587.33, 0.09, 'triangle', 0.1, 0);
      this.playTone(880.0, 0.14, 'triangle', 0.11, 0.06);
    } else {
      this.playTone(440, 0.08, 'sine', 0.07, 0);
      this.playTone(554.37, 0.11, 'sine', 0.07, 0.05);
    }
  }

  playTick(urgent = false) {
    this.playTone(urgent ? 980 : 660, urgent ? 0.07 : 0.04, 'square', urgent ? 0.06 : 0.025);
  }

  playSold() {
    // Gavel thud + bright victory chord
    this.playTone(130, 0.18, 'triangle', 0.16, 0);
    this.playTone(523.25, 0.22, 'triangle', 0.09, 0.08);
    this.playTone(659.25, 0.24, 'triangle', 0.09, 0.14);
    this.playTone(783.99, 0.32, 'triangle', 0.1, 0.20);
    this.playTone(1046.5, 0.42, 'sine', 0.1, 0.27);
  }

  playUnsold() {
    this.playTone(300, 0.16, 'sawtooth', 0.05, 0);
    this.playTone(210, 0.26, 'sawtooth', 0.05, 0.12);
  }

  playShiny() {
    [784, 988, 1175, 1568].forEach((f, idx) => {
      this.playTone(f, 0.18, 'sine', 0.07, idx * 0.055);
    });
  }
}

export const soundEngine = new SoundEngine();
