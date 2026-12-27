// Pure Web Audio API Procedural Synthesizer (Zero External MP3s)

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.lastAlertTime = 0;
    this.lastArcTime = 0;
    this.lastRetroTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  _canPlay(vol = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running' || !Number.isFinite(vol) || vol <= 0.02) {
      return false;
    }
    return true;
  }

  // Distance attenuation relative to camera/player
  spatialGain(worldX, worldY, listenerX, listenerY, maxDist = 1800) {
    const dx = worldX - listenerX;
    const dy = worldY - listenerY;
    const dist = Math.hypot(dx, dy);
    if (dist >= maxDist) return 0;
    const norm = 1 - dist / maxDist;
    return Math.max(0, norm * norm);
  }

  playWeaponFire(weaponId, vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;

    if (weaponId === 0) {
      // Pulse MG: punchy Metal Slug-style crisp thump + metallic snap
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340 + Math.random() * 50, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.075);
      gain.gain.setValueAtTime(0.22 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);

      this._burstNoise(0.055, 2200, 'bandpass', 0.16 * vol);
    } else if (weaponId === 1) {
      // Scatter Shotgun: heavy low boom + wide shell blast
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(175, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      gain.gain.setValueAtTime(0.45 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.23);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);

      this._burstNoise(0.2, 1100, 'lowpass', 0.42 * vol);
    } else if (weaponId === 2) {
      // Multi-Rocket launch whoosh + tube pop
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.linearRampToValueAtTime(290, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.24);
      gain.gain.setValueAtTime(0.28 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);

      this._burstNoise(0.24, 900, 'bandpass', 0.3 * vol);
    } else if (weaponId === 3) {
      // Arc Lightning zap (throttled slightly so 60fps stream sounds crisp)
      if (t - this.lastArcTime < 0.045) return;
      this.lastArcTime = t;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880 + Math.random() * 620, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);
      gain.gain.setValueAtTime(0.14 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    } else if (weaponId === 4) {
      // Homing Nova: sci-fi plasma charge chord + heavy launch
      [220, 330, 550].forEach((freq) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.9, t + 0.16);
        osc.frequency.exponentialRampToValueAtTime(70, t + 0.38);
        gain.gain.setValueAtTime(0.16 * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.39);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.4);
      });
    }
  }

  playExplosion(power = 1.0, vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;
    const dur = Math.min(0.75, 0.32 + power * 0.22);

    // Sub-bass punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 * power, t);
    osc.frequency.exponentialRampToValueAtTime(24, t + dur);
    gain.gain.setValueAtTime(Math.min(0.65, 0.42 * power * vol), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);

    // Crunch noise rumble
    this._burstNoise(dur, 680, 'lowpass', Math.min(0.6, 0.45 * power * vol));
  }

  playBooster(isRetro = false, vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;
    if (isRetro) {
      if (t - this.lastRetroTime < 0.065) return;
      this.lastRetroTime = t;
      this._burstNoise(0.09, 1350, 'bandpass', 0.22 * vol);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.linearRampToValueAtTime(270, t + 0.075);
      gain.gain.setValueAtTime(0.14 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);
    } else {
      // Dash / High jump burst
      this._burstNoise(0.18, 1600, 'bandpass', 0.3 * vol);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(480, t + 0.16);
      gain.gain.setValueAtTime(0.2 * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    }
  }

  playFallWarningBeep(dangerRatio = 0.5) {
    if (!this._canPlay(1)) return;
    const t = this.ctx.currentTime;
    const interval = dangerRatio > 0.85 ? 0.11 : 0.2;
    if (t - this.lastAlertTime < interval) return;
    this.lastAlertTime = t;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    const baseFreq = dangerRatio > 0.85 ? 1180 : 880;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.setValueAtTime(baseFreq * 1.25, t + 0.035);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  playFallDeathCrash(vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;

    // Massive bone-shattering metallic slam + crater rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.65);
    gain.gain.setValueAtTime(0.62 * vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.66);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.68);

    this._burstNoise(0.6, 520, 'lowpass', 0.65 * vol);
    this._burstNoise(0.18, 2600, 'highpass', 0.35 * vol);
  }

  playHitConfirm(isKill = false) {
    if (!this._canPlay(1)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isKill ? 740 : 1280, t);
    if (isKill) {
      osc.frequency.setValueAtTime(1120, t + 0.06);
    }
    gain.gain.setValueAtTime(isKill ? 0.28 : 0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isKill ? 0.19 : 0.05));
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + (isKill ? 0.2 : 0.055));
  }

  playPickup(kind = 'weapon') {
    if (!this._canPlay(1)) return;
    const t = this.ctx.currentTime;
    const notes = kind === 'weapon' ? [440, 660, 880] : [523, 784];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const start = t + idx * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  _burstNoise(duration, cutoffFreq, filterType = 'lowpass', volume = 0.25) {
    if (!this.noiseBuffer || !this.ctx || !Number.isFinite(volume) || volume <= 0.002) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoffFreq, t);

    const gain = this.ctx.createGain();
    const safeVol = Math.max(0.003, Math.min(1.0, volume));
    gain.gain.setValueAtTime(safeVol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t, Math.random() * 0.4, duration);
  }
}
