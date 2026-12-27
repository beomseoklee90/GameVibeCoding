// Main Game Loop, Hit-Stop Controller, HUD Synchronizer, Killfeed & Match Manager

import { ARENA, COMBAT, WEAPONS, BOT_ROSTER } from './config.js';
import { SoundEngine } from './audio.js';
import { DynamicCamera } from './camera.js';
import { VFXSystem } from './vfx.js';
import {
  Fighter,
  createPickups,
  updatePickups,
  updateFighterPhysics,
  updateProjectiles,
  computeBotControl,
} from './entities.js';
import { InputController } from './input.js';
import { ArenaRenderer } from './renderer.js';

class HyperDropGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.audio = new SoundEngine();
    this.camera = new DynamicCamera();
    this.vfx = new VFXSystem();
    this.renderer = new ArenaRenderer(this.canvas);
    this.input = new InputController(this.canvas, () => this.audio.unlock());

    this.viewportW = window.innerWidth;
    this.viewportH = window.innerHeight;
    this._resizeCanvas();
    window.addEventListener('resize', () => this._resizeCanvas());

    this.running = false;
    this.paused = true;
    this.matchEnded = false;
    this.matchTime = 0;
    this.hitStopTimer = 0;
    this.announcerTimer = 0;

    this.fighters = [];
    this.player = null;
    this.pickups = [];
    this.projectiles = [];

    this._cacheHudElements();
    this._buildWeaponRackUI();
    this._bindMenuButtons();
    this.resetMatch();

    // Render idle attract arena frame behind start briefing
    this.lastTimestamp = performance.now();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewportW = window.innerWidth;
    this.viewportH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewportW * dpr);
    this.canvas.height = Math.floor(this.viewportH * dpr);
    const ctx = this.canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _cacheHudElements() {
    this.dom = {
      hpVal: document.getElementById('hud-hp-val'),
      hpBar: document.getElementById('hud-hp-bar'),
      armorVal: document.getElementById('hud-armor-val'),
      armorBar: document.getElementById('hud-armor-bar'),
      fuelVal: document.getElementById('hud-fuel-val'),
      fuelBar: document.getElementById('hud-fuel-bar'),
      timer: document.getElementById('hud-timer'),
      fallBanner: document.getElementById('fall-alert-banner'),
      weaponRack: document.getElementById('weapon-rack'),
      touchWeaponLabel: document.getElementById('touch-weapon-label'),
      killfeed: document.getElementById('killfeed'),
      scoreboardMini: document.getElementById('scoreboard-mini'),
      announcer: document.getElementById('announcer-box'),
      overlayScreen: document.getElementById('overlay-screen'),
      victoryScreen: document.getElementById('victory-screen'),
      victoryTitle: document.getElementById('victory-title'),
      victorySub: document.getElementById('victory-sub'),
      finalStandings: document.getElementById('final-standings'),
      btnStart: document.getElementById('btn-start-match'),
      btnRestart: document.getElementById('btn-restart-match'),
      btnPlayAgain: document.getElementById('btn-play-again'),
      btnMute: document.getElementById('btn-mute'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      btnHelp: document.getElementById('btn-help'),
    };
  }

  _buildWeaponRackUI() {
    this.dom.weaponRack.innerHTML = '';
    this.weaponSlotEls = WEAPONS.map((w) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'weapon-slot';
      btn.id = `weapon-slot-${w.id}`;
      btn.innerHTML = `
        <span class="w-slot-key">[${w.key}]</span>
        <span class="w-slot-name">${w.code}</span>
        <span class="w-slot-ammo" id="w-ammo-${w.id}">${w.infinite ? 'INF' : '0'}</span>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        if (this.player) this.player.selectWeapon(w.id);
      });
      this.dom.weaponRack.appendChild(btn);
      return btn;
    });
  }

  _bindMenuButtons() {
    this.dom.btnStart.addEventListener('click', () => {
      this.audio.unlock();
      this.paused = false;
      this.running = true;
      this.dom.overlayScreen.classList.add('hidden');
      this.dom.btnStart.textContent = 'RESUME ARENA';
      this.dom.btnRestart.classList.remove('hidden');
      this._announce('PREPARE TO DROP // FIGHT!', '#ffd43b');
    });

    this.dom.btnRestart.addEventListener('click', () => {
      this.audio.unlock();
      this.resetMatch();
      this.paused = false;
      this.dom.overlayScreen.classList.add('hidden');
      this._announce('ARENA RESET // FIGHT!', '#00e5ff');
    });

    this.dom.btnPlayAgain.addEventListener('click', () => {
      this.audio.unlock();
      this.resetMatch();
      this.paused = false;
      this.dom.victoryScreen.classList.add('hidden');
      this._announce('NEW TOURNAMENT // FIGHT!', '#ffd43b');
    });

    this.dom.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.dom.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });

    this.dom.btnFullscreen.addEventListener('click', () => {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    });

    this.dom.btnHelp.addEventListener('click', () => {
      if (this.matchEnded) return;
      this.paused = !this.paused;
      this.dom.overlayScreen.classList.toggle('hidden', !this.paused);
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.running && !this.matchEnded) {
        this.paused = !this.paused;
        this.dom.overlayScreen.classList.toggle('hidden', !this.paused);
      }
    });
  }

  resetMatch() {
    this.vfx.clear();
    this.projectiles.length = 0;
    this.pickups = createPickups();
    this.fighters = [];
    this.matchTime = 0;
    this.hitStopTimer = 0;
    this.matchEnded = false;
    this.dom.killfeed.innerHTML = '';

    // Create Player
    this.player = new Fighter({
      id: 0,
      name: 'PLAYER',
      isPlayer: true,
      color: '#00e5ff',
      visor: '#ffd43b',
    });
    this.fighters.push(this.player);

    // Create 4 Quake-3 FFA Gladiator Bots
    BOT_ROSTER.forEach((cfg, idx) => {
      const bot = new Fighter({
        id: idx + 1,
        name: cfg.name,
        isPlayer: false,
        color: cfg.color,
        visor: cfg.visor,
        skill: cfg.skill,
      });
      this.fighters.push(bot);
    });

    // Spawn everyone dispersed across vertical tiers
    this.fighters.forEach((f) => f.spawn(this.fighters));
    this.camera.snapTo(this.player.x, this.player.y);
    this._syncHUD();
    this._syncScoreboard();
  }

  triggerHitStop(seconds) {
    if (seconds > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, seconds);
    }
  }

  _announce(text, color = '#ffd43b') {
    this.dom.announcer.textContent = text;
    this.dom.announcer.style.color = color;
    this.announcerTimer = 2.1;
  }

  _handleKill(killer, victim, methodLabel) {
    const item = document.createElement('div');
    const isFall = methodLabel.includes('FALL') || methodLabel.includes('RING') || methodLabel.includes('LANDING');
    item.className = `kill-item${isFall ? ' fall-death' : ''}`;

    if (killer) {
      item.textContent = `${killer.name} [${methodLabel}] ${victim.name}`;
    } else {
      item.textContent = `${victim.name} [${methodLabel}]`;
    }

    this.dom.killfeed.prepend(item);
    while (this.dom.killfeed.children.length > 5) {
      this.dom.killfeed.removeChild(this.dom.killfeed.lastChild);
    }

    // Quake 3 Style Announcer Callouts for Player
    if (killer && killer.isPlayer) {
      if (killer.streak === 2) this._announce('DOUBLE FRAG!', '#ffd43b');
      else if (killer.streak === 3) this._announce('MULTI FRAG!!', '#ff9d1c');
      else if (killer.streak === 5) this._announce('RAMPAGE!!', '#00e5ff');
      else if (killer.streak >= 7) this._announce('GODLIKE GLADIATOR!!!', '#ff2a54');
      else if (isFall) this._announce(`RING-OUT! +1 FRAG`, '#1eff8e');
    } else if (victim.isPlayer) {
      if (methodLabel === 'FALL CRATER') {
        this._announce('CRATERED! USE RETRO-BOOSTER [SHIFT / BOOST]', '#ff2a54');
      } else if (methodLabel === 'RING OUT') {
        this._announce('RING OUT! WATCH THE LEDGE!', '#ff2a54');
      }
    }

    this._syncScoreboard();

    // Check FFA Tournament Frag Limit Victory
    const topFighter = [...this.fighters].sort((a, b) => b.frags - a.frags)[0];
    if (topFighter && topFighter.frags >= ARENA.FRAG_LIMIT && !this.matchEnded) {
      this._finishMatch(topFighter);
    }
  }

  _finishMatch(winner) {
    this.matchEnded = true;
    this.paused = true;

    const sorted = [...this.fighters].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths);
    this.dom.victoryTitle.textContent = winner.isPlayer
      ? 'VICTORY // ARENA CHAMPION!'
      : `${winner.name} WINS THE MATCH`;
    this.dom.victorySub.textContent = `최종 스코어 — ${ARENA.FRAG_LIMIT} 프랙 토너먼트 종료 (${this._formatClock(
      this.matchTime
    )})`;

    this.dom.finalStandings.innerHTML = sorted
      .map(
        (f, idx) => `
        <div class="standing-row ${idx === 0 ? 'winner' : ''}">
          <span>#${idx + 1} ${f.isPlayer ? 'YOU (PLAYER)' : f.name}</span>
          <span>${f.frags} FRAGS // ${f.deaths} DEATHS</span>
        </div>
      `
      )
      .join('');

    this.dom.victoryScreen.classList.remove('hidden');
  }

  _formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _syncScoreboard() {
    const sorted = [...this.fighters].sort((a, b) => b.frags - a.frags);
    this.dom.scoreboardMini.innerHTML = sorted
      .map(
        (f) => `
        <div class="score-row ${f.isPlayer ? 'is-player' : ''}">
          <span>${f.isPlayer ? 'YOU' : f.name}</span>
          <span>${f.frags}</span>
        </div>
      `
      )
      .join('');
  }

  _syncHUD() {
    const p = this.player;
    if (!p) return;

    this.dom.hpVal.textContent = Math.max(0, Math.ceil(p.hp));
    this.dom.hpBar.style.width = `${Math.max(0, (p.hp / COMBAT.MAX_HP) * 100)}%`;

    this.dom.armorVal.textContent = Math.max(0, Math.ceil(p.armor));
    this.dom.armorBar.style.width = `${Math.max(0, (p.armor / COMBAT.MAX_ARMOR) * 100)}%`;

    this.dom.fuelVal.textContent = `${Math.round(p.fuel)}%`;
    this.dom.fuelBar.style.width = `${Math.max(0, p.fuel)}%`;

    this.dom.timer.textContent = this._formatClock(this.matchTime);
    this.dom.fallBanner.classList.toggle('hidden', !(p.alive && p.fallWarningActive));

    const currentWeapon = WEAPONS[p.weaponId];
    this.dom.touchWeaponLabel.textContent = currentWeapon.code;

    for (let i = 0; i < WEAPONS.length; i++) {
      const slotEl = this.weaponSlotEls[i];
      const unlocked = p.unlocked[i] && (WEAPONS[i].infinite || p.ammo[i] > 0);
      slotEl.classList.toggle('locked', !unlocked);
      slotEl.classList.toggle('active', p.weaponId === i);
      const ammoEl = document.getElementById(`w-ammo-${i}`);
      if (ammoEl) {
        ammoEl.textContent = WEAPONS[i].infinite ? 'INF' : String(p.ammo[i]);
      }
    }

    if (this.announcerTimer <= 0 && this.dom.announcer.textContent !== '') {
      if (!p.alive) {
        this.dom.announcer.style.color = '#98a9c4';
        this.dom.announcer.textContent = `RESPAWNING IN ${p.respawnTimer.toFixed(1)}s...`;
      } else {
        this.dom.announcer.textContent = '';
      }
    } else if (!p.alive && this.announcerTimer <= 0) {
      this.dom.announcer.style.color = '#98a9c4';
      this.dom.announcer.textContent = `RESPAWNING IN ${p.respawnTimer.toFixed(1)}s...`;
    }
  }

  _update(dt) {
    if (this.announcerTimer > 0) {
      this.announcerTimer -= dt;
    }

    // Mandatory Hit-Stop (0.03~0.05s freeze frame on heavy Shotgun/Rocket/Nova/Crater impact!)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.camera.update(dt * 0.25, this.player, this.viewportW, this.viewportH);
      return;
    }

    this.matchTime += dt;

    const world = {
      fighters: this.fighters,
      pickups: this.pickups,
      projectiles: this.projectiles,
      vfx: this.vfx,
      audio: this.audio,
      camera: this.camera,
      player: this.player,
      triggerHitStop: (sec) => this.triggerHitStop(sec),
      onKill: (killer, victim, method) => this._handleKill(killer, victim, method),
    };

    // Update Player + Bots
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const ctrl = f.isPlayer
        ? this.input.samplePlayerControl(f, this.camera, this.viewportW, this.viewportH)
        : computeBotControl(f, this.fighters, this.pickups, dt);
      updateFighterPhysics(f, ctrl, dt, world);
    }

    // Update Projectiles & Pickups & VFX
    updateProjectiles(this.projectiles, this.fighters, dt, world);
    updatePickups(this.pickups, this.fighters, dt, this.vfx, this.audio, this.player);
    this.vfx.update(dt);
    this.camera.update(dt, this.player, this.viewportW, this.viewportH);

    this._syncHUD();
  }

  _loop(timestamp) {
    requestAnimationFrame((ts) => this._loop(ts));

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(0.04, Math.max(0.001, isFinite(rawDt) ? rawDt : 0.016));

    try {
      if (!this.paused && !this.matchEnded) {
        this._update(dt);
      }

      this.renderer.render(
        {
          camera: this.camera,
          fighters: this.fighters,
          pickups: this.pickups,
          projectiles: this.projectiles,
          vfx: this.vfx,
          player: this.player,
          time: timestamp / 1000,
        },
        this.viewportW,
        this.viewportH
      );
    } catch (err) {
      console.error('[HyperDrop loop error]', err);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.hyperDropGame = new HyperDropGame();
});
