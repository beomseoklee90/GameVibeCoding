// Unified Mobile Dual-Stick + Action Buttons Touch Input AND PC Keyboard/Mouse Controller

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
    this.mouseScreenX = window.innerWidth * 0.65;
    this.mouseScreenY = window.innerHeight * 0.5;
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.usingTouchAim = false;

    // Mobile Touch Left Stick (Move + Upward Jump flick)
    this.moveStick = {
      touchId: null,
      originX: 0,
      originY: 0,
      dx: 0,
      dy: 0,
      upJumpTriggered: false,
    };

    // Mobile Touch Right Stick (360 Aim + Auto-Fire)
    this.aimStick = {
      touchId: null,
      originX: 0,
      originY: 0,
      dx: 0,
      dy: 0,
      angle: 0,
      active: false,
    };

    // Mobile Touch Action Buttons
    this.touchBoostHeld = false;

    this._bindKeyboardMouse();
    this._bindTouchControls();
  }

  _unlock() {
    if (this.onAudioUnlock) this.onAudioUnlock();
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
      this.touchBoostHeld = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      this.mouseScreenX = e.clientX;
      this.mouseScreenY = e.clientY;
      this.usingTouchAim = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this._unlock();
      this.usingTouchAim = false;
      this.mouseScreenX = e.clientX;
      this.mouseScreenY = e.clientY;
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
      this._unlock();
      if (touchLayer) touchLayer.classList.add('touch-active');
    };

    const maxRadius = 46;

    // Left Virtual Joystick: Horizontal movement + Upward Jump + Downward Drop
    if (moveZone) {
      moveZone.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          if (this.moveStick.touchId !== null) return;
          const t = e.changedTouches[0];
          const rect = moveBase.getBoundingClientRect();
          this.moveStick.touchId = t.identifier;
          this.moveStick.originX = rect.left + rect.width * 0.5;
          this.moveStick.originY = rect.top + rect.height * 0.5;
          this._updateMoveStick(t.clientX, t.clientY, maxRadius, moveKnob);
        },
        { passive: false }
      );

      moveZone.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.moveStick.touchId) {
              this._updateMoveStick(t.clientX, t.clientY, maxRadius, moveKnob);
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
      };
      moveZone.addEventListener('touchend', endMoveStick, { passive: false });
      moveZone.addEventListener('touchcancel', endMoveStick, { passive: false });
    }

    // Right Virtual Joystick: 360 Aim & Automatic Firing
    if (aimZone) {
      aimZone.addEventListener(
        'touchstart',
        (e) => {
          e.preventDefault();
          markTouchActive();
          if (this.aimStick.touchId !== null) return;
          const t = e.changedTouches[0];
          const rect = aimBase.getBoundingClientRect();
          this.aimStick.touchId = t.identifier;
          this.aimStick.originX = rect.left + rect.width * 0.5;
          this.aimStick.originY = rect.top + rect.height * 0.5;
          this.usingTouchAim = true;
          this._updateAimStick(t.clientX, t.clientY, maxRadius, aimKnob);
        },
        { passive: false }
      );

      aimZone.addEventListener(
        'touchmove',
        (e) => {
          e.preventDefault();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            if (t.identifier === this.aimStick.touchId) {
              this._updateAimStick(t.clientX, t.clientY, maxRadius, aimKnob);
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
            aimKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      aimZone.addEventListener('touchend', endAimStick, { passive: false });
      aimZone.addEventListener('touchcancel', endAimStick, { passive: false });
    }

    // Action Button 1: Booster / Retro-Thrust (supports both tap dash AND continuous hold retro-brake!)
    if (btnBoost) {
      const pressBoost = (e) => {
        e.preventDefault();
        markTouchActive();
        this.boostTapQueued = true;
        this.touchBoostHeld = true;
        btnBoost.classList.add('pressed');
      };
      const releaseBoost = (e) => {
        e.preventDefault();
        this.touchBoostHeld = false;
        btnBoost.classList.remove('pressed');
      };
      btnBoost.addEventListener('touchstart', pressBoost, { passive: false });
      btnBoost.addEventListener('touchend', releaseBoost, { passive: false });
      btnBoost.addEventListener('touchcancel', releaseBoost, { passive: false });
      btnBoost.addEventListener('mousedown', pressBoost);
      btnBoost.addEventListener('mouseup', releaseBoost);
      btnBoost.addEventListener('mouseleave', releaseBoost);
    }

    // Action Button 2: High Jump (3~4 floor escape leap)
    if (btnHighJump) {
      const pressHighJump = (e) => {
        e.preventDefault();
        markTouchActive();
        this.highJumpQueued = true;
        btnHighJump.classList.add('pressed');
        setTimeout(() => btnHighJump.classList.remove('pressed'), 140);
      };
      btnHighJump.addEventListener('touchstart', pressHighJump, { passive: false });
      btnHighJump.addEventListener('mousedown', pressHighJump);
    }

    // Action Button 3: Weapon Swap
    if (btnWeapon) {
      const pressSwap = (e) => {
        e.preventDefault();
        markTouchActive();
        this.weaponCycleQueued = 1;
        btnWeapon.classList.add('pressed');
        setTimeout(() => btnWeapon.classList.remove('pressed'), 140);
      };
      btnWeapon.addEventListener('touchstart', pressSwap, { passive: false });
      btnWeapon.addEventListener('mousedown', pressSwap);
    }
  }

  _updateMoveStick(clientX, clientY, maxRadius, knobEl) {
    let rawX = clientX - this.moveStick.originX;
    let rawY = clientY - this.moveStick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > maxRadius) {
      rawX = (rawX / dist) * maxRadius;
      rawY = (rawY / dist) * maxRadius;
    }
    this.moveStick.dx = rawX / maxRadius;
    this.moveStick.dy = rawY / maxRadius;
    knobEl.style.transform = `translate(${rawX.toFixed(1)}px, ${rawY.toFixed(1)}px)`;

    // Flick stick upward past -0.52 triggers jump cleanly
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
    let rawX = clientX - this.aimStick.originX;
    let rawY = clientY - this.aimStick.originY;
    const dist = Math.hypot(rawX, rawY);
    if (dist > maxRadius) {
      rawX = (rawX / dist) * maxRadius;
      rawY = (rawY / dist) * maxRadius;
    }
    this.aimStick.dx = rawX / maxRadius;
    this.aimStick.dy = rawY / maxRadius;
    knobEl.style.transform = `translate(${rawX.toFixed(1)}px, ${rawY.toFixed(1)}px)`;

    if (dist > 10) {
      this.aimStick.angle = Math.atan2(rawY, rawX);
      this.aimStick.active = true;
    } else {
      this.aimStick.active = false;
    }
  }

  samplePlayerControl(player, camera, viewportW, viewportH) {
    // Weapon switching
    if (this.directWeaponSelect >= 0) {
      player.selectWeapon(this.directWeaponSelect);
      this.directWeaponSelect = -1;
    }
    if (this.weaponCycleQueued !== 0) {
      player.cycleWeapon(this.weaponCycleQueued);
      this.weaponCycleQueued = 0;
    }

    // Horizontal move: combine keyboard A/D/Arrows + Left Touch Joystick
    let kbX = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;
    const moveX = Math.abs(this.moveStick.dx) > 0.12 ? this.moveStick.dx : kbX;

    // Drop down through semi-solid platform
    const dropDown =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.moveStick.dy > 0.64;

    // Aim Angle: Touch right stick OR Mouse world cursor
    let aimAngle = player.aimAngle;
    if (this.usingTouchAim) {
      if (this.aimStick.active) {
        aimAngle = this.aimStick.angle;
      } else if (Math.abs(moveX) > 0.2) {
        aimAngle = moveX >= 0 ? 0 : Math.PI;
      }
    } else {
      const worldMouse = camera.screenToWorld(this.mouseScreenX, this.mouseScreenY, viewportW, viewportH);
      aimAngle = Math.atan2(worldMouse.y - (player.y - 6), worldMouse.x - player.x);
    }

    const boostHeld =
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.mouseDownRight ||
      this.touchBoostHeld;

    const firing = this.mouseDownLeft || this.aimStick.active;

    const ctrl = {
      moveX,
      jumpPressed: this.jumpQueued,
      highJumpPressed: this.highJumpQueued,
      boostPressed: this.boostTapQueued,
      boostHeld,
      dropDown,
      firing,
      aimAngle,
    };

    // Reset single-frame impulse triggers
    this.jumpQueued = false;
    this.highJumpQueued = false;
    this.boostTapQueued = false;

    return ctrl;
  }
}
