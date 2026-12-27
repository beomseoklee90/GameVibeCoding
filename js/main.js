// Main Commercial Game Controller, Fullscreen Manager (Native + Landscape Lock + iOS Fallback),
// Hit-Stop Freeze Controller, SVG Weapon Loadout HUD, Killfeed & Match Lifecycle

import {
  ARENA,
  COMBAT,
  WEAPONS,
  BOT_ROSTER,
  DIFFICULTY_PRESETS,
  DEFAULT_DIFFICULTY,
  MAPS,
  MAP_ORDER,
  DEFAULT_MAP_ID,
  setActiveMap,
  getActiveMap,
} from './config.js';
import { SoundEngine } from './audio.js';
import { DynamicCamera } from './camera.js';
import { VFXSystem } from './vfx.js';
import {
  Fighter,
  createPickups,
  updatePickups,
  updateDroppedWeapons,
  updateFighterPhysics,
  updateProjectiles,
  computeBotControl,
} from './entities.js';
import { InputController } from './input.js';
import { ArenaRenderer } from './renderer.js';
import { WEAPON_HUD_SVGS } from './sprites.js';

const DIFF_ORDER = ['easy', 'normal', 'hard', 'nightmare'];

class HyperDropGame {
  constructor() {
    this.appShell = document.getElementById('app-shell');
    this.canvas = document.getElementById('game-canvas');

    const initialMap = this._loadSavedMap();
    this.mapKey = MAPS[initialMap] ? initialMap : DEFAULT_MAP_ID;
    setActiveMap(this.mapKey);

    this.audio = new SoundEngine();
    this.camera = new DynamicCamera();
    this.vfx = new VFXSystem();
    this.renderer = new ArenaRenderer(this.canvas);
    this.input = new InputController(this.canvas, () => this.audio.unlock());

    this.viewportW = window.innerWidth;
    this.viewportH = window.innerHeight;
    this.isPseudoFullscreen = false;

    const savedDiff = this._loadSavedDifficulty();
    this.difficultyKey = DIFFICULTY_PRESETS[savedDiff] ? savedDiff : DEFAULT_DIFFICULTY;
    this.difficulty = DIFFICULTY_PRESETS[this.difficultyKey];

    this.running = false;
    this.paused = true;
    this.matchEnded = false;
    this.matchTime = 0;
    this.hitStopTimer = 0;
    this.announcerTimer = 0;
    this._lastInvMask = '';

    this.fighters = [];
    this.player = null;
    this.pickups = [];
    this.droppedWeapons = [];
    this.projectiles = [];

    this._cacheHudElements();
    this._buildWeaponRackUI();
    this._bindMenuAndFullscreen();
    this._syncMapUI();
    this._syncDifficultyUI();
    this._resizeCanvas();

    window.addEventListener('resize', () => this._resizeCanvas());
    window.addEventListener('orientationchange', () => setTimeout(() => this._resizeCanvas(), 120));

    this.resetMatch();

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

    if (this.dom && this.dom.landscapeToast) {
      const isPortraitMobile = this.viewportH > this.viewportW && this.viewportW < 640;
      this.dom.landscapeToast.classList.toggle('hidden', !(isPortraitMobile && !this.paused));
    }
  }

