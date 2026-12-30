// Unified Mobile Dual-Stick + Action Buttons Touch Input AND PC Keyboard/Mouse Controller
// Protected against mobile synthetic mouse events (0,0 / NaN), missed touchend stick states, and multi-touch conflicts.

export class InputController {
  constructor(canvas, onAudioUnlock) {
    this.canvas = canvas;
    this.onAudioUnlock = onAudioUnlock;

    // Keyboard state
    this.keys = new Set();
    this.jumpQueued = false;
    this.highJumpQueued = false;
    this.boostTapQueued = false;
    this.weaponCycleQueued = 0;
    this.directWeaponSelect = -1;

    // Mouse state
    this.mouseScreenX = (window.innerWidth || 960) * 0.65;
    this.mouseScreenY = (window.innerHeight || 540) * 0.5;
    this.hasMouseMoved = false;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.usingTouchAim = false;
    this.lastTouchTime = 0;

    // Mobile Touch Left Stick (Move + Upward Jump flick)
    this.moveStick = {
      touchId: null,
      originX: 0,
      originY: 0,
      dx: 0,
      dy: 0,
      upJumpTriggered: false,
    };

    // Mobile Touch Right Stick (360 Aim + Auto-Fire; tap center = straight horizontal fire, tilt = full 360° aim!)
    this.aimStick = {
      touchId: null,
      originX: 0,
      originY: 0,
      dx: 0,
      dy: 0,
      angle: 0,
      active: false,
      hasDirection: false,
    };

    // Mobile Touch Action Buttons
    this.touchBoostHeld = false;
    this.boostTouchId = null;

    this._bindKeyboardMouse();
    this._bindTouchControls();
  }

  _unlock() {
    if (this.onAudioUnlock) this.onAudioUnlock();
  }

  _isRecentTouch() {
    return performance.now() - this.lastTouchTime < 850;
  }

  _resetAllTouches() {
    const moveKnob = document.getElementById('stick-move-knob');
    const aimKnob = document.getElementById('stick-aim-knob');
    const btnBoost = document.getElementById('btn-touch-boost');

    this.moveStick.touchId = null;
    this.moveStick.dx = 0;
    this.moveStick.dy = 0;
    this.moveStick.upJumpTriggered = false;
    if (moveKnob) moveKnob.style.transform = 'translate(0px, 0px)';

    this.aimStick.touchId = null;
    this.aimStick.dx = 0;
    this.aimStick.dy = 0;
    this.aimStick.active = false;
    this.aimStick.hasDirection = false;
    if (aimKnob) aimKnob.style.transform = 'translate(0px, 0px)';

    this.touchBoostHeld = false;
    this.boostTouchId = null;
    if (btnBoost) btnBoost.classList.remove('pressed');
  }

