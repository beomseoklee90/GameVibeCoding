// Dynamic Vertical Arena Camera: Smooth follow, high-altitude / fast-fall auto zoom-out, and trauma screen shake
// Includes strict finite-number guards so transient 0x0 resize or bad coordinates can never poison world/screen transforms.

import { ARENA, PHYSICS } from './config.js';

export class DynamicCamera {
  constructor() {
    this.x = ARENA.WIDTH * 0.5;
    this.y = ARENA.FLOOR_Y - 220;
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.shakeAmount = 0;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  addShake(intensity) {
    if (!Number.isFinite(intensity) || intensity <= 0) return;
    this.shakeAmount = Math.min(34, Math.max(this.shakeAmount, intensity));
  }

  snapTo(targetX, targetY) {
    if (Number.isFinite(targetX)) this.x = targetX;
    if (Number.isFinite(targetY)) this.y = targetY;
  }

  _recoverIfInvalid() {
    if (!Number.isFinite(this.x)) this.x = ARENA.WIDTH * 0.5;
    if (!Number.isFinite(this.y)) this.y = ARENA.FLOOR_Y - 220;
    if (!Number.isFinite(this.zoom) || this.zoom < 0.25) this.zoom = 0.85;
    if (!Number.isFinite(this.targetZoom) || this.targetZoom < 0.25) this.targetZoom = 0.85;
    if (!Number.isFinite(this.shakeAmount)) this.shakeAmount = 0;
    if (!Number.isFinite(this.offsetX)) this.offsetX = 0;
    if (!Number.isFinite(this.offsetY)) this.offsetY = 0;
  }

  update(dt, player, viewportW, viewportH) {
    this._recoverIfInvalid();
    if (!player || !Number.isFinite(dt) || dt <= 0) return;

    const safeW = Number.isFinite(viewportW) && viewportW > 60 ? viewportW : 960;
    const safeH = Number.isFinite(viewportH) && viewportH > 60 ? viewportH : 540;
    const px = Number.isFinite(player.x) ? player.x : this.x;
    const py = Number.isFinite(player.y) ? player.y : this.y;
    const pvy = Number.isFinite(player.vy) ? player.vy : 0;
    const pAim = Number.isFinite(player.aimAngle) ? player.aimAngle : 0;

    // Responsive base scale so mobile small screens & desktop large monitors see balanced arena area
    const refDiagonal = Math.hypot(safeW, safeH);
    const screenScale = Math.max(0.62, Math.min(1.08, refDiagonal / 1380));

    // Calculate altitude factor (scales dynamically for both 2600px FFA and 3400px Grand Conquest maps!)
    const altitudeFromFloor = Math.max(0, ARENA.FLOOR_Y - py);
    const maxAltitudeSpan = Math.max(1750, ARENA.FLOOR_Y - 620);
    const altitudeRatio = Math.min(1, altitudeFromFloor / maxAltitudeSpan);

    // Calculate velocity factor (high jump / terminal fall speed = zoom out rapidly to spot landing pad!)
    const verticalSpeed = Math.abs(pvy);
    const speedRatio = Math.min(1, Math.max(0, (verticalSpeed - 380) / (PHYSICS.LETHAL_FALL_SPEED - 200)));

    const zoomOutFactor = Math.max(altitudeRatio * 0.36, speedRatio * 0.42);
    this.targetZoom = Math.max(0.32, screenScale * (1.0 - zoomOutFactor));

    // Zoom out faster when falling fast so player always sees the red ground warning marker
    const zoomLerp = pvy > PHYSICS.WARN_FALL_SPEED * 0.8 ? 6.5 : 3.4;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * zoomLerp);
    this.zoom = Math.max(0.32, Math.min(1.5, this.zoom));

    // Look-ahead downward when falling rapidly, or slightly toward aim direction
    const aimBiasX = Math.cos(pAim) * 85;
    const fallLookAheadY = pvy > 300 ? Math.min(280, pvy * 0.22) : pvy * 0.06;

    const desiredX = px + aimBiasX;
    const desiredY = py - 35 + fallLookAheadY;

    this.x += (desiredX - this.x) * Math.min(1, dt * 8.5);
    this.y += (desiredY - this.y) * Math.min(1, dt * 8.5);

    // Clamp camera softly inside outer arena bounds
    const halfViewW = (safeW * 0.5) / this.zoom;
    const halfViewH = (safeH * 0.5) / this.zoom;
    const marginX = 240;
    const minX = Math.min(ARENA.WIDTH * 0.5, halfViewW - marginX);
    const maxX = Math.max(ARENA.WIDTH * 0.5, ARENA.WIDTH + marginX - halfViewW);
    this.x = Math.max(minX, Math.min(maxX, this.x));

    const minY = Math.min(ARENA.HEIGHT * 0.5, halfViewH - 220);
    const maxY = Math.max(ARENA.HEIGHT * 0.5, ARENA.FLOOR_Y + 340 - halfViewH);
    this.y = Math.max(minY, Math.min(maxY, this.y));

    // Decay screen shake
    if (this.shakeAmount > 0.1) {
      const angle = Math.random() * Math.PI * 2;
      this.offsetX = Math.cos(angle) * this.shakeAmount;
      this.offsetY = Math.sin(angle) * this.shakeAmount;
      this.shakeAmount *= Math.pow(0.0015, dt);
    } else {
      this.shakeAmount = 0;
      this.offsetX = 0;
      this.offsetY = 0;
    }

    this._recoverIfInvalid();
  }

  screenToWorld(screenX, screenY, viewportW, viewportH) {
    this._recoverIfInvalid();
    const safeW = Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 960;
    const safeH = Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 540;
    const sx = Number.isFinite(screenX) ? screenX : safeW * 0.5 + 100;
    const sy = Number.isFinite(screenY) ? screenY : safeH * 0.5;
    const wx = (sx - safeW * 0.5) / this.zoom + this.x;
    const wy = (sy - safeH * 0.5) / this.zoom + this.y;
    return { x: wx, y: wy };
  }

  applyTransform(ctx, viewportW, viewportH) {
    this._recoverIfInvalid();
    const safeW = Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 960;
    const safeH = Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 540;
    ctx.translate(safeW * 0.5 + this.offsetX, safeH * 0.5 + this.offsetY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
