// Procedural SFX and background music playlist.
const MUSIC_TRACKS = [
  { file: 'synthwave.mp3', gain: 0.43 },
  { file: 'bass.mp3', gain: 0.40 },
  { file: 'electro.mp3', gain: 0.38 },
  { file: 'cyberpunk.mp3', gain: 0.41 },
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.lastAlertTime = 0;
    this.lastArcTime = 0;
    this.lastRetroTime = 0;
    this.musicStarted = false;
    this.musicIndex = 0;
    this.music = null;
    this.musicGain = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        this._resumeMusic();
        return;
      }
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this._resumeMusic();
  }

  startMusic() {
    // Called from the match start button to satisfy browser autoplay policies.
    this.musicStarted = true;
    this.unlock();
  }

  _loadMusicTrack() {
    const track = MUSIC_TRACKS[this.musicIndex];
    // Track gains are loudness-matched to approximately -23 LUFS.
    if (this.musicGain) {
      this.musicGain.gain.value = track.gain;
    } else {
      this.music.volume = track.gain;
    }
    this.music.src = new URL('./music/' + track.file, import.meta.url).href;
  }

  _resumeMusic() {
    if (!this.musicStarted || this.muted) return;

    if (!this.music) {
      this.music = new Audio();
      this.music.preload = 'auto';
      this.music.loop = false;
      // Web Audio gain also controls music volume on mobile browsers.
      if (this.ctx && typeof this.ctx.createMediaElementSource === 'function') {
        this.musicGain = this.ctx.createGain();
        this.ctx.createMediaElementSource(this.music).connect(this.musicGain);
        this.musicGain.connect(this.ctx.destination);
      }
      this.music.addEventListener('ended', () => {
        this.musicIndex = (this.musicIndex + 1) % MUSIC_TRACKS.length;
        this._loadMusicTrack();
        this._resumeMusic();
      });
      this.music.addEventListener('error', () => {
        // Degrade gracefully without disrupting Web Audio synth SFX if MP3 loading fails
      });
      this._loadMusicTrack();
    }

    if (this.music.paused) {
      // If autoplay is restricted, the next user interaction calls unlock().
      this.music.play().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) {
      if (this.music) this.music.pause();
    } else if (this.musicStarted) {
      this.unlock();
    }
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
    } else if (weaponId === 5) {
      // HYPER-CANON (BFG-Class Ultimate): menacing sub-bass singularity roar + high-voltage crimson discharge!
      [95, 190, 440, 880].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx < 2 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq * 0.75, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 2.1, t + 0.14);
        osc.frequency.exponentialRampToValueAtTime(36 + idx * 12, t + 0.52);
        gain.gain.setValueAtTime((idx < 2 ? 0.24 : 0.12) * vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.55);
      });
      this._burstNoise(0.42, 1400, 'lowpass', 0.48 * vol);
    }
  }

  playShieldDeflect(vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;
    if (this.lastDeflectTime && t - this.lastDeflectTime < 0.08) return;
    this.lastDeflectTime = t;

    // Crisp metallic golden Aegis ricochet ping
    [1320, 1980].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, t + 0.09);
      gain.gain.setValueAtTime((0.15 - idx * 0.04) * vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  playShieldBreaker(vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;

    // Massive crystalline barrier shatter + thunderous armor-piercing rupture!
    [1760, 1320, 880, 220, 65].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx < 3 ? 'sawtooth' : 'triangle';
      const start = t + (idx < 3 ? idx * 0.022 : 0);
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(idx < 3 ? freq * 0.25 : 22, start + 0.58);
      gain.gain.setValueAtTime((idx < 3 ? 0.22 : 0.45) * vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.62);
    });

    this._burstNoise(0.26, 3200, 'highpass', 0.55 * vol);
    this._burstNoise(0.62, 620, 'lowpass', 0.68 * vol);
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
    const notes =
      kind === 'invincible'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : kind === 'weapon'
        ? [440, 660, 880]
        : [523, 784];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'invincible' ? 'triangle' : 'sine';
      const start = t + idx * 0.048;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(kind === 'invincible' ? 0.24 : 0.18, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (kind === 'invincible' ? 0.18 : 0.11));
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + (kind === 'invincible' ? 0.2 : 0.12));
    });
  }

  // Rising tactical sonar tick every second while player captures a Conquest Sector (0s -> 10s)
  playCaptureTick(ratio = 0.5) {
    if (!this._canPlay(1)) return;
    const t = this.ctx.currentTime;
    if (this.lastCapTickTime && t - this.lastCapTickTime < 0.85) return;
    this.lastCapTickTime = t;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const freq = 520 + Math.max(0, Math.min(1, ratio)) * 560;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  // Battlefield-style Outpost Fortified horn/chord (heroic cyan chord for BLUE capture, tense warning chord for RED)
  playSectorCapture(isBlueTeam = true) {
    if (!this._canPlay(1)) return;
    const t = this.ctx.currentTime;
    const notes = isBlueTeam ? [392, 493.88, 587.33, 783.99] : [311.13, 277.18, 220];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isBlueTeam ? 'triangle' : 'sawtooth';
      const start = t + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(isBlueTeam ? 0.2 : 0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  // Sharp electric buzz/crackle when hitting a Neon Spike Trap!
  playSpikeZap(vol = 1) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;

    // High-voltage sawtooth + square frequency-modulated zap
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'square';

    osc1.frequency.setValueAtTime(1420, t);
    osc1.frequency.exponentialRampToValueAtTime(340, t + 0.065);
    osc1.frequency.setValueAtTime(1180, t + 0.07);
    osc1.frequency.exponentialRampToValueAtTime(240, t + 0.14);

    osc2.frequency.setValueAtTime(2240, t);
    osc2.frequency.exponentialRampToValueAtTime(620, t + 0.13);

    gain.gain.setValueAtTime(0.26 * vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.155);
    osc2.stop(t + 0.155);

    this._burstNoise(0.11, 3200, 'bandpass', 0.34 * vol);
  }

  // Subtle digital phase shimmer when entering/exiting Stealth Curtain
  playStealthCloak(entering = true, vol = 0.7) {
    if (!this._canPlay(vol)) return;
    const t = this.ctx.currentTime;
    if (this.lastCloakTime && t - this.lastCloakTime < 0.25) return;
    this.lastCloakTime = t;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(entering ? 760 : 420, t);
    osc.frequency.exponentialRampToValueAtTime(entering ? 380 : 820, t + 0.14);
    gain.gain.setValueAtTime(0.11 * vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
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
