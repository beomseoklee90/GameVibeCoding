// Metal Slug-style Combat Juice: Shell casings bouncing on platforms, muzzle flashes, shockwave rings, smoke, lightning arcs, and crater explosions

import { PHYSICS, PLATFORMS } from './config.js';

export class VFXSystem {
  constructor() {
    this.particles = [];
    this.casings = [];
    this.shockwaves = [];
    this.muzzleFlashes = [];
    this.lightningBolts = [];
    this.floatingTexts = [];
  }

  clear() {
    this.particles.length = 0;
    this.casings.length = 0;
    this.shockwaves.length = 0;
    this.muzzleFlashes.length = 0;
    this.lightningBolts.length = 0;
    this.floatingTexts.length = 0;
  }

  spawnMuzzleFlash(x, y, angle, color = '#ffe57f', scale = 1) {
    this.muzzleFlashes.push({
      x,
      y,
      angle,
      color,
      scale,
      life: 0.065,
      maxLife: 0.065,
    });
  }

  spawnShellCasing(x, y, facingDir, isShotgun = false) {
    if (this.casings.length > 120) this.casings.shift();
    this.casings.push({
      x,
      y,
      vx: -facingDir * (95 + Math.random() * 140),
      vy: -240 - Math.random() * 160,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 26,
      color: isShotgun ? '#ff4757' : '#ffd43b',
      w: isShotgun ? 8 : 6,
      h: isShotgun ? 4 : 3,
      bounces: 0,
      life: 2.8,
    });
  }

  spawnHitSparks(x, y, normalAngle, color = '#ffd43b', count = 10) {
    for (let i = 0; i < count; i++) {
      const a = normalAngle + (Math.random() - 0.5) * 1.6;
      const spd = 140 + Math.random() * 380;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3.5,
        color: i % 3 === 0 ? '#ffffff' : color,
        gravity: 680,
        drag: 2.4,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.44,
        shape: 'spark',
      });
    }
  }

  spawnBoosterFlame(x, y, dirX, dirY, isRetro = false) {
    const count = isRetro ? 4 : 12;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.65;
      const baseAngle = Math.atan2(dirY, dirX) + spread;
      const spd = (isRetro ? 240 : 380) + Math.random() * 240;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd,
        size: (isRetro ? 5 : 7) + Math.random() * 5,
        color: Math.random() > 0.35 ? '#00e5ff' : '#ff9d1c',
        gravity: -40,
        drag: 4.5,
        life: 0.16 + Math.random() * 0.14,
        maxLife: 0.3,
        shape: 'circle',
      });
    }
  }

  spawnExplosion(x, y, radius = 140, color = '#ff6b35', isNova = false) {
    this.shockwaves.push({
      x,
      y,
      r: 14,
      maxR: radius * 1.08,
      color: isNova ? '#ffd43b' : color,
      lineWidth: isNova ? 10 : 7,
      life: 0.28,
      maxLife: 0.28,
    });

    // Metal Slug chunky fireball + dark smoke + flying embers
    const fireCount = isNova ? 34 : 22;
    for (let i = 0; i < fireCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * (radius * 2.6);
      const firePalette = isNova
        ? ['#ffffff', '#ffd43b', '#ff9d1c', '#00e5ff']
        : ['#ffffff', '#ffe066', '#ff7b25', '#e63946'];
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 8 + Math.random() * (isNova ? 18 : 13),
        color: firePalette[i % firePalette.length],
        gravity: 220,
        drag: 3.6,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
        shape: 'circle',
      });
    }

    // Rising thick smoke puffs
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 160;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        size: 14 + Math.random() * 16,
        color: 'rgba(42, 52, 70, 0.85)',
        gravity: -120,
        drag: 2.2,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        shape: 'circle',
      });
    }
  }

  // Huge Metal Slug "CRATERED!" Fall-Death Impact Dust + Explosion + Debris
  spawnFallCraterExplosion(x, y) {
    this.shockwaves.push({
      x,
      y,
      r: 18,
      maxR: 260,
      color: '#ff2a54',
      lineWidth: 11,
      life: 0.36,
      maxLife: 0.36,
    });

    // Horizontal ground dust tsunami left & right
    for (let i = 0; i < 36; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = side * (160 + Math.random() * 540);
      const vy = -40 - Math.random() * 340;
      this.particles.push({
        x: x + side * Math.random() * 24,
        y: y - 4,
        vx,
        vy,
        size: 10 + Math.random() * 18,
        color: i % 3 === 0 ? '#ff4757' : i % 2 === 0 ? '#ffd43b' : '#cbd5e1',
        gravity: 540,
        drag: 2.5,
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
        shape: 'circle',
      });
    }

    // Metallic shrapnel chunks flying upward
    for (let i = 0; i < 20; i++) {
      const angle = -Math.PI * (0.12 + Math.random() * 0.76);
      const spd = 320 + Math.random() * 580;
      this.particles.push({
        x,
        y: y - 8,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 5 + Math.random() * 5,
        color: '#ffffff',
        gravity: 1280,
        drag: 0.8,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        shape: 'spark',
      });
    }

    this.spawnFloatingText(x, y - 42, 'CRATERED!!', '#ff2a54', 24);
  }

  spawnLightningArc(x1, y1, x2, y2) {
    const segments = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 26;
      segments.push({
        x: x1 + (x2 - x1) * t + jitter,
        y: y1 + (y2 - y1) * t + jitter,
      });
    }
    this.lightningBolts.push({
      segments,
      life: 0.075,
      maxLife: 0.075,
    });
  }

  spawnFloatingText(x, y, text, color = '#ffd43b', size = 15) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      vy: -75,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  update(dt) {
    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Bouncing Shell Casings
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.casings.splice(i, 1);
        continue;
      }
      const prevY = c.y;
      c.vy += PHYSICS.GRAVITY * 0.88 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;

      if (c.vy > 0 && c.bounces < 3) {
        for (let j = 0; j < PLATFORMS.length; j++) {
          const pl = PLATFORMS[j];
          if (c.x >= pl.x && c.x <= pl.x + pl.w && prevY <= pl.y && c.y >= pl.y) {
            c.y = pl.y;
            c.vy = -c.vy * 0.46;
            c.vx *= 0.68;
            c.vRot *= 0.6;
            c.bounces++;
            break;
          }
        }
      }
    }

    // Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      s.r = 14 + (s.maxR - 14) * (1 - Math.pow(1 - progress, 3));
    }

    // Muzzle flashes
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life -= dt;
      if (this.muzzleFlashes[i].life <= 0) {
        this.muzzleFlashes.splice(i, 1);
      }
    }

    // Lightning
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) {
        this.lightningBolts.splice(i, 1);
      }
    }

    // Floating Damage / Alert Texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
    }
  }

  render(ctx) {
    // Shell casings
    for (let i = 0; i < this.casings.length; i++) {
      const c = this.casings[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }

    // Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillRect(-p.size * 1.4, -p.size * 0.38, p.size * 2.8, p.size * 0.76);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * alpha), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Shockwaves
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Muzzle flashes
    for (let i = 0; i < this.muzzleFlashes.length; i++) {
      const m = this.muzzleFlashes[i];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.scale(m.scale, m.scale);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(4, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Arc Lightning Bolts
    for (let i = 0; i < this.lightningBolts.length; i++) {
      const b = this.lightningBolts[i];
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      b.segments.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Floating combat text
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.3);
      ctx.font = `700 ${ft.size}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090d16';
      ctx.fillText(ft.text, ft.x + 2, ft.y + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
