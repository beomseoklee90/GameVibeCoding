// Dynamic Vertical Arena Camera: Smooth follow, high-altitude / fast-fall auto zoom-out, and trauma screen shake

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
    this.shakeAmount = Math.min(34, Math.max(this.shakeAmount, intensity));
  }

  snapTo(targetX, targetY) {
    this.x = targetX;
    this.y = targetY;
  }

  update(dt, player, viewportW, viewportH) {
    if (!player) return;

    // Responsive base scale so mobile small screens & desktop large monitors see balanced arena area
    const refDiagonal = Math.hypot(viewportW, viewportH);
    const screenScale = Math.max(0.62, Math.min(1.08, refDiagonal / 1380));

    // Calculate altitude factor (higher up = wider view of floor and lower enemies)
    const altitudeFromFloor = Math.max(0, ARENA.FLOOR_Y - player.y);
    const altitudeRatio = Math.min(1, altitudeFromFloor / 1750);

    // Calculate velocity factor (high jump / terminal fall speed = zoom out rapidly to spot landing pad!)
    const verticalSpeed = Math.abs(player.vy);
    const speedRatio = Math.min(1, Math.max(0, (verticalSpeed - 380) / (PHYSICS.LETHAL_FALL_SPEED - 200)));

    const zoomOutFactor = Math.max(altitudeRatio * 0.34, speedRatio * 0.42);
    this.targetZoom = screenScale * (1.0 - zoomOutFactor);

    // Zoom out faster when falling fast so player always sees the red ground warning marker
    const zoomLerp = player.vy > PHYSICS.WARN_FALL_SPEED * 0.8 ? 6.5 : 3.4;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * zoomLerp);

    // Look-ahead downward when falling rapidly, or slightly toward aim direction
    const aimBiasX = Math.cos(player.aimAngle || 0) * 85;
    const fallLookAheadY = player.vy > 300 ? Math.min(280, player.vy * 0.22) : player.vy * 0.06;

    const desiredX = player.x + aimBiasX;
    const desiredY = player.y - 35 + fallLookAheadY;

    this.x += (desiredX - this.x) * Math.min(1, dt * 8.5);
    this.y += (desiredY - this.y) * Math.min(1, dt * 8.5);

    // Clamp camera softly inside outer arena bounds
    const halfViewW = (viewportW * 0.5) / this.zoom;
    const halfViewH = (viewportH * 0.5) / this.zoom;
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
  }

  screenToWorld(screenX, screenY, viewportW, viewportH) {
    const wx = (screenX - viewportW * 0.5) / this.zoom + this.x;
    const wy = (screenY - viewportH * 0.5) / this.zoom + this.y;
    return { x: wx, y: wy };
  }

  applyTransform(ctx, viewportW, viewportH) {
    ctx.translate(viewportW * 0.5 + this.offsetX, viewportH * 0.5 + this.offsetY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.x, -this.y);
  }
}
