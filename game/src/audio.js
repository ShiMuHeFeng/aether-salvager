// WebAudio synthesizer: generates all sound effects procedurally with zero external files.
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.15, gain = 0.18, delay = 0 }) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playCrystal(combo = 1) {
    const base = 520 + Math.min(combo, 8) * 65;
    this.playTone({ freq: base, endFreq: base * 1.35, type: 'triangle', duration: 0.12, gain: 0.16 });
    this.playTone({ freq: base * 1.5, endFreq: base * 1.8, type: 'sine', duration: 0.14, gain: 0.1, delay: 0.04 });
  }

  playDash() {
    this.playTone({ freq: 240, endFreq: 720, type: 'sawtooth', duration: 0.14, gain: 0.12 });
  }

  playShatter() {
    this.playTone({ freq: 320, endFreq: 90, type: 'square', duration: 0.16, gain: 0.14 });
  }

  playHit() {
    this.playTone({ freq: 180, endFreq: 42, type: 'sawtooth', duration: 0.32, gain: 0.24 });
    this.playTone({ freq: 120, endFreq: 35, type: 'square', duration: 0.28, gain: 0.18, delay: 0.03 });
  }

  playWaveClear() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.18, gain: 0.14, delay: idx * 0.07 });
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, endFreq: n * 0.85, type: 'sawtooth', duration: 0.24, gain: 0.16, delay: idx * 0.12 });
    });
  }
}

export const sound = new SoundEngine();
