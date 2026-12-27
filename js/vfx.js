// Commercial Arcade Combat VFX Engine
// Metallic brass/crimson shell casings with primer detail, star-cross muzzle flares, additive plasma fireballs,
// multi-ring shockwaves, jagged electric arcs, and Metal Slug style crater eruptions.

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
      life: 0.068,
      maxLife: 0.068,
    });
  }

  spawnShellCasing(x, y, facingDir, isShotgun = false) {
    if (this.casings.length > 130) this.casings.shift();
    this.casings.push({
      x,
      y,
      vx: -facingDir * (105 + Math.random() * 145),
      vy: -250 - Math.random() * 165,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 28,
      isShotgun,
      w: isShotgun ? 9 : 7,
      h: isShotgun ? 4.2 : 3.2,
      bounces: 0,
      life: 2.8,
    });
  }

  spawnHitSparks(x, y, normalAngle, color = '#ffd43b', count = 11) {
    for (let i = 0; i < count; i++) {
      const a = normalAngle + (Math.random() - 0.5) * 1.65;
      const spd = 150 + Math.random() * 410;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.8 + Math.random() * 3.8,
        color: i % 3 === 0 ? '#ffffff' : color,
        gravity: 680,
        drag: 2.4,
        life: 0.22 + Math.random() * 0.22,
        maxLife: 0.44,
        shape: 'spark',
        additive: true,
      });
    }
  }

  spawnBoosterFlame(x, y, dirX, dirY, isRetro = false) {
    const count = isRetro ? 5 : 14;
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.65;
      const baseAngle = Math.atan2(dirY, dirX) + spread;
      const spd = (isRetro ? 250 : 400) + Math.random() * 250;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd,
        size: (isRetro ? 5.5 : 8) + Math.random() * 5.5,
        color: i % 3 === 0 ? '#ffffff' : Math.random() > 0.35 ? '#00e5ff' : '#ff9d1c',
        gravity: -50,
        drag: 4.5,
        life: 0.16 + Math.random() * 0.15,
        maxLife: 0.31,
        shape: 'glow',
        additive: true,
      });
    }
  }

  spawnExplosion(x, y, radius = 140, color = '#ff6b35', isNova = false) {
    // Primary + Secondary Crisp Shockwaves
    this.shockwaves.push({
      x,
      y,
      r: 12,
      maxR: radius * 1.12,
      color: isNova ? '#ffd43b' : color,
      lineWidth: isNova ? 11 : 7.5,
      life: 0.29,
      maxLife: 0.29,
    });

    if (isNova) {
      this.shockwaves.push({
        x,
        y,
        r: 6,
        maxR: radius * 0.72,
        color: '#00e5ff',
        lineWidth: 6,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Core White-Hot Flash Sphere
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius * 0.48,
      color: '#ffffff',
      gravity: 0,
      drag: 1,
      life: 0.11,
      maxLife: 0.11,
      shape: 'glow',
      additive: true,
    });

    // Dark Volumetric Smoke Billows (drawn beneath additive fire)
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 175;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 22,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 95,
        size: 16 + Math.random() * 18,
        color: 'rgba(26, 35, 52, 0.85)',
        gravity: -130,
        drag: 2.2,
        life: 0.48 + Math.random() * 0.36,
        maxLife: 0.84,
        shape: 'circle',
        additive: false,
      });
    }

    // Additive Metal Slug Chunky Fireballs
    const fireCount = isNova ? 36 : 24;
    const firePalette = isNova
      ? ['#ffffff', '#ffd43b', '#ff9d1c', '#00e5ff']
      : ['#ffffff', '#ffe066', '#ff7b25', '#ff2a54'];
    for (let i = 0; i < fireCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * (radius * 2.7);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 65,
        size: 9 + Math.random() * (isNova ? 20 : 14),
        color: firePalette[i % firePalette.length],
        gravity: 210,
        drag: 3.6,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
        shape: 'glow',
        additive: true,
      });
    }

    // High-speed Glowing Shrapnel Streaks
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 280 + Math.random() * 480;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 80,
        size: 3.5 + Math.random() * 3,
        color: '#ffe57f',
        gravity: 820,
        drag: 1.2,
        life: 0.34 + Math.random() * 0.24,
        maxLife: 0.58,
        shape: 'spark',
        additive: true,
      });
    }
  }

  // Massive Metal Slug "CRATERED!!" Fall-Death Dust Tsunami + Shrapnel Eruption
  spawnFallCraterExplosion(x, y) {
    this.shockwaves.push({
      x,
      y,
      r: 18,
      maxR: 280,
      color: '#ff2a54',
      lineWidth: 12,
      life: 0.38,
      maxLife: 0.38,
    });

    this.shockwaves.push({
      x,
      y,
      r: 10,
      maxR: 180,
      color: '#ffd43b',
      lineWidth: 6,
      life: 0.26,
      maxLife: 0.26,
    });

    // Ground shock dust tsunami rolling horizontally left & right
    for (let i = 0; i < 38; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const vx = side * (170 + Math.random() * 560);
      const vy = -45 - Math.random() * 360;
      const isFire = i % 3 !== 0;
      this.particles.push({
        x: x + side * Math.random() * 24,
        y: y - 4,
        vx,
        vy,
        size: 11 + Math.random() * 19,
        color: i % 3 === 0 ? 'rgba(148, 163, 184, 0.78)' : i % 2 === 0 ? '#ff2a54' : '#ffd43b',
        gravity: 540,
        drag: 2.5,
        life: 0.42 + Math.random() * 0.45,
        maxLife: 0.87,
        shape: isFire ? 'glow' : 'circle',
        additive: isFire,
      });
    }

    // Upward armored debris & sparks fountain
    for (let i = 0; i < 24; i++) {
      const angle = -Math.PI * (0.12 + Math.random() * 0.76);
      const spd = 340 + Math.random() * 620;
      this.particles.push({
        x,
        y: y - 8,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 5 + Math.random() * 5,
        color: i % 2 === 0 ? '#ffffff' : '#ff9d1c',
        gravity: 1280,
        drag: 0.8,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
        shape: 'spark',
        additive: true,
      });
    }

    this.spawnFloatingText(x, y - 48, 'CRATERED!!', '#ff2a54', 25);
  }

  spawnLightningArc(x1, y1, x2, y2) {
    const createBranch = (jitterScale) => {
      const segs = [];
      const steps = 9;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * jitterScale;
        segs.push({
          x: x1 + (x2 - x1) * t + jitter,
          y: y1 + (y2 - y1) * t + jitter,
        });
      }
      return segs;
    };

    this.lightningBolts.push({
      main: createBranch(26),
      sub: createBranch(42),
      life: 0.08,
      maxLife: 0.08,
    });
  }

  spawnFloatingText(x, y, text, color = '#ffd43b', size = 15) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      vy: -82,
      life: 0.88,
      maxLife: 0.88,
    });
  }

  update(dt) {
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

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      s.r = 12 + (s.maxR - 12) * (1 - Math.pow(1 - progress, 3));
    }

    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life -= dt;
      if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
    }

    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
    }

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
    // 1. Two-tone Brass & Shotgun Hull Shell Casings
    for (let i = 0; i < this.casings.length; i++) {
      const c = this.casings[i];
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, c.life);

      if (c.isShotgun) {
        // Red hull + brass base
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w * 0.72, c.h);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(c.w * 0.22, -c.h * 0.5, c.w * 0.28, c.h);
      } else {
        // Metallic brass rifle casing + specular glint
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-c.w * 0.4, -c.h * 0.3, c.w * 0.8, c.h * 0.4);
      }
      ctx.restore();
    }

    // 2. Particles (Normal smoke first, Additive glow/sparks second)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;

      if (p.shape === 'spark') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size * 2.2, 0);
        ctx.lineTo(p.size * 1.3, -p.size * 0.42);
        ctx.lineTo(p.size * 1.8, 0);
        ctx.lineTo(p.size * 1.3, p.size * 0.42);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'glow') {
        const r = Math.max(1, p.size * (0.45 + 0.55 * alpha));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * (0.55 + 0.45 * alpha)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Additive Shockwaves
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.shockwaves.length; i++) {
      const s = this.shockwaves[i];
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1, s.lineWidth * alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(1, s.r), 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Star-Spike Muzzle Flashes
    for (let i = 0; i < this.muzzleFlashes.length; i++) {
      const m = this.muzzleFlashes[i];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.scale(m.scale, m.scale);

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(14, -4);
      ctx.lineTo(36, 0);
      ctx.lineTo(14, 4);
      ctx.lineTo(0, 13);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(9, 0, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Dual-Branch Electric Arc Lightning Bolts
    for (let i = 0; i < this.lightningBolts.length; i++) {
      const b = this.lightningBolts[i];
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      b.sub.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      b.main.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();

    // 6. Crisp Outlined Arcade Combat Numbers & Callouts
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.35);
      ctx.font = `700 ${ft.size}px "Russo One", "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#050811';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
