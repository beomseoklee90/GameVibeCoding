// Main Commercial Game Controller, Fullscreen Manager (Native + Landscape Lock + iOS Fallback),
// Hit-Stop Freeze Controller, SVG Weapon Loadout HUD, Killfeed & Match Lifecycle

import {
  ARENA,
  COMBAT,
  CONQUEST_CONFIG,
  WEAPONS,
  BOT_ROSTER,
  ALLY_BOT_ROSTER,
  DIFFICULTY_PRESETS,
  DEFAULT_DIFFICULTY,
  MAPS,
  MAP_ORDER,
  DEFAULT_MAP_ID,
  setActiveMap,
  getActiveMap,
  isConquestMode,
} from './config.js';
import { SoundEngine } from './audio.js';
import { DynamicCamera } from './camera.js';
import { VFXSystem } from './vfx.js';
import {
  Fighter,
  createPickups,
  createSectors,
  isFighterInSector,
  updateSectors,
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
    this._lastMinuteWarned = -1;

    this.fighters = [];
    this.player = null;
    this.pickups = [];
    this.sectors = [];
    this.droppedWeapons = [];
    this.projectiles = [];

    this._cacheHudElements();
    this._buildWeaponRackUI();
    this._bindMenuAndFullscreen();
    this._initLegalAndCookieConsent();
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
      leftCrownLabel: document.getElementById('hud-left-label'),
      playerRank: document.getElementById('hud-player-rank'),
      altitude: document.getElementById('hud-altitude'),
      conquestBar: document.getElementById('conquest-hud-bar'),
      cqBlueCount: document.getElementById('cq-blue-count'),
      cqRedCount: document.getElementById('cq-red-count'),
      cqSectorPills: document.getElementById('cq-sector-pills'),
      cqCapturePrompt: document.getElementById('conquest-capture-prompt'),
      cqCapText: document.getElementById('cq-cap-text'),
      cqCapFill: document.getElementById('cq-cap-fill'),
      invBanner: document.getElementById('invincible-banner'),
      invBannerText: document.getElementById('inv-banner-text'),
      invBarFill: document.getElementById('inv-bar-fill'),
      fallBanner: document.getElementById('fall-alert-banner'),
      weaponRack: document.getElementById('weapon-rack'),
      activeWeaponReadout: document.getElementById('active-weapon-readout'),
      awIcon: document.getElementById('aw-icon'),
      awSlotBadge: document.getElementById('aw-slot-badge'),
      awName: document.getElementById('aw-name'),
      awCode: document.getElementById('aw-code'),
      awAmmo: document.getElementById('aw-ammo'),
      touchWeaponBtn: document.getElementById('btn-touch-weapon'),
      touchWeaponLabel: document.getElementById('touch-weapon-label'),
      touchWeaponAmmo: document.getElementById('touch-weapon-ammo'),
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
      legalModal: document.getElementById('legal-modal'),
      btnCloseLegal: document.getElementById('btn-close-legal'),
      btnCloseLegalBottom: document.getElementById('btn-close-legal-bottom'),
      chkCookieAnalytics: document.getElementById('chk-cookie-analytics'),
      chkCookieAds: document.getElementById('chk-cookie-ads'),
      btnCookieRejectOptional: document.getElementById('btn-cookie-reject-optional'),
      btnCookieSavePrefs: document.getElementById('btn-cookie-save-prefs'),
      btnCookieAcceptAllModal: document.getElementById('btn-cookie-accept-all-modal'),
      cookieSaveStatus: document.getElementById('cookie-save-status'),
      cookieBanner: document.getElementById('cookie-consent-banner'),
      btnCookieCustomize: document.getElementById('btn-cookie-customize'),
      btnCookieEssential: document.getElementById('btn-cookie-essential'),
      btnCookieAccept: document.getElementById('btn-cookie-accept'),
    };
  }

  _loadSavedMap() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qMap = params.get('map');
      if (qMap && MAPS[qMap]) return qMap;
      // Use hyperdrop_map_v3 so existing sessions open straight into the new Team Conquest mode!
      return localStorage.getItem('hyperdrop_map_v3') || DEFAULT_MAP_ID;
    } catch {
      return DEFAULT_MAP_ID;
    }
  }

  setMap(mapId, announceChange = false) {
    if (!MAPS[mapId]) return;
    this.mapKey = mapId;
    const spec = setActiveMap(mapId);
    try {
      localStorage.setItem('hyperdrop_map_v3', mapId);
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
    const isConquest = isConquestMode();
    const isMap2 = this.mapKey === 'trinity';
    const hasHyperWeapon = isConquest || isMap2;

    if (this.dom.arenaMode) {
      this.dom.arenaMode.textContent = `MAP ${spec.num} // ${spec.title}`;
    }
    if (this.dom.leftCrownLabel) {
      this.dom.leftCrownLabel.textContent = isConquest ? 'BLUE TERRITORY' : 'RANKING';
    }
    if (this.dom.conquestBar) {
      this.dom.conquestBar.classList.toggle('hidden', !isConquest);
    }
    if (!isConquest && this.dom.cqCapturePrompt) {
      this.dom.cqCapturePrompt.classList.add('hidden');
    }
    if (this.dom.btnMapSwitch) {
      this.dom.btnMapSwitch.textContent = spec.shortLabel;
      this.dom.btnMapSwitch.classList.toggle('is-conquest', isConquest);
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
    // Show 6th weapon slot (HYPER-CANON) on Conquest & Trinity Crossroads; hide on classic Coliseum
    if (this.weaponSlotEls) {
      WEAPONS.forEach((w, idx) => {
        if (w.map2Exclusive && this.weaponSlotEls[idx]) {
          this.weaponSlotEls[idx].classList.toggle('hidden', !hasHyperWeapon);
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
      btn.style.setProperty('--w-accent', w.color);
      btn.title = `[${w.key}] ${w.name} (${w.code})`;
      btn.innerHTML = `
        <div class="w-slot-top">
          <span class="w-slot-key">${w.key}</span>
          <span class="w-slot-ammo" id="w-ammo-${w.id}">${w.infinite ? '∞' : '0'}</span>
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
    this._announce('SHOOTING GUN VIBE // ENGAGE!', '#ffd43b');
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
      if (e.code === 'Escape') {
        if (this.dom.legalModal && !this.dom.legalModal.classList.contains('hidden')) {
          this.closeLegalModal();
          return;
        }
        if (this.running && !this.matchEnded) {
          this.paused = !this.paused;
          this.dom.overlayScreen.classList.toggle('hidden', !this.paused);
          this._resizeCanvas();
        }
      }
    });
  }

  _initLegalAndCookieConsent() {
    const CONSENT_KEY = 'hyperdrop_cookie_consent_v1';

    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
    } catch {
      saved = null;
    }

    if (this.dom.chkCookieAnalytics) {
      this.dom.chkCookieAnalytics.checked = saved ? Boolean(saved.analytics) : true;
    }
    if (this.dom.chkCookieAds) {
      this.dom.chkCookieAds.checked = saved ? Boolean(saved.ads) : false;
    }

    // Show bottom cookie consent bar on first visit until user chooses
    if (!saved && this.dom.cookieBanner) {
      this.dom.cookieBanner.classList.remove('hidden');
    }

    // Open legal modal to specific tab ('privacy' | 'cookies' | 'copyright')
    document.querySelectorAll('[data-legal-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.openLegalModal(btn.dataset.legalOpen || 'privacy');
      });
    });

    // Tab switching inside legal modal
    document.querySelectorAll('[data-legal-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this._switchLegalTab(tabBtn.dataset.legalTab || 'privacy');
      });
    });

    if (this.dom.btnCloseLegal) {
      this.dom.btnCloseLegal.addEventListener('click', () => this.closeLegalModal());
    }
    if (this.dom.btnCloseLegalBottom) {
      this.dom.btnCloseLegalBottom.addEventListener('click', () => this.closeLegalModal());
    }
    if (this.dom.legalModal) {
      this.dom.legalModal.addEventListener('click', (e) => {
        if (e.target === this.dom.legalModal) {
          this.closeLegalModal();
        }
      });
    }

    // Bottom Cookie Banner buttons
    if (this.dom.btnCookieCustomize) {
      this.dom.btnCookieCustomize.addEventListener('click', () => {
        this.openLegalModal('cookies');
      });
    }
    if (this.dom.btnCookieEssential) {
      this.dom.btnCookieEssential.addEventListener('click', () => {
        this._applyCookieConsent({ analytics: false, ads: false }, '필수 쿠키만 허용되었습니다.');
      });
    }
    if (this.dom.btnCookieAccept) {
      this.dom.btnCookieAccept.addEventListener('click', () => {
        this._applyCookieConsent({ analytics: true, ads: true }, '분석 및 향후 광고 쿠키에 모두 동의하셨습니다.');
      });
    }

    // Modal Cookie Preference buttons
    if (this.dom.btnCookieRejectOptional) {
      this.dom.btnCookieRejectOptional.addEventListener('click', () => {
        this._applyCookieConsent({ analytics: false, ads: false }, '✓ 필수 쿠키만 허용되도록 저장되었습니다 (GA4·광고 쿠키 비활성화).');
      });
    }
    if (this.dom.btnCookieSavePrefs) {
      this.dom.btnCookieSavePrefs.addEventListener('click', () => {
        const analytics = this.dom.chkCookieAnalytics ? this.dom.chkCookieAnalytics.checked : false;
        const ads = this.dom.chkCookieAds ? this.dom.chkCookieAds.checked : false;
        this._applyCookieConsent(
          { analytics, ads },
          `✓ 쿠키 설정이 저장되었습니다 (통계 분석: ${analytics ? '허용' : '거부'} / 향후 광고: ${ads ? '허용' : '거부'}).`
        );
      });
    }
    if (this.dom.btnCookieAcceptAllModal) {
      this.dom.btnCookieAcceptAllModal.addEventListener('click', () => {
        this._applyCookieConsent({ analytics: true, ads: true }, '✓ 모든 쿠키(통계 분석 및 향후 광고) 허용으로 저장되었습니다.');
      });
    }
  }

  _switchLegalTab(tabId) {
    document.querySelectorAll('[data-legal-tab]').forEach((btn) => {
      const active = btn.dataset.legalTab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    ['privacy', 'cookies', 'copyright'].forEach((id) => {
      const panel = document.getElementById(`legal-panel-${id}`);
      if (panel) {
        const active = id === tabId;
        panel.classList.toggle('active', active);
        panel.classList.toggle('hidden', !active);
      }
    });
  }

  openLegalModal(tabId = 'privacy') {
    if (!this.dom.legalModal) return;
    this._switchLegalTab(tabId);
    if (this.dom.cookieSaveStatus) {
      this.dom.cookieSaveStatus.textContent = '';
    }
    this.dom.legalModal.classList.remove('hidden');
  }

  closeLegalModal() {
    if (!this.dom.legalModal) return;
    this.dom.legalModal.classList.add('hidden');
  }

  _applyCookieConsent({ analytics, ads }, statusMessage = '') {
    const payload = {
      necessary: true,
      analytics: Boolean(analytics),
      ads: Boolean(ads),
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem('hyperdrop_cookie_consent_v1', JSON.stringify(payload));
    } catch {
      // Ignore storage quota / private mode restriction
    }

    if (this.dom.chkCookieAnalytics) {
      this.dom.chkCookieAnalytics.checked = payload.analytics;
    }
    if (this.dom.chkCookieAds) {
      this.dom.chkCookieAds.checked = payload.ads;
    }

    // Live Google Consent Mode v2 update + best-effort _ga cookie cleanup when analytics is revoked
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', {
        analytics_storage: payload.analytics ? 'granted' : 'denied',
        ad_storage: payload.ads ? 'granted' : 'denied',
        ad_user_data: payload.ads ? 'granted' : 'denied',
        ad_personalization: payload.ads ? 'granted' : 'denied',
      });
    }

    if (!payload.analytics && typeof document !== 'undefined') {
      document.cookie.split(';').forEach((raw) => {
        const name = raw.split('=')[0].trim();
        if (name.startsWith('_ga') || name === '_gid') {
          document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        }
      });
    }

    if (this.dom.cookieBanner) {
      this.dom.cookieBanner.classList.add('hidden');
    }
    if (this.dom.cookieSaveStatus && statusMessage) {
      this.dom.cookieSaveStatus.textContent = statusMessage;
    }
  }

  resetMatch() {
    this.vfx.clear();
    this.projectiles.length = 0;
    this.droppedWeapons.length = 0;
    this.pickups = createPickups();
    this.sectors = createSectors();
    this.fighters = [];
    this.matchTime = 0;
    this.hitStopTimer = 0;
    this.matchEnded = false;
    this._lastInvMask = '';
    this._lastMinuteWarned = -1;
    this.dom.killfeed.innerHTML = '';

    const isConquest = isConquestMode();

    // Create Player Gladiator (BLUE Team in Conquest Mode, null in FFA)
    this.player = new Fighter({
      id: 0,
      name: 'PLAYER',
      isPlayer: true,
      team: isConquest ? 'blue' : null,
      color: '#00d2ff',
      visor: '#ffd43b',
    });
    this.fighters.push(this.player);

    let nextId = 1;
    if (isConquest) {
      // Spawn 3 Allied BLUE Bots (4 BLUE total including PLAYER)
      ALLY_BOT_ROSTER.forEach((cfg) => {
        this.fighters.push(
          new Fighter({
            id: nextId++,
            name: cfg.name,
            isPlayer: false,
            team: 'blue',
            color: cfg.color,
            visor: cfg.visor,
            skill: cfg.skill,
          })
        );
      });
    }

    // Spawn 4 Enemy RED Bots (or 4 FFA Bots)
    BOT_ROSTER.forEach((cfg) => {
      this.fighters.push(
        new Fighter({
          id: nextId++,
          name: cfg.name,
          isPlayer: false,
          team: isConquest ? 'red' : null,
          color: isConquest ? '#ff2a54' : cfg.color,
          visor: isConquest ? '#ffd43b' : cfg.visor,
          skill: cfg.skill,
        })
      );
    });

    this.fighters.forEach((f) => f.spawn(this.fighters, this.sectors));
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
    this.dom.announcer.style.setProperty('--announcer-accent', color);
    this.dom.announcer.classList.toggle('is-empty', !text);
    this.announcerTimer = 1.45;
  }

  _pushFeedItem(htmlText, extraClass = '') {
    if (!this.dom.killfeed) return;
    const item = document.createElement('div');
    item.className = `kill-item${extraClass ? ` ${extraClass}` : ''}`;
    item.innerHTML = htmlText;
    this.dom.killfeed.prepend(item);
    while (this.dom.killfeed.children.length > 2) {
      this.dom.killfeed.removeChild(this.dom.killfeed.lastChild);
    }
    setTimeout(() => {
      if (item.parentNode === this.dom.killfeed) {
        item.remove();
      }
    }, 2800);
  }

  _handleArcEvent(type, actor, x, y, extra = null) {
    if (type === 'sector_captured' && extra) {
      const sec = extra.sector || extra;
      const isBlue = sec.owner === 'blue';
      const teamLabel = isBlue ? 'BLUE TEAM' : 'RED TEAM';
      const actorTag = extra.playerInvolved ? 'YOU' : actor ? (actor.isPlayer ? 'YOU' : actor.name) : teamLabel;
      this._pushFeedItem(
        `<span>🚩 [${teamLabel} FORTIFIED [${sec.id}] ${sec.name}!] (${actorTag})</span>`,
        isBlue ? 'conquest-blue-event' : 'conquest-red-event'
      );
      if (extra.playerInvolved || (actor && actor.isPlayer)) {
        this._announce(`🚩 SECTOR [${sec.id}] ${sec.name} FORTIFIED!`, '#00e5ff');
      } else if (isBlue) {
        this._announce(`🚩 BLUE CAPTURED [${sec.id}] ${sec.name}!`, '#00e5ff');
      } else {
        this._announce(`⚠️ RED CAPTURED [${sec.id}] ${sec.name}!`, '#ff2a54');
      }
    } else if (type === 'shield_breaker') {
      const victim = extra;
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
      } else if (this.player && this.player.isEnemy(actor)) {
        this._announce(`⚠️ ${actor.name} IS INVINCIBLE! GET ◀ HYPER-CANON!`, '#ffd43b');
        this.vfx.spawnFloatingText(actor.x, actor.y - 50, '🛡️ 30s INVINCIBLE!', '#ffd43b', 18);
      } else {
        this._announce(`🛡️ ALLY ${actor.name} ACTIVATED 30s AEGIS!`, '#00e5ff');
      }
    } else if (type === 'invincible_spawn') {
      this._pushFeedItem('<span>🛡️ [30s INVINCIBLE CORE READY!]</span>', 'invincible-event');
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
      this._pushFeedItem('<span>☄️ [HYPER-CANON RETURNED TO SHRINE!]</span>', 'hyper-event');
      this._announce('☄️ [HYPER-CANON RETURNED TO SHRINE!]', '#ff1e56');
      this.vfx.spawnFloatingText(x, y - 34, '☄️ HYPER RESPAWNED!', '#ff1e56', 18);
    } else if (type === 'hyper_spawn') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON READY AT WEST SHRINE!]</span>', 'hyper-event');
    } else if (type === 'hyper_depleted') {
      this._pushFeedItem('<span>☄️ [HYPER-CANON DEPLETED // RECHARGING]</span>', 'hyper-event');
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

  _handleKill(killer, victim, methodLabel, isTeamKill = false) {
    const isSpike = methodLabel.includes('SPIKE');
    const isFall =
      methodLabel.includes('FALL') || methodLabel.includes('RING') || methodLabel.includes('LANDING');
    const involvesPlayer = (killer && killer.isPlayer) || (victim && victim.isPlayer);
    const killerTag = killer ? (killer.isPlayer ? 'YOU' : killer.name) : null;
    const victimTag = victim.isPlayer ? 'YOU' : victim.name;

    if (isTeamKill) {
      const tkHtml = `<span>⚠️ ${killerTag || 'ALLY'} [TEAMKILL · ${methodLabel}] ${victimTag}</span>`;
      this._pushFeedItem(tkHtml, 'teamkill-event');
      if (killer && killer.isPlayer) {
        this._announce(`⚠️ TEAMKILL! WATCH FRIENDLY FIRE!`, '#ff9d1c');
      } else if (victim.isPlayer) {
        this._announce(`⚠️ FRIENDLY FIRE BY ${killerTag}!`, '#ff9d1c');
      }
    } else {
      const extraClass = `${isFall || isSpike ? 'fall-death ' : ''}${
        involvesPlayer ? 'player-involved' : ''
      }`.trim();
      const displayMethod = isSpike ? '⚡ SPIKED!' : methodLabel;
      const html = killerTag
        ? `<span class="kf-killer">${killerTag}</span> <span class="kf-method">[${displayMethod}]</span> <span class="kf-victim">${victimTag}</span>`
        : `<span class="kf-victim">${victimTag}</span> <span class="kf-method">[${displayMethod}]</span>`;
      this._pushFeedItem(html, extraClass);

      if (killer && killer.isPlayer) {
        if (isSpike) this._announce('⚡ SPIKED! +1 FRAG', '#ff7b25');
        else if (killer.streak === 2) this._announce('DOUBLE FRAG!', '#ffd43b');
        else if (killer.streak === 3) this._announce('MULTI FRAG!!', '#ff9d1c');
        else if (killer.streak === 5) this._announce('RAMPAGE!!', '#00e5ff');
        else if (killer.streak >= 7) this._announce('GODLIKE GLADIATOR!!!', '#ff2a54');
        else if (isFall) this._announce('RING-OUT! +1 FRAG', '#16f48b');
      } else if (victim.isPlayer) {
        if (isSpike) {
          this._announce('⚡ SPIKED! WATCH THE NEON TRAPS!', '#ff7b25');
        } else if (methodLabel === 'RING OUT') {
          this._announce('RING OUT! WATCH THE LEDGE!', '#ff2a54');
        }
      }
    }

    this._syncScoreboard();

    // IMPORTANT: In Team Conquest Mode, match NEVER ends on Frag Limit — ONLY when the 10-minute timer reaches 00:00!
    if (!isConquestMode()) {
      const topFighter = [...this.fighters].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths)[0];
      if (topFighter && topFighter.frags >= ARENA.FRAG_LIMIT && !this.matchEnded) {
        this._finishMatch(topFighter);
      }
    }
  }

  // Final Judgment for 10-Minute Team Conquest Mode:
  // Strictly determined by which team owns MORE territories when the 10:00 clock expires!
  // (Tie-breaker: cumulative sector hold seconds, then total team enemy kills)
  _finishConquestMatch() {
    if (this.matchEnded) return;
    this.matchEnded = true;
    this.paused = true;

    const blueSectors = this.sectors.filter((s) => s.owner === 'blue').length;
    const redSectors = this.sectors.filter((s) => s.owner === 'red').length;
    const neutralSectors = this.sectors.length - blueSectors - redSectors;

    const blueHoldSec = this.sectors.reduce((acc, s) => acc + (s.blueHoldSec || 0), 0);
    const redHoldSec = this.sectors.reduce((acc, s) => acc + (s.redHoldSec || 0), 0);

    const blueKills = this.fighters
      .filter((f) => f.team === 'blue')
      .reduce((acc, f) => acc + f.frags, 0);
    const redKills = this.fighters
      .filter((f) => f.team === 'red')
      .reduce((acc, f) => acc + f.frags, 0);

    let winningTeam = 'draw';
    let tieBreakNote = '';
    if (blueSectors > redSectors) {
      winningTeam = 'blue';
    } else if (redSectors > blueSectors) {
      winningTeam = 'red';
    } else if (Math.abs(blueHoldSec - redHoldSec) > 0.5) {
      winningTeam = blueHoldSec > redHoldSec ? 'blue' : 'red';
      tieBreakNote = ` · 동률 거점 누적 점유시간 우세 (${Math.round(blueHoldSec)}s vs ${Math.round(redHoldSec)}s)`;
    } else if (blueKills !== redKills) {
      winningTeam = blueKills > redKills ? 'blue' : 'red';
      tieBreakNote = ` · 동률 팀 킬 우세 (${blueKills}K vs ${redKills}K)`;
    }

    if (winningTeam === 'blue') {
      this.dom.victoryTitle.textContent = 'VICTORY // BLUE TEAM CONQUEST!';
      this.dom.victoryTitle.style.color = '#00e5ff';
    } else if (winningTeam === 'red') {
      this.dom.victoryTitle.textContent = 'DEFEAT // RED TEAM DOMINATED';
      this.dom.victoryTitle.style.color = '#ff4d79';
    } else {
      this.dom.victoryTitle.textContent = 'DRAW // FRONTLINE STALEMATE';
      this.dom.victoryTitle.style.color = '#ffd43b';
    }

    this.dom.victorySub.textContent = `10:00 제한시간 종료 최종 영토 — BLUE ${blueSectors}거점 vs RED ${redSectors}거점 (중립 ${neutralSectors})${tieBreakNote}`;

    const sorted = [...this.fighters].sort((a, b) => {
      if (winningTeam !== 'draw' && a.team !== b.team) {
        return a.team === winningTeam ? -1 : 1;
      }
      return (b.captures || 0) * 3 + b.frags - ((a.captures || 0) * 3 + a.frags) || a.deaths - b.deaths;
    });

    const rowsHtml = sorted
      .map((f) => {
        const teamBadge =
          f.team === 'blue'
            ? '<span style="color:#00e5ff">BLUE</span>'
            : '<span style="color:#ff4d79">RED ◆</span>';
        const isWinTeam = f.team === winningTeam;
        const rowClass = `${isWinTeam ? 'winner ' : ''}${f.isPlayer ? 'is-player-row' : ''}`.trim();
        return `
          <tr class="${rowClass}">
            <td class="col-rank">${teamBadge}</td>
            <td class="col-name">${f.isPlayer ? '★ YOU (PLAYER)' : f.name}</td>
            <td class="col-k">🚩 ${f.captures || 0}</td>
            <td class="col-k">${f.frags}K</td>
            <td class="col-d">${f.deaths}D</td>
            <td class="col-ring">${f.teamKills || 0} TK</td>
          </tr>
        `;
      })
      .join('');

    this.dom.finalStandings.innerHTML = `
      <table class="standings-table" aria-label="Conquest Final Territory & Squad Statistics">
        <thead>
          <tr>
            <th>TEAM</th>
            <th>GLADIATOR</th>
            <th>CAPTURES</th>
            <th>KILLS</th>
            <th>DEATHS</th>
            <th>TEAMKILLS</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
    `;

    this.dom.victoryScreen.classList.remove('hidden');
  }

  _finishMatch(winner) {
    this.matchEnded = true;
    this.paused = true;

    const sorted = [...this.fighters].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths);
    this.dom.victoryTitle.style.color = '';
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
    const clamped = Math.max(0, sec);
    const m = Math.floor(clamped / 60);
    const s = Math.floor(clamped % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  _computeTierLabel(y) {
    if (isConquestMode()) {
      if (y < 760) return '6F';
      if (y < 1300) return '5F';
      if (y < 1800) return '4F';
      if (y < 2320) return '3F';
      if (y < 2840) return '2F';
      return '1F';
    }
    if (y < 820) return '5F';
    if (y < 1280) return '4F';
    if (y < 1760) return '3F';
    if (y < 2200) return '2F';
    return '1F';
  }

  _renderFighterScoreRow(f, rankLabel) {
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
    const teamCls = f.team === 'blue' ? 'team-blue' : f.team === 'red' ? 'team-red' : '';
    const capTag = isConquestMode() && (f.captures || 0) > 0 ? ` <b style="color:#16f48b">🚩${f.captures}</b>` : '';
    const displayName = f.isPlayer ? '★ YOU' : f.team === 'red' ? `◆ ${f.name}` : f.name;
    return `
      <div class="score-row ${f.isPlayer ? 'is-player' : ''} ${teamCls} ${stateCls}">
        <span class="s-name"><em class="s-rank">${rankLabel}</em> ${displayName}${invBadge}${hyperBadge}${arcBadge}${capTag}</span>
        <span class="s-kd"><b>${f.frags}K</b> <i class="s-sep">/</i> <span class="s-d">${f.deaths}D</span></span>
      </div>
    `;
  }

  _syncScoreboard() {
    if (isConquestMode()) {
      const blueCount = this.sectors.filter((s) => s.owner === 'blue').length;
      const redCount = this.sectors.filter((s) => s.owner === 'red').length;
      if (this.dom.playerRank) {
        this.dom.playerRank.textContent = `${blueCount} / ${this.sectors.length}`;
      }

      const blues = this.fighters
        .filter((f) => f.team === 'blue')
        .sort((a, b) => (b.captures || 0) * 2 + b.frags - ((a.captures || 0) * 2 + a.frags));
      const reds = this.fighters
        .filter((f) => f.team === 'red')
        .sort((a, b) => (b.captures || 0) * 2 + b.frags - ((a.captures || 0) * 2 + a.frags));

      const html = `
        <div class="score-header">
          <span>SQUAD // CONQUEST</span>
          <span>K / D</span>
        </div>
        <div class="score-team-divider blue-div">
          <span>▲ BLUE ALLIES</span>
          <span>${blueCount} SECTORS</span>
        </div>
        ${blues.map((f, i) => this._renderFighterScoreRow(f, `B${i + 1}`)).join('')}
        <div class="score-team-divider red-div">
          <span>◆ RED ENEMIES</span>
          <span>${redCount} SECTORS</span>
        </div>
        ${reds.map((f, i) => this._renderFighterScoreRow(f, `R${i + 1}`)).join('')}
      `;
      this.dom.scoreboardMini.innerHTML = html;
      return;
    }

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

    const rowsHtml = sorted.map((f, idx) => this._renderFighterScoreRow(f, `#${idx + 1}`)).join('');
    this.dom.scoreboardMini.innerHTML = headerHtml + rowsHtml;
  }

  _syncConquestHUD() {
    if (!isConquestMode() || !this.dom.conquestBar) return;

    let blueCount = 0;
    let redCount = 0;
    const pillsHtml = this.sectors
      .map((s) => {
        if (s.owner === 'blue') blueCount++;
        else if (s.owner === 'red') redCount++;
        const ownerCls =
          s.owner === 'blue' ? 'owner-blue' : s.owner === 'red' ? 'owner-red' : 'owner-neutral';
        const capCls = s.progress > 0 || s.contested ? ' is-capturing' : '';
        return `<span class="cq-pill ${ownerCls}${capCls}" title="[${s.id}] ${s.name}">${s.id}</span>`;
      })
      .join('');

    if (this.dom.cqBlueCount) this.dom.cqBlueCount.textContent = String(blueCount);
    if (this.dom.cqRedCount) this.dom.cqRedCount.textContent = String(redCount);
    if (this.dom.cqSectorPills) this.dom.cqSectorPills.innerHTML = pillsHtml;
    if (this.dom.playerRank) {
      this.dom.playerRank.textContent = `${blueCount} / ${this.sectors.length}`;
    }

    // Check if human player is currently inside any sector!
    if (this.dom.cqCapturePrompt && this.player && this.player.alive) {
      const capMax = CONQUEST_CONFIG.CAPTURE_TIME_SEC || 10.0;
      const insideSec = this.sectors.find((s) => isFighterInSector(this.player, s)) || null;

      if (insideSec) {
        this.dom.cqCapturePrompt.classList.remove('hidden');
        this.dom.cqCapturePrompt.classList.toggle('is-contested', Boolean(insideSec.contested));

        if (insideSec.contested) {
          this.dom.cqCapText.textContent = `⚔️ [${insideSec.id}] ${insideSec.name} CONTESTED! CLEAR ENEMIES!`;
          this.dom.cqCapFill.style.width = `${(insideSec.progress / capMax) * 100}%`;
        } else if (insideSec.owner === 'blue') {
          this.dom.cqCapText.textContent = `🛡️ [${insideSec.id}] ${insideSec.name} FORTIFIED (+HP/+ARMOR GARRISON)`;
          this.dom.cqCapFill.style.width = '100%';
        } else {
          const pct = Math.max(0, Math.min(100, (insideSec.progress / capMax) * 100));
          this.dom.cqCapText.textContent = `🚩 CAPTURING [${insideSec.id}] ${insideSec.name} // ${insideSec.progress.toFixed(
            1
          )}s / ${capMax.toFixed(0)}s (STAY INSIDE!)`;
          this.dom.cqCapFill.style.width = `${pct}%`;
        }
      } else {
        this.dom.cqCapturePrompt.classList.add('hidden');
      }
    } else if (this.dom.cqCapturePrompt) {
      this.dom.cqCapturePrompt.classList.add('hidden');
    }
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

    if (isConquestMode()) {
      const remaining = Math.max(0, CONQUEST_CONFIG.MATCH_DURATION_SEC - this.matchTime);
      this.dom.timer.textContent = this._formatClock(remaining);
      this.dom.timer.classList.toggle('urgent-clock', remaining <= 60);
      this._syncConquestHUD();
    } else {
      this.dom.timer.textContent = this._formatClock(this.matchTime);
      this.dom.timer.classList.remove('urgent-clock');
    }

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
        const enemyInv = this.fighters.find((f) => p.isEnemy(f) && f.isInvincible());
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
    const currentAmmoVal = currentWeapon.infinite ? '∞' : String(p.ammo[p.weaponId]);
    const isLowAmmo = !currentWeapon.infinite && p.ammo[p.weaponId] <= Math.max(2, Math.ceil((currentWeapon.pickupAmmo || 6) * 0.3));

    if (this.dom.activeWeaponReadout) {
      if (this._lastRenderedWeaponId !== p.weaponId) {
        this._lastRenderedWeaponId = p.weaponId;
        this.dom.activeWeaponReadout.style.setProperty('--aw-color', currentWeapon.color);
        if (this.dom.awIcon) {
          this.dom.awIcon.style.color = currentWeapon.color;
          this.dom.awIcon.innerHTML = WEAPON_HUD_SVGS[p.weaponId] || '';
        }
        if (this.dom.awSlotBadge) {
          this.dom.awSlotBadge.textContent = `KEY ${currentWeapon.key}`;
        }
        if (this.dom.awName) {
          this.dom.awName.textContent = currentWeapon.name;
        }
        if (this.dom.awCode) {
          this.dom.awCode.textContent = currentWeapon.code;
        }
      }
      if (this.dom.awAmmo) {
        this.dom.awAmmo.textContent = currentWeapon.infinite ? '∞ INF' : `${currentAmmoVal}발`;
        this.dom.awAmmo.classList.toggle('low-ammo', isLowAmmo);
      }
    }

    if (this.dom.touchWeaponLabel) {
      this.dom.touchWeaponLabel.textContent = currentWeapon.code;
    }
    if (this.dom.touchWeaponAmmo) {
      this.dom.touchWeaponAmmo.textContent = currentWeapon.infinite ? '∞ INF' : `${currentAmmoVal} AMMO`;
    }
    if (this.dom.touchWeaponBtn) {
      this.dom.touchWeaponBtn.style.borderColor = currentWeapon.color;
    }

    for (let i = 0; i < WEAPONS.length; i++) {
      const slotEl = this.weaponSlotEls[i];
      const unlocked = p.unlocked[i] && (WEAPONS[i].infinite || p.ammo[i] > 0);
      slotEl.classList.toggle('locked', !unlocked);
      slotEl.classList.toggle('active', p.weaponId === i);
      const ammoEl = document.getElementById(`w-ammo-${i}`);
      if (ammoEl) {
        ammoEl.textContent = WEAPONS[i].infinite ? '∞' : String(p.ammo[i]);
      }
    }

    if (this.announcerTimer <= 0 && this.dom.announcer.textContent !== '') {
      if (!p.alive) {
        this.dom.announcer.style.color = '#90a4c2';
        this.dom.announcer.style.setProperty('--announcer-accent', '#90a4c2');
        this.dom.announcer.textContent = `DEPLOYING IN ${p.respawnTimer.toFixed(1)}s...`;
        this.dom.announcer.classList.remove('is-empty');
      } else {
        this.dom.announcer.textContent = '';
        this.dom.announcer.classList.add('is-empty');
      }
    } else if (!p.alive && this.announcerTimer <= 0) {
      this.dom.announcer.style.color = '#90a4c2';
      this.dom.announcer.style.setProperty('--announcer-accent', '#90a4c2');
      this.dom.announcer.textContent = `DEPLOYING IN ${p.respawnTimer.toFixed(1)}s...`;
      this.dom.announcer.classList.remove('is-empty');
    } else if (this.announcerTimer > 0 && this.announcerTimer < 0.38) {
      this.dom.announcer.style.opacity = String(Math.max(0.15, (this.announcerTimer / 0.38) * 0.78));
    } else if (this.announcerTimer >= 0.38) {
      this.dom.announcer.style.opacity = '0.78';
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
      sectors: this.sectors,
      droppedWeapons: this.droppedWeapons,
      projectiles: this.projectiles,
      vfx: this.vfx,
      audio: this.audio,
      camera: this.camera,
      player: this.player,
      difficulty: this.difficulty,
      matchTime: this.matchTime,
      triggerHitStop: (sec) => this.triggerHitStop(sec),
      onKill: (killer, victim, method, isTeamKill) =>
        this._handleKill(killer, victim, method, isTeamKill),
      onArcEvent: (type, actor, x, y, extra) => this._handleArcEvent(type, actor, x, y, extra),
    };

    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const ctrl = f.isPlayer
        ? this.input.samplePlayerControl(f, this.camera, this.viewportW, this.viewportH)
        : computeBotControl(
            f,
            this.fighters,
            this.pickups,
            dt,
            this.difficulty,
            this.droppedWeapons,
            this.sectors
          );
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

    if (isConquestMode()) {
      updateSectors(this.sectors, this.fighters, dt, world);

      const remaining = CONQUEST_CONFIG.MATCH_DURATION_SEC - this.matchTime;
      if (remaining <= 60 && remaining > 59 && this._lastMinuteWarned !== 60) {
        this._lastMinuteWarned = 60;
        this._announce('⏱️ 60 SECONDS REMAINING! HOLD TERRITORIES!', '#ffd43b');
      } else if (remaining <= 10 && remaining > 9 && this._lastMinuteWarned !== 10) {
        this._lastMinuteWarned = 10;
        this._announce('⏱️ FINAL 10 SECONDS!!', '#ff2a54');
      }

      // Match ends STRICTLY when the 10-minute timer reaches 00:00 (NEVER early even if all 7 sectors are owned!)
      if (this.matchTime >= CONQUEST_CONFIG.MATCH_DURATION_SEC && !this.matchEnded) {
        this._syncHUD();
        this._finishConquestMatch();
        return;
      }
    }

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
          sectors: this.sectors,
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