  _cacheHudElements() {
    this.dom = {
      hpVal: document.getElementById('hud-hp-val'),
      hpBar: document.getElementById('hud-hp-bar'),
      armorVal: document.getElementById('hud-armor-val'),
      armorBar: document.getElementById('hud-armor-bar'),
      fuelVal: document.getElementById('hud-fuel-val'),
      fuelBar: document.getElementById('hud-fuel-bar'),
      arenaMode: document.getElementById('hud-arena-mode'),
      timer: document.getElementById('hud-timer'),
      playerRank: document.getElementById('hud-player-rank'),
      altitude: document.getElementById('hud-altitude'),
      invBanner: document.getElementById('invincible-banner'),
      invBannerText: document.getElementById('inv-banner-text'),
      invBarFill: document.getElementById('inv-bar-fill'),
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
      btnStartFullscreen: document.getElementById('btn-start-fullscreen'),
      btnRestart: document.getElementById('btn-restart-match'),
      btnPlayAgain: document.getElementById('btn-play-again'),
      btnVictoryFullscreen: document.getElementById('btn-victory-fullscreen'),
      btnMute: document.getElementById('btn-mute'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      labelFullscreen: document.getElementById('label-fullscreen'),
      iconFsEnter: document.getElementById('icon-fs-enter'),
      iconFsExit: document.getElementById('icon-fs-exit'),
      btnHelp: document.getElementById('btn-help'),
      btnMapSwitch: document.getElementById('btn-map-switch'),
      mapDescText: document.getElementById('map-desc-text'),
      mapButtonsWrap: document.getElementById('map-buttons'),
      btnDifficulty: document.getElementById('btn-difficulty'),
      diffDescText: document.getElementById('diff-desc-text'),
      diffButtonsWrap: document.getElementById('difficulty-buttons'),
      landscapeToast: document.getElementById('landscape-toast'),
      btnToastFullscreen: document.getElementById('btn-toast-fullscreen'),
    };
  }

  _loadSavedMap() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qMap = params.get('map');
      if (qMap && MAPS[qMap]) return qMap;
      return localStorage.getItem('hyperdrop_map') || DEFAULT_MAP_ID;
    } catch {
      return DEFAULT_MAP_ID;
    }
  }

  setMap(mapId, announceChange = false) {
    if (!MAPS[mapId]) return;
    this.mapKey = mapId;
    const spec = setActiveMap(mapId);
    try {
      localStorage.setItem('hyperdrop_map', mapId);
    } catch {
      // Ignore storage restrictions
    }
    this.renderer.rebuildPlatformSprites();
    this._syncMapUI();
    this.resetMatch();
    if (announceChange) {
      this._announce(`MAP ${spec.num} // ${spec.krTitle}`, spec.badgeColor);
    }
  }

  cycleMap() {
    const idx = MAP_ORDER.indexOf(this.mapKey);
    const nextKey = MAP_ORDER[(idx + 1) % MAP_ORDER.length];
    this.setMap(nextKey, true);
  }

  _syncMapUI() {
    const spec = getActiveMap();
    const isMap2 = this.mapKey === 'trinity';

    if (this.dom.arenaMode) {
      this.dom.arenaMode.textContent = `MAP ${spec.num} // ${spec.title}`;
    }
    if (this.dom.btnMapSwitch) {
      this.dom.btnMapSwitch.textContent = spec.shortLabel;
      this.dom.btnMapSwitch.classList.toggle('is-map2', isMap2);
    }
    if (this.dom.mapDescText) {
      this.dom.mapDescText.textContent = spec.desc;
    }
    if (this.dom.mapButtonsWrap) {
      this.dom.mapButtonsWrap.querySelectorAll('.map-option').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.map === this.mapKey);
      });
    }
    // Show 6th weapon slot (HYPER-CANON) on Map 2; hide on Map 1 so HUD stays crisp
    if (this.weaponSlotEls) {
      WEAPONS.forEach((w, idx) => {
        if (w.map2Exclusive && this.weaponSlotEls[idx]) {
          this.weaponSlotEls[idx].classList.toggle('hidden', !isMap2);
        }
      });
    }
  }

  _loadSavedDifficulty() {
    try {
      return localStorage.getItem('hyperdrop_difficulty') || DEFAULT_DIFFICULTY;
    } catch {
      return DEFAULT_DIFFICULTY;
    }
  }

  setDifficulty(key, announceChange = false) {
    if (!DIFFICULTY_PRESETS[key]) return;
    this.difficultyKey = key;
    this.difficulty = DIFFICULTY_PRESETS[key];
    try {
      localStorage.setItem('hyperdrop_difficulty', key);
    } catch {
      // Ignore storage restrictions
    }
    this._syncDifficultyUI();
    if (announceChange) {
      this._announce(`AI DIFFICULTY // ${this.difficulty.krLabel}`, this.difficulty.badgeColor);
    }
  }

  cycleDifficulty() {
    const idx = DIFF_ORDER.indexOf(this.difficultyKey);
    const nextKey = DIFF_ORDER[(idx + 1) % DIFF_ORDER.length];
    this.setDifficulty(nextKey, true);
  }

  _syncDifficultyUI() {
    const preset = this.difficulty;
    if (this.dom.btnDifficulty) {
      this.dom.btnDifficulty.textContent = `AI: ${preset.label}`;
      this.dom.btnDifficulty.style.color = preset.badgeColor;
      this.dom.btnDifficulty.style.borderColor = preset.badgeColor;
    }
    if (this.dom.diffDescText) {
      this.dom.diffDescText.textContent = preset.desc;
    }
    if (this.dom.diffButtonsWrap) {
      const btns = this.dom.diffButtonsWrap.querySelectorAll('.diff-option');
      btns.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.diff === this.difficultyKey);
      });
    }
  }

  _buildWeaponRackUI() {
    this.dom.weaponRack.innerHTML = '';
    this.weaponSlotEls = WEAPONS.map((w, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `weapon-slot${w.id === 5 ? ' hyper-slot' : ''}`;
      btn.id = `weapon-slot-${w.id}`;
      btn.innerHTML = `
        <div class="w-slot-top">
          <span class="w-slot-key">${w.key}</span>
          <span class="w-slot-ammo" id="w-ammo-${w.id}">${w.infinite ? 'INF' : '0'}</span>
        </div>
        <div class="w-slot-icon" style="color:${w.color}">${WEAPON_HUD_SVGS[idx] || ''}</div>
        <span class="w-slot-name">${w.code}</span>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlock();
        if (this.player) this.player.selectWeapon(w.id);
      });
      this.dom.weaponRack.appendChild(btn);
      return btn;
    });
  }

  // Dedicated Commercial Fullscreen Controller (Native Fullscreen + Webkit + Landscape Lock + Pseudo-Fullscreen Fallback)
  isFullscreenActive() {
    return Boolean(
      document.fullscreenElement ||
        document.webkitFullscreenElement ||
        this.isPseudoFullscreen
    );
  }

  async enterFullscreen() {
    const target = this.appShell || document.documentElement;
    try {
      if (target.requestFullscreen) {
        await target.requestFullscreen({ navigationUI: 'hide' });
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
    } catch {
      // Fallback handled below
    }

    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      this.isPseudoFullscreen = true;
      document.body.classList.add('pseudo-fullscreen');
      window.scrollTo(0, 1);
    }

    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }

    this._syncFullscreenUI();
    this._resizeCanvas();
  }

  async exitFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    } catch {
      // Ignore browser exit errors
    }
    this.isPseudoFullscreen = false;
    document.body.classList.remove('pseudo-fullscreen');
    this._syncFullscreenUI();
    this._resizeCanvas();
  }

  toggleFullscreen() {
    if (this.isFullscreenActive()) {
      this.exitFullscreen();
    } else {
      this.enterFullscreen();
    }
  }

  _syncFullscreenUI() {
    const active = this.isFullscreenActive();
    if (!this.dom.btnFullscreen) return;
    this.dom.btnFullscreen.classList.toggle('is-active', active);
    if (this.dom.labelFullscreen) {
      this.dom.labelFullscreen.textContent = active ? '창모드 [F]' : '전체화면 [F]';
    }
    if (this.dom.iconFsEnter && this.dom.iconFsExit) {
      this.dom.iconFsEnter.classList.toggle('hidden', active);
      this.dom.iconFsExit.classList.toggle('hidden', !active);
    }
    if (this.dom.btnVictoryFullscreen) {
      this.dom.btnVictoryFullscreen.textContent = active ? '창모드 전환 [F]' : '전체화면 전환 [F]';
    }
  }

  _startOrResumeMatch() {
    this.audio.unlock();
    this.paused = false;
    this.running = true;
    this.dom.overlayScreen.classList.add('hidden');
    this.dom.btnStart.textContent = '전투 복귀 (RESUME)';
    this.dom.btnStartFullscreen.querySelector('span').textContent = '전체화면으로 복귀 (FULLSCREEN)';
    this.dom.btnRestart.classList.remove('hidden');
    this._resizeCanvas();
    this._announce('HYPER DROP // ENGAGE!', '#ffd43b');
  }

  _bindMenuAndFullscreen() {
    this.dom.btnStart.addEventListener('click', () => {
      this._startOrResumeMatch();
    });

    this.dom.btnStartFullscreen.addEventListener('click', async () => {
      await this.enterFullscreen();
      this._startOrResumeMatch();
    });

    this.dom.btnRestart.addEventListener('click', () => {
      this.audio.unlock();
      this.resetMatch();
      this.paused = false;
      this.running = true;
      this.dom.overlayScreen.classList.add('hidden');
      this._resizeCanvas();
      this._announce('ARENA RESET // FIGHT!', '#00e5ff');
    });

    this.dom.btnPlayAgain.addEventListener('click', () => {
      this.audio.unlock();
      this.resetMatch();
      this.paused = false;
      this.dom.victoryScreen.classList.add('hidden');
      this._announce('NEW TOURNAMENT // FIGHT!', '#ffd43b');
    });

    this.dom.btnFullscreen.addEventListener('click', () => {
      this.audio.unlock();
      this.toggleFullscreen();
    });

    if (this.dom.btnVictoryFullscreen) {
      this.dom.btnVictoryFullscreen.addEventListener('click', () => this.toggleFullscreen());
    }

    if (this.dom.btnToastFullscreen) {
      this.dom.btnToastFullscreen.addEventListener('click', () => this.enterFullscreen());
    }

    document.addEventListener('fullscreenchange', () => {
      this._syncFullscreenUI();
      this._resizeCanvas();
    });
    document.addEventListener('webkitfullscreenchange', () => {
      this._syncFullscreenUI();
      this._resizeCanvas();
    });

    this.dom.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.dom.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });

    if (this.dom.btnMapSwitch) {
      this.dom.btnMapSwitch.addEventListener('click', () => {
        this.audio.unlock();
        this.cycleMap();
      });
    }

    if (this.dom.mapButtonsWrap) {
      this.dom.mapButtonsWrap.querySelectorAll('.map-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.setMap(btn.dataset.map, false);
        });
      });
    }

    if (this.dom.btnDifficulty) {
      this.dom.btnDifficulty.addEventListener('click', () => {
        this.audio.unlock();
        this.cycleDifficulty();
      });
    }

    if (this.dom.diffButtonsWrap) {
      this.dom.diffButtonsWrap.querySelectorAll('.diff-option').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.setDifficulty(btn.dataset.diff, false);
        });
      });
    }

    this.dom.btnHelp.addEventListener('click', () => {
      if (this.matchEnded) return;
      this.paused = !this.paused;
      this.dom.overlayScreen.classList.toggle('hidden', !this.paused);
      this._resizeCanvas();
    });

    window.addEventListener('keydown', (e) => {
      if ((e.code === 'KeyF' || e.code === 'F11') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        this.toggleFullscreen();
        return;
      }
      if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.dom.btnMute.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
        return;
      }
      if (e.code === 'Escape' && this.running && !this.matchEnded) {
        this.paused = !this.paused;
        this.dom.overlayScreen.classList.toggle('hidden', !this.paused);
        this._resizeCanvas();
      }
    });
  }

  resetMatch() {
    this.vfx.clear();
    this.projectiles.length = 0;
    this.droppedWeapons.length = 0;
    this.pickups = createPickups();
    this.fighters = [];
    this.matchTime = 0;
    this.hitStopTimer = 0;
    this.matchEnded = false;
    this._lastInvMask = '';
    this.dom.killfeed.innerHTML = '';

    // Create Player Gladiator
    this.player = new Fighter({
      id: 0,
      name: 'PLAYER',
      isPlayer: true,
      color: '#00d2ff',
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

    this.fighters.forEach((f) => f.spawn(this.fighters));
    this.camera.snapTo(this.player.x, this.player.y);
    this._syncMapUI();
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

  _pushFeedItem(htmlText, extraClass = '') {
    if (!this.dom.killfeed) return;
    const item = document.createElement('div');
    item.className = `kill-item${extraClass ? ` ${extraClass}` : ''}`;
    item.innerHTML = htmlText;
    this.dom.killfeed.prepend(item);
    while (this.dom.killfeed.children.length > 3) {
      this.dom.killfeed.removeChild(this.dom.killfeed.lastChild);
    }
    setTimeout(() => {
      if (item.parentNode === this.dom.killfeed) {
        item.remove();
      }
    }, 4500);
  }

  _handleArcEvent(type, actor, x, y, victim = null) {
    if (type === 'shield_breaker') {
      const atkTag = actor ? (actor.isPlayer ? 'YOU' : actor.name) : 'HYPER';
      const vicTag = victim ? (victim.isPlayer ? 'YOU' : victim.name) : 'TARGET';
      this._pushFeedItem(`<span>💥 [SHIELD BREAKER!] ${atkTag} ➔ ${vicTag}</span>`, 'shield-breaker');
      this._announce('💥 SHIELD BREAKER!! INVINCIBILITY SHATTERED!', '#ff1e56');
    } else if (type === 'invincible_pickup' && actor) {
      const tag = actor.isPlayer ? 'YOU' : actor.name;
      this._pushFeedItem(`<span>🛡️ [${tag} CLAIMED 30s INVINCIBLE CORE!]</span>`, 'invincible-event');
      if (actor.isPlayer) {
        this._announce('🛡️ 30s INVINCIBLE SHIELD ACTIVE!', '#ffd43b');
        this.vfx.spawnFloatingText(actor.x, actor.y - 52, '🛡️ 30s INVINCIBLE!', '#ffd43b', 20);
      } else {
        this._announce(`⚠️ ${actor.name} IS INVINCIBLE! GET ◀ HYPER-CANON!`, '#ffd43b');
        this.vfx.spawnFloatingText(actor.x, actor.y - 50, '🛡️ 30s INVINCIBLE!', '#ffd43b', 18);
      }
    } else if (type === 'invincible_spawn') {
      this._pushFeedItem('<span>🛡️ [30s INVINCIBLE CORE READY AT RIGHT TUNNEL!]</span>', 'invincible-event');
    } else if (type === 'hyper_pickup' && actor) {
      const tag = actor.isPlayer ? 'YOU' : actor.name;
      this._pushFeedItem(`<span>☄️ [${tag} PICKED UP HYPER-CANON!]</span>`, 'hyper-event');
      if (actor.isPlayer) {
        this._announce('☄️ [HYPER-CANON EQUIPPED!] SHIELD BREAKER READY!', '#ff1e56');
        this.vfx.spawnFloatingText(actor.x, actor.y - 50, '☄️ HYPER-CANON!', '#ff1e56', 20);
      } else {
        this._announce(`☄️ [${actor.name} CLAIMED HYPER-CANON!]`, '#ff1e56');
        this.vfx.spawnFloatingText(actor.x, actor.y - 48, '☄️ HYPER-CANON!', '#ff1e56', 17);
      }
    } else if (type === 'hyper_drop') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON DROPPED!]</span>', 'hyper-event');
      this._announce('☄️ [HYPER-CANON DROPPED!] SCRAMBLE!', '#ff1e56');
      this.vfx.spawnFloatingText(x, y - 34, '☄️ HYPER DROPPED!', '#ff1e56', 18);
    } else if (type === 'hyper_return_left') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON RETURNED TO LEFT TUNNEL!]</span>', 'hyper-event');
      this._announce('☄️ [HYPER-CANON RETURNED TO LEFT TUNNEL!]', '#ff1e56');
      this.vfx.spawnFloatingText(x, y - 34, '☄️ HYPER RESPAWNED!', '#ff1e56', 18);
    } else if (type === 'hyper_spawn') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON READY AT LEFT TUNNEL!]</span>', 'hyper-event');
    } else if (type === 'hyper_depleted') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON DEPLETED // LEFT RECHARGING]</span>', 'hyper-event');
    } else if (type === 'drop') {
      this._pushFeedItem('<span class="kf-arc">⚡ [ARC DROPPED!]</span>', 'arc-event');
      this._announce('⚡ [ARC DROPPED!] SCRAMBLE!', '#00e5ff');
      this.vfx.spawnFloatingText(x, y - 34, '⚡ ARC DROPPED!', '#00e5ff', 18);
    } else if (type === 'return_center') {
      this._pushFeedItem('<span class="kf-arc">⚡ [ARC RETURNED TO 3F CENTER!]</span>', 'arc-event');
      this._announce('⚡ [ARC RETURNED TO 3F CENTER!]', '#00e5ff');
      this.vfx.spawnFloatingText(x, y - 24, '⚡ ARC RESCUED TO CENTER!', '#00e5ff', 18);
    } else if (type === 'pickup' && actor) {
      const tag = actor.isPlayer ? 'YOU' : actor.name;
      this._pushFeedItem(
        `<span class="kf-arc">⚡ [${tag} PICKED UP ARC!]</span>`,
        actor.isPlayer ? 'arc-event arc-player' : 'arc-event'
      );
      if (actor.isPlayer) {
        this._announce('⚡ [YOU PICKED UP ARC!]', '#ffd43b');
        this.vfx.spawnFloatingText(actor.x, actor.y - 48, '⚡ ARC EQUIPPED!', '#ffd43b', 19);
      } else {
        if (this.announcerTimer <= 0.3) {
          this._announce(`⚡ [${actor.name} PICKED UP ARC!]`, '#00e5ff');
        }
        this.vfx.spawnFloatingText(actor.x, actor.y - 46, '⚡ ARC CARRIER!', '#00e5ff', 16);
      }
    } else if (type === 'spawn') {
      this._pushFeedItem('<span class="kf-arc">⚡ [ARC SPAWNED AT 3F HUB!]</span>', 'arc-event');
    } else if (type === 'depleted') {
      this._pushFeedItem('<span class="kf-arc">⚡ [ARC DEPLETED // 3F RECHARGING]</span>', 'arc-event');
    }
    this._syncScoreboard();
  }

  _handleKill(killer, victim, methodLabel) {
    const isFall =
      methodLabel.includes('FALL') || methodLabel.includes('RING') || methodLabel.includes('LANDING');
    const involvesPlayer = (killer && killer.isPlayer) || (victim && victim.isPlayer);
    const extraClass = `${isFall ? 'fall-death ' : ''}${involvesPlayer ? 'player-involved' : ''}`.trim();

    const killerTag = killer ? (killer.isPlayer ? 'YOU' : killer.name) : null;
    const victimTag = victim.isPlayer ? 'YOU' : victim.name;

    const html = killerTag
      ? `<span class="kf-killer">${killerTag}</span> <span class="kf-method">[${methodLabel}]</span> <span class="kf-victim">${victimTag}</span>`
      : `<span class="kf-victim">${victimTag}</span> <span class="kf-method">[${methodLabel}]</span>`;
    this._pushFeedItem(html, extraClass);

    if (killer && killer.isPlayer) {
      if (killer.streak === 2) this._announce('DOUBLE FRAG!', '#ffd43b');
      else if (killer.streak === 3) this._announce('MULTI FRAG!!', '#ff9d1c');
      else if (killer.streak === 5) this._announce('RAMPAGE!!', '#00e5ff');
      else if (killer.streak >= 7) this._announce('GODLIKE GLADIATOR!!!', '#ff2a54');
      else if (isFall) this._announce('RING-OUT! +1 FRAG', '#16f48b');
    } else if (victim.isPlayer) {
      if (methodLabel === 'RING OUT') {
        this._announce('RING OUT! WATCH THE LEDGE!', '#ff2a54');
      }
    }

    this._syncScoreboard();

    const topFighter = [...this.fighters].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths)[0];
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
      : `${winner.name} CLAIMS THE CROWN`;
    this.dom.victorySub.textContent = `최종 스코어 — ${ARENA.FRAG_LIMIT} 프랙 토너먼트 종료 (${this._formatClock(
      this.matchTime
    )})`;

    const rowsHtml = sorted
      .map((f, idx) => {
        const kdRatio = f.deaths === 0 ? f.frags.toFixed(1) : (f.frags / f.deaths).toFixed(2);
        const rowClass = `${idx === 0 ? 'winner ' : ''}${f.isPlayer ? 'is-player-row' : ''}`.trim();
        return `
          <tr class="${rowClass}">
            <td class="col-rank">#${idx + 1}</td>
            <td class="col-name">${f.isPlayer ? '★ YOU (PLAYER)' : f.name}</td>
            <td class="col-k">${f.frags}K</td>
            <td class="col-d">${f.deaths}D</td>
            <td class="col-kd">${kdRatio}</td>
            <td class="col-ring">${f.ringOutKills || 0}</td>
          </tr>
        `;
      })
      .join('');

    this.dom.finalStandings.innerHTML = `
      <table class="standings-table" aria-label="Match Final Statistics">
        <thead>
          <tr>
            <th>RANK</th>
            <th>GLADIATOR</th>
            <th>KILLS</th>
            <th>DEATHS</th>
            <th>K/D</th>
            <th>RING-OUT</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    `;

    this.dom.victoryScreen.classList.remove('hidden');
  }

  _formatClock(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _computeTierLabel(y) {
    if (y < 820) return '5F';
    if (y < 1280) return '4F';
    if (y < 1760) return '3F';
    if (y < 2200) return '2F';
    return '1F';
  }

  _syncScoreboard() {
    const sorted = [...this.fighters].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths);
    const playerIdx = sorted.findIndex((f) => f.isPlayer);
    if (this.dom.playerRank && playerIdx >= 0) {
      this.dom.playerRank.textContent = `#${playerIdx + 1}`;
    }

    const headerHtml = `
      <div class="score-header">
        <span>RANK // GLADIATOR</span>
        <span>K / D</span>
      </div>
    `;

    const rowsHtml = sorted
      .map((f, idx) => {
        const invBadge =
          f.isInvincible && f.isInvincible()
            ? '<span class="s-inv-badge" title="30s Invincible Shield">🛡️</span>'
            : '';
        const hyperBadge =
          f.hasHyper && f.hasHyper()
            ? '<span class="s-hyper-badge" title="HYPER-CANON Carrier">☄️</span>'
            : '';
        const arcBadge =
          f.hasArc && f.hasArc() ? '<span class="s-arc-badge" title="ARC Carrier">⚡</span>' : '';
        const stateCls = invBadge
          ? 'is-invincible-carrier'
          : hyperBadge
          ? 'is-hyper-carrier'
          : arcBadge
          ? 'is-arc-carrier'
          : '';
        return `
        <div class="score-row ${f.isPlayer ? 'is-player' : ''} ${stateCls}">
          <span class="s-name"><em class="s-rank">#${idx + 1}</em> ${f.isPlayer ? '★ YOU' : f.name}${invBadge}${hyperBadge}${arcBadge}</span>
          <span class="s-kd"><b>${f.frags}K</b> <i class="s-sep">/</i> <span class="s-d">${f.deaths}D</span></span>
        </div>
      `;
      })
      .join('');

    this.dom.scoreboardMini.innerHTML = headerHtml + rowsHtml;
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
    if (this.dom.altitude) {
      this.dom.altitude.textContent = this._computeTierLabel(p.y);
    }
    this.dom.fallBanner.classList.add('hidden');

    // Sync Top-Center 30s Invincibility Gauge Banner (Player Buff OR Enemy Counter Warning!)
    if (this.dom.invBanner && this.dom.invBannerText && this.dom.invBarFill) {
      const invMask = this.fighters.map((f) => (f.isInvincible() ? '1' : '0')).join('');
      if (invMask !== this._lastInvMask) {
        this._lastInvMask = invMask;
        this._syncScoreboard();
      }

      if (p.isInvincible()) {
        const pct = Math.max(0, Math.min(100, (p.invincibleTimer / (p.invincibleMax || 30)) * 100));
        this.dom.invBanner.classList.remove('hidden', 'enemy-warning');
        this.dom.invBannerText.textContent = `🛡️ AEGIS INVINCIBLE // ${p.invincibleTimer.toFixed(1)}s (NORMAL DMG 0)`;
        this.dom.invBarFill.style.width = `${pct}%`;
      } else {
        const enemyInv = this.fighters.find((f) => !f.isPlayer && f.isInvincible());
        if (enemyInv) {
          const pct = Math.max(
            0,
            Math.min(100, (enemyInv.invincibleTimer / (enemyInv.invincibleMax || 30)) * 100)
          );
          this.dom.invBanner.classList.remove('hidden');
          this.dom.invBanner.classList.add('enemy-warning');
          this.dom.invBannerText.textContent = p.hasHyper()
            ? `☄️ FIRE HYPER-CANON TO SHATTER ${enemyInv.name}'S SHIELD (${enemyInv.invincibleTimer.toFixed(1)}s)!`
            : `⚠️ ${enemyInv.name} INVINCIBLE (${enemyInv.invincibleTimer.toFixed(1)}s) — GET ◀ HYPER-CANON!`;
          this.dom.invBarFill.style.width = `${pct}%`;
        } else {
          this.dom.invBanner.classList.add('hidden');
        }
      }
    }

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
        this.dom.announcer.style.color = '#90a4c2';
        this.dom.announcer.textContent = `DEPLOYING IN ${p.respawnTimer.toFixed(1)}s...`;
      } else {
        this.dom.announcer.textContent = '';
      }
    } else if (!p.alive && this.announcerTimer <= 0) {
      this.dom.announcer.style.color = '#90a4c2';
      this.dom.announcer.textContent = `DEPLOYING IN ${p.respawnTimer.toFixed(1)}s...`;
    }
  }

  _update(dt) {
    if (this.announcerTimer > 0) {
      this.announcerTimer -= dt;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.camera.update(dt * 0.25, this.player, this.viewportW, this.viewportH);
      return;
    }

    this.matchTime += dt;

    const world = {
      fighters: this.fighters,
      pickups: this.pickups,
      droppedWeapons: this.droppedWeapons,
      projectiles: this.projectiles,
      vfx: this.vfx,
      audio: this.audio,
      camera: this.camera,
      player: this.player,
      difficulty: this.difficulty,
      matchTime: this.matchTime,
      triggerHitStop: (sec) => this.triggerHitStop(sec),
      onKill: (killer, victim, method) => this._handleKill(killer, victim, method),
      onArcEvent: (type, actor, x, y, victim) => this._handleArcEvent(type, actor, x, y, victim),
    };

    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const ctrl = f.isPlayer
        ? this.input.samplePlayerControl(f, this.camera, this.viewportW, this.viewportH)
        : computeBotControl(f, this.fighters, this.pickups, dt, this.difficulty, this.droppedWeapons);
      updateFighterPhysics(f, ctrl, dt, world);
    }

    updateProjectiles(this.projectiles, this.fighters, dt, world);
    updateDroppedWeapons(this.droppedWeapons, this.fighters, dt, world);
    updatePickups(
      this.pickups,
      this.fighters,
      this.droppedWeapons,
      dt,
      this.vfx,
      this.audio,
      this.player,
      world.onArcEvent
    );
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
          droppedWeapons: this.droppedWeapons,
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