  _bindKeyboardMouse() {
    window.addEventListener('keydown', (e) => {
      this._unlock();
      const code = e.code;

      if (!this.keys.has(code)) {
        if (code === 'KeyW' || code === 'Space' || code === 'ArrowUp') {
          this.jumpQueued = true;
        }
        if (code === 'KeyE' || code === 'KeyQ') {
          this.highJumpQueued = true;
        }
        if (code === 'ShiftLeft' || code === 'ShiftRight') {
          this.boostTapQueued = true;
        }
        if (code === 'Digit1') this.directWeaponSelect = 0;
        if (code === 'Digit2') this.directWeaponSelect = 1;
        if (code === 'Digit3') this.directWeaponSelect = 2;
        if (code === 'Digit4') this.directWeaponSelect = 3;
        if (code === 'Digit5') this.directWeaponSelect = 4;
        if (code === 'Digit6') this.directWeaponSelect = 5;
      }

      this.keys.add(code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this._resetAllTouches();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.mouseDownLeft = false;
        this.mouseDownRight = false;
        this._resetAllTouches();
      }
    });

    this.canvas.addEventListener('mousemove', (e) => {
      // Ignore synthetic mouse events emitted by mobile touch browsers!
      if (this._isRecentTouch()) return;
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        this.mouseScreenX = e.clientX;
        this.mouseScreenY = e.clientY;
        this.hasMouseMoved = true;
        this.usingTouchAim = false;
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this._isRecentTouch()) return;
      this._unlock();
      this.usingTouchAim = false;
      if (Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
        this.mouseScreenX = e.clientX;
        this.mouseScreenY = e.clientY;
        this.hasMouseMoved = true;
      }
      if (e.button === 0) {
        this.mouseDownLeft = true;
      } else if (e.button === 2) {
        this.mouseDownRight = true;
        this.boostTapQueued = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouseDownLeft = false;
      if (e.button === 2) this.mouseDownRight = false;
    });

    // Any touch on canvas marks touch mode so PC cursor logic won't hijack mobile aim
    this.canvas.addEventListener(
      'touchstart',
      () => {
        this.lastTouchTime = performance.now();
        this.usingTouchAim = true;
        this._unlock();
      },
      { passive: true }
    );

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > 4) {
          this.weaponCycleQueued = e.deltaY > 0 ? 1 : -1;
        }
      },
      { passive: true }
    );
  }

  _bindTouchControls() {
    const touchLayer = document.getElementById('touch-controls');
    const moveZone = document.getElementById('stick-move-zone');
    const moveBase = document.getElementById('stick-move-base');
    const moveKnob = document.getElementById('stick-move-knob');

    const aimZone = document.getElementById('stick-aim-zone');
    const aimBase = document.getElementById('stick-aim-base');
    const aimKnob = document.getElementById('stick-aim-knob');

    const btnBoost = document.getElementById('btn-touch-boost');
    const btnHighJump = document.getElementById('btn-touch-highjump');
    const btnWeapon = document.getElementById('btn-touch-weapon');

    const markTouchActive = () => {
      this.lastTouchTime = performance.now();
      this.usingTouchAim = true;
      this._unlock();
      if (touchLayer) touchLayer.classList.add('touch-active');
    };

    const getStickMaxRadius = (baseEl, ratio = 0.36) => {
      if (!baseEl) return 48;
      const w = baseEl.getBoundingClientRect().width;
      return w > 20 ? Math.round(w * ratio) : 48;
    };

    // Strict Multi-Touch Isolation: pick ONLY an unclaimed touch whose target belongs to `zoneEl`
    // so pressing Jump / High-Jump / Move Stick simultaneously with Aim Stick NEVER leaks an upper-Y coordinate into Aim!
    const pickZoneTouch = (e, zoneEl) => {
      const isClaimed = (id) =>
        id === this.moveStick.touchId ||
        id === this.aimStick.touchId ||
        id === this.boostTouchId;

      if (e.targetTouches && e.targetTouches.length > 0) {
        for (let i = 0; i < e.targetTouches.length; i++) {
          const t = e.targetTouches[i];
          if (!isClaimed(t.identifier)) return t;
        }
      }
      if (e.changedTouches) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (!isClaimed(t.identifier) && (!zoneEl || !t.target || zoneEl.contains(t.target))) {
            return t;
          }
        }
      }
      return null;
    };

    // Reconcile active touch IDs globally so if Android/iOS drops a touchend during swipe/gesture, sticks never freeze!
    const reconcileTouches = (e) => {
      if (!e.touches) return;
      const activeIds = new Set();
      for (let i = 0; i < e.touches.length; i++) {
        activeIds.add(e.touches[i].identifier);
      }

      if (this.moveStick.touchId !== null && !activeIds.has(this.moveStick.touchId)) {
        this.moveStick.touchId = null;
        this.moveStick.dx = 0;
        this.moveStick.dy = 0;
        this.moveStick.upJumpTriggered = false;
        if (moveKnob) moveKnob.style.transform = 'translate(0px, 0px)';
      }

      if (this.aimStick.touchId !== null && !activeIds.has(this.aimStick.touchId)) {
        this.aimStick.touchId = null;
        this.aimStick.dx = 0;
        this.aimStick.dy = 0;
        this.aimStick.active = false;
        this.aimStick.hasDirection = false;
        if (aimKnob) aimKnob.style.transform = 'translate(0px, 0px)';
      }

      if (this.boostTouchId !== null && !activeIds.has(this.boostTouchId)) {
        this.boostTouchId = null;
        this.touchBoostHeld = false;
        if (btnBoost) btnBoost.classList.remove('pressed');
      }
    };

    window.addEventListener('touchend', reconcileTouches, { passive: true });
    window.addEventListener('touchcancel', reconcileTouches, { passive: true });

    // Left Virtual Joystick: Horizontal movement + Upward Jump + Downward Drop
    if (moveZone) {
      moveZone.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          reconcileTouches(e);
          if (this.moveStick.touchId !== null) return;
          const t = pickZoneTouch(e, moveZone);
          if (!t) return;
          const rect = moveBase.getBoundingClientRect();
          this.moveStick.touchId = t.identifier;
          this.moveStick.originX = rect.left + rect.width * 0.5;
          this.moveStick.originY = rect.top + rect.height * 0.5;
          this.moveStick.radius = getStickMaxRadius(moveBase);
          this._updateMoveStick(t.clientX, t.clientY, this.moveStick.radius, moveKnob);
        },
        { passive: false }
      );

      moveZone.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
          this.lastTouchTime = performance.now();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.moveStick.touchId) {
              this._updateMoveStick(
                t.clientX,
                t.clientY,
                this.moveStick.radius || getStickMaxRadius(moveBase),
                moveKnob
              );
            }
          }
        },
        { passive: false }
      );

      const endMoveStick = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.moveStick.touchId) {
            this.moveStick.touchId = null;
            this.moveStick.dx = 0;
            this.moveStick.dy = 0;
            this.moveStick.upJumpTriggered = false;
            moveKnob.style.transform = 'translate(0px, 0px)';
          }
        }
        reconcileTouches(e);
      };
      moveZone.addEventListener('touchend', endMoveStick, { passive: false });
      moveZone.addEventListener('touchcancel', endMoveStick, { passive: false });
    }

    // Right Virtual Joystick: 360° Aim & Automatic Firing
    if (aimZone) {
      aimZone.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          reconcileTouches(e);
          if (this.aimStick.touchId !== null) return;
          const t = pickZoneTouch(e, aimZone);
          if (!t) return;
          const rect = aimBase.getBoundingClientRect();
          this.aimStick.touchId = t.identifier;
          this.aimStick.originX = rect.left + rect.width * 0.5;
          this.aimStick.originY = rect.top + rect.height * 0.5;
          this.aimStick.radius = getStickMaxRadius(aimBase);
          this.aimStick.active = true;
          this.aimStick.hasDirection = false;
          this.usingTouchAim = true;
          this._updateAimStick(t.clientX, t.clientY, this.aimStick.radius, aimKnob);
        },
        { passive: false }
      );

      aimZone.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
          this.lastTouchTime = performance.now();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.aimStick.touchId) {
              this._updateAimStick(
                t.clientX,
                t.clientY,
                this.aimStick.radius || getStickMaxRadius(aimBase),
                aimKnob
              );
            }
          }
        },
        { passive: false }
      );

      const endAimStick = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.aimStick.touchId) {
            this.aimStick.touchId = null;
            this.aimStick.dx = 0;
            this.aimStick.dy = 0;
            this.aimStick.active = false;
            this.aimStick.hasDirection = false;
            aimKnob.style.transform = 'translate(0px, 0px)';
          }
        }
        reconcileTouches(e);
      };
      aimZone.addEventListener('touchend', endAimStick, { passive: false });
      aimZone.addEventListener('touchcancel', endAimStick, { passive: false });
    }

    // Action Button 1: Booster / Retro-Thrust
    if (btnBoost) {
      btnBoost.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          const t = pickZoneTouch(e, btnBoost);
          if (t) this.boostTouchId = t.identifier;
          this.boostTapQueued = true;
          this.touchBoostHeld = true;
          btnBoost.classList.add('pressed');
        },
        { passive: false }
      );
      const releaseTouchBoost = (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (this.boostTouchId === null || e.changedTouches[i].identifier === this.boostTouchId) {
            this.boostTouchId = null;
            this.touchBoostHeld = false;
            btnBoost.classList.remove('pressed');
          }
        }
        reconcileTouches(e);
      };
      btnBoost.addEventListener('touchend', releaseTouchBoost, { passive: false });
      btnBoost.addEventListener('touchcancel', releaseTouchBoost, { passive: false });

      btnBoost.addEventListener('mousedown', (e) => {
        if (this._isRecentTouch()) return;
        e.preventDefault();
        this._unlock();
        this.boostTapQueued = true;
        this.touchBoostHeld = true;
        btnBoost.classList.add('pressed');
      });
      const releaseMouseBoost = () => {
        if (this._isRecentTouch()) return;
        this.touchBoostHeld = false;
        btnBoost.classList.remove('pressed');
      };
      btnBoost.addEventListener('mouseup', releaseMouseBoost);
      btnBoost.addEventListener('mouseleave', releaseMouseBoost);
    }

    // Action Button 2: High Jump
    if (btnHighJump) {
      btnHighJump.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          this.highJumpQueued = true;
          btnHighJump.classList.add('pressed');
          setTimeout(() => btnHighJump.classList.remove('pressed'), 140);
        },
        { passive: false }
      );
      btnHighJump.addEventListener('mousedown', (e) => {
        if (this._isRecentTouch()) return;
        e.preventDefault();
        this._unlock();
        this.highJumpQueued = true;
        btnHighJump.classList.add('pressed');
        setTimeout(() => btnHighJump.classList.remove('pressed'), 140);
      });
    }

    // Action Button 3: Weapon Swap
    if (btnWeapon) {
      btnWeapon.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          this.weaponCycleQueued = 1;
          btnWeapon.classList.add('pressed');
          setTimeout(() => btnWeapon.classList.remove('pressed'), 140);
        },
        { passive: false }
      );
      btnWeapon.addEventListener('mousedown', (e) => {
        if (this._isRecentTouch()) return;
        e.preventDefault();
        this._unlock();
        this.weaponCycleQueued = 1;
        btnWeapon.classList.add('pressed');
        setTimeout(() => btnWeapon.classList.remove('pressed'), 140);
      });
    }
  }

  _updateMoveStick(clientX, clientY, maxRadius, knobEl) {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY) || !Number.isFinite(this.moveStick.originX)) {
      return;
    }
    let rawX = clientX - this.moveStick.originX;
    let rawY = clientY - this.moveStick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > maxRadius && dist > 0) {
      rawX = (rawX / dist) * maxRadius;
      rawY = (rawY / dist) * maxRadius;
    }
    this.moveStick.dx = rawX / maxRadius;
    this.moveStick.dy = rawY / maxRadius;
    knobEl.style.transform = `translate(${rawX.toFixed(1)}px, ${rawY.toFixed(1)}px)`;

    if (this.moveStick.dy < -0.52) {
      if (!this.moveStick.upJumpTriggered) {
        this.jumpQueued = true;
        this.moveStick.upJumpTriggered = true;
      }
    } else if (this.moveStick.dy > -0.25) {
      this.moveStick.upJumpTriggered = false;
    }
  }

  _updateAimStick(clientX, clientY, maxRadius, knobEl) {
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY) || !Number.isFinite(this.aimStick.originX)) {
      return;
    }
    let rawX = clientX - this.aimStick.originX;
    let rawY = clientY - this.aimStick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > maxRadius && dist > 0) {
      rawX = (rawX / dist) * maxRadius;
      rawY = (rawY / dist) * maxRadius;
    }
    this.aimStick.dx = rawX / maxRadius;
    this.aimStick.dy = rawY / maxRadius;
    knobEl.style.transform = `translate(${rawX.toFixed(1)}px, ${rawY.toFixed(1)}px)`;

    // Holding anywhere on the aim button keeps firing active;
    // tilting > 6px aims in full 360° (up, horizontal, diagonal-down, straight-down),
    // while tapping/holding center fires straight horizontally in the facing direction!
    this.aimStick.active = this.aimStick.touchId !== null;
    if (dist > 6) {
      const ang = Math.atan2(rawY, rawX);
      if (Number.isFinite(ang)) {
        this.aimStick.angle = ang;
        this.aimStick.hasDirection = true;
      }
    } else {
      this.aimStick.hasDirection = false;
    }
  }

  samplePlayerControl(player, camera, viewportW, viewportH) {
    if (this.directWeaponSelect >= 0) {
      player.selectWeapon(this.directWeaponSelect);
      this.directWeaponSelect = -1;
    }
    if (this.weaponCycleQueued !== 0) {
      player.cycleWeapon(this.weaponCycleQueued);
      this.weaponCycleQueued = 0;
    }

    let kbX = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    const stickX = Number.isFinite(this.moveStick.dx) ? this.moveStick.dx : 0;
    const moveX = Math.abs(stickX) > 0.12 ? stickX : kbX;

    const dropDown =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.moveStick.dy > 0.64;

    const defaultHorizontalAngle =
      Math.abs(moveX) > 0.12 ? (moveX >= 0 ? 0 : Math.PI) : player.facing < 0 ? Math.PI : 0;

    let aimAngle = defaultHorizontalAngle;
    if (this.usingTouchAim) {
      if (this.aimStick.active && this.aimStick.hasDirection && Number.isFinite(this.aimStick.angle)) {
        aimAngle = this.aimStick.angle;
      } else {
        // Center tap on fire stick OR not actively tilting aim stick -> level horizontal aim (never stuck pointing up!)
        aimAngle = defaultHorizontalAngle;
      }
    } else if (this.hasMouseMoved) {
      const worldMouse = camera.screenToWorld(this.mouseScreenX, this.mouseScreenY, viewportW, viewportH);
      const computedAngle = Math.atan2(worldMouse.y - (player.y - 6), worldMouse.x - player.x);
      if (Number.isFinite(computedAngle)) {
        aimAngle = computedAngle;
      }
    }

    const boostHeld =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.mouseDownRight ||
      this.touchBoostHeld;

    const kbFire = this.keys.has('KeyJ') || this.keys.has('KeyK') || this.keys.has('Enter');
    const firing = this.mouseDownLeft || this.aimStick.active || kbFire;

    const ctrl = {
      moveX: Number.isFinite(moveX) ? moveX : 0,
      jumpPressed: this.jumpQueued,
      highJumpPressed: this.highJumpQueued,
      boostPressed: this.boostTapQueued,
      boostHeld,
      dropDown,
      firing,
      aimAngle: Number.isFinite(aimAngle) ? aimAngle : 0,
      usingTouchAim: this.usingTouchAim,
    };

    this.jumpQueued = false;
    this.highJumpQueued = false;
    this.boostTapQueued = false;

    return ctrl;
  }
}
