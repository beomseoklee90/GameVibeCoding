// Commercial Cyberpunk Arcade Combat VFX Engine
// Features:
// - Bouncing Armor Shard Debris on Gladiator Death (helmet/chest/greave fragments spinning & bouncing off platforms!)
// - Dual-tone Blue/Orange Booster Plasma Flames + Volumetric Smoke Puffs + Jet Speed Streaks
// - Two-tone Brass/Shotgun Shell Casings
// - Mobile-safe Fake Glow ('lighter' radial gradients) for Muzzle Flashes, Lightning, and Explosions

import { PHYSICS, PLATFORMS } from './config.js';
import { hexToRgba, shadeColor } from './sprites.js';

export class VFXSystem {
  constructor() {
    this.particles = [];
    this.casings = [];
    this.armorShards = [];
    this.shockwaves = [];
    this.muzzleFlashes = [];
    this.lightningBolts = [];
    this.floatingTexts = [];
  }

  clear() {
    this.particles.length = 0;
    this.casings.length = 0;
    this.armorShards.length = 0;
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

  // Armor Shatter Explosion when a Gladiator dies!
  spawnArmorShatter(x, y, armorColor, visorColor = '#00e5ff') {
    const dark = shadeColor(armorColor, -35);
    const palette = [armorColor, armorColor, dark, '#cbd5e1', visorColor];

    for (let i = 0; i < 16; i++) {
      if (this.armorShards.length > 110) this.armorShards.shift();
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.75;
      const spd = 240 + Math.random() * 560;
      this.armorShards.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 26,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 120,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 22,
        w: 6 + Math.random() * 8,
        h: 4 + Math.random() * 6,
        color: palette[i % palette.length],
        trim: i % 4 === 0 ? visorColor : '#ffffff',
        bounces: 0,
        life: 1.5 + Math.random() * 0.8,
        maxLife: 2.3,
      });
    }

    // Accompanying high-energy plasma burst sparks
    this.spawnHitSparks(x, y, -Math.PI * 0.5, visorColor, 18);
  }

  spawnHitSparks(x, y, normalAngle, color = '#ffd43b', count = 11) {
    for (let i = 0; i < count; i++) {
      const a = normalAngle + (Math.random() - 0.5) * 1.65;
      const spd = 160 + Math.random() * 430;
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

  // Upgraded Booster VFX: Blue/Orange Plasma Fire + Smoke Puffs + Sharp Jet Speed Lines!
  spawnBoosterFlame(x, y, dirX, dirY, isRetro = false) {
    const baseAngle = Math.atan2(dirY, dirX);
    const flameCount = isRetro ? 5 : 15;

    // 1. Blue & Orange Plasma Fire Core
    for (let i = 0; i < flameCount; i++) {
      const spread = (Math.random() - 0.5) * 0.68;
      const a = baseAngle + spread;
      const spd = (isRetro ? 270 : 430) + Math.random() * 270;
      const col = i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? '#00e5ff' : '#ff9d1c';
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: (isRetro ? 7 : 10.5) + Math.random() * 6,
        color: col,
        gravity: -45,
        drag: 4.4,
        life: 0.17 + Math.random() * 0.15,
        maxLife: 0.32,
        shape: 'glow',
        additive: true,
      });
    }

    // 2. Trailing Thruster Smoke Puffs
    const smokeCount = isRetro ? 2 : 7;
    for (let i = 0; i < smokeCount; i++) {
      const a = baseAngle + (Math.random() - 0.5) * 0.9;
      const spd = 90 + Math.random() * 170;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        size: 10 + Math.random() * 11,
        color: 'rgba(148, 179, 219, 0.36)',
        gravity: -80,
        drag: 2.6,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        shape: 'circle',
        additive: false,
      });
    }

    // 3. Sharp Jet Speed Lines whipping past the booster trajectory
    const lineCount = isRetro ? 2 : 7;
    for (let i = 0; i < lineCount; i++) {
      const spd = (isRetro ? 460 : 680) + Math.random() * 260;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 32,
        vx: Math.cos(baseAngle) * spd,
        vy: Math.sin(baseAngle) * spd,
        size: 5.5 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#00e5ff' : '#ffb74d',
        gravity: 0,
        drag: 2.0,
        life: 0.14 + Math.random() * 0.1,
        maxLife: 0.24,
        shape: 'speedline',
        additive: true,
      });
    }
  }

  spawnExplosion(x, y, radius = 140, color = '#ff6b35', isNova = false) {
    this.shockwaves.push({
      x,
      y,
      r: 12,
      maxR: radius * 1.14,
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
        maxR: radius * 0.74,
        color: '#00e5ff',
        lineWidth: 6,
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Core Fake-Glow Flash Sphere
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius * 0.65,
      color: isNova ? '#ffd43b' : '#ff9d1c',
      gravity: 0,
      drag: 1,
      life: 0.13,
      maxLife: 0.13,
      shape: 'glow',
      additive: true,
    });

    // Dark Volumetric Smoke Billows
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 175;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 22,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 95,
        size: 16 + Math.random() * 18,
        color: 'rgba(20, 29, 46, 0.85)',
        gravity: -130,
        drag: 2.2,
        life: 0.48 + Math.random() * 0.36,
        maxLife: 0.84,
        shape: 'circle',
        additive: false,
      });
    }

    // Additive Neon/Plasma Fireballs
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
        size: 11 + Math.random() * (isNova ? 22 : 16),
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

  spawnLightningArc(x1, y1, x2, y2, color = '#00e5ff') {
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
      color,
      life: 0.085,
      maxLife: 0.085,
    });
  }

  // Golden Aegis Shield Deflect ripple when normal weapons hit an Invincible fighter (0 damage)
  spawnShieldDeflect(x, y) {
    this.shockwaves.push({
      x,
      y,
      r: 22,
      maxR: 62,
      color: '#ffd43b',
      lineWidth: 4.5,
      life: 0.16,
      maxLife: 0.16,
    });
    this.spawnHitSparks(x, y - 6, -Math.PI * 0.5, '#ffd43b', 7);
  }

  // SHIELD BREAKER! Counter-hit Explosion when HYPER-CANON pierces & shatters a 30s Golden Invincible Barrier!
  spawnShieldBreaker(x, y) {
    // Twin Crimson + Gold Counter Shockwaves
    this.shockwaves.push({
      x,
      y,
      r: 16,
      maxR: 250,
      color: '#ff1e56',
      lineWidth: 13,
      life: 0.36,
      maxLife: 0.36,
    });
    this.shockwaves.push({
      x,
      y,
      r: 10,
      maxR: 185,
      color: '#ffd43b',
      lineWidth: 8,
      life: 0.28,
      maxLife: 0.28,
    });

    // Shattered Golden Barrier Glass Shards flying in 360°
    for (let i = 0; i < 22; i++) {
      if (this.armorShards.length > 130) this.armorShards.shift();
      const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 320 + Math.random() * 620;
      this.armorShards.push({
        x: x + Math.cos(angle) * 18,
        y: y + Math.sin(angle) * 22,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 110,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 30,
        w: 7 + Math.random() * 9,
        h: 5 + Math.random() * 7,
        color: i % 3 === 0 ? '#00e5ff' : '#ffd43b',
        trim: '#ffffff',
        bounces: 0,
        life: 1.4 + Math.random() * 0.7,
        maxLife: 2.1,
      });
    }

    // Radial Crimson Lightning Discharges
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + Math.random() * 0.5;
      this.spawnLightningArc(x, y, x + Math.cos(a) * 135, y + Math.sin(a) * 115, '#ff1e56');
    }

    this.spawnHitSparks(x, y, -Math.PI * 0.5, '#ff1e56', 24);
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

    // Bouncing Armor Shards on Death
    for (let i = this.armorShards.length - 1; i >= 0; i--) {
      const s = this.armorShards[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.armorShards.splice(i, 1);
        continue;
      }
      const prevY = s.y;
      s.vy += PHYSICS.GRAVITY * 0.92 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.vRot * dt;

      if (s.vy > 0 && s.bounces < 3) {
        for (let j = 0; j < PLATFORMS.length; j++) {
          const pl = PLATFORMS[j];
          if (s.x >= pl.x && s.x <= pl.x + pl.w && prevY <= pl.y && s.y >= pl.y) {
            s.y = pl.y;
            s.vy = -s.vy * 0.42;
            s.vx *= 0.72;
            s.vRot *= 0.65;
            s.bounces++;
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
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w * 0.72, c.h);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(c.w * 0.22, -c.h * 0.5, c.w * 0.28, c.h);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-c.w * 0.4, -c.h * 0.3, c.w * 0.8, c.h * 0.4);
      }
      ctx.restore();
    }

    // 2. Shattered Gladiator Armor Shards spinning & bouncing across the deck!
    for (let i = 0; i < this.armorShards.length; i++) {
      const s = this.armorShards[i];
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = Math.min(1, (s.life / s.maxLife) * 1.4);
      ctx.fillStyle = s.color;
      ctx.strokeStyle = '#050811';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-s.w * 0.5, -s.h * 0.4);
      ctx.lineTo(s.w * 0.5, -s.h * 0.5);
      ctx.lineTo(s.w * 0.35, s.h * 0.5);
      ctx.lineTo(-s.w * 0.45, s.h * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing edge trim on shard
      ctx.fillStyle = s.trim;
      ctx.fillRect(-s.w * 0.3, -s.h * 0.4, s.w * 0.6, 1.5);
      ctx.restore();
    }

    // 3. Particles (Smoke, Fake-Glow Plasma Spheres, Sparks, Booster Speed Lines)
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = 'lighter';

      if (p.shape === 'spark') {
        ctx.globalAlpha = alpha;
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-p.size * 2.4, 0);
        ctx.lineTo(p.size * 1.3, -p.size * 0.44);
        ctx.lineTo(p.size * 1.9, 0);
        ctx.lineTo(p.size * 1.3, p.size * 0.44);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'speedline') {
        ctx.globalAlpha = alpha * 0.9;
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(-p.size * 4.5, 0);
        ctx.lineTo(p.size * 1.5, 0);
        ctx.stroke();
      } else if (p.shape === 'glow') {
        // Mobile-optimized Radial Gradient Fake Glow (zero shadowBlur lag!)
        const r = Math.max(1.5, p.size * (0.45 + 0.55 * alpha));
        const grad = ctx.createRadialGradient(p.x, p.y, r * 0.08, p.x, p.y, r);
        grad.addColorStop(0, hexToRgba('#ffffff', alpha * 0.9));
        grad.addColorStop(0.38, hexToRgba(p.color, alpha * 0.72));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * (0.55 + 0.45 * alpha)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Additive Shockwaves, Bloom Muzzle Flashes & Dual-Glow Electric Arcs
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

    for (let i = 0; i < this.muzzleFlashes.length; i++) {
      const m = this.muzzleFlashes[i];
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      ctx.scale(m.scale, m.scale);

      // Soft Fake Glow Halo around Muzzle
      const haloR = 26;
      const halo = ctx.createRadialGradient(8, 0, 2, 8, 0, haloR);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      halo.addColorStop(0.4, hexToRgba(m.color, 0.55));
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(8, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(14, -4);
      ctx.lineTo(38, 0);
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

    for (let i = 0; i < this.lightningBolts.length; i++) {
      const b = this.lightningBolts[i];
      const alpha = Math.max(0, b.life / b.maxLife);
      const boltColor = b.color || '#00e5ff';

      // Outer Fake-Glow Wide Electric Aura
      ctx.globalAlpha = alpha * 0.34;
      ctx.strokeStyle = boltColor;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      b.main.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      // Secondary Jagged Branch
      ctx.globalAlpha = alpha * 0.6;
      ctx.lineWidth = 3;
      ctx.beginPath();
      b.sub.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      // Bright Colored & White Core Bolt
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      b.main.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.restore();

    // 5. Outlined Arcade Combat Numbers & Callouts (Translucent so Combat Sightlines Stay Clear)
    for (let i = 0; i < this.floatingTexts.length; i++) {
      const ft = this.floatingTexts[i];
      ctx.save();
      ctx.globalAlpha = Math.min(0.72, (ft.life / ft.maxLife) * 1.1);
      ctx.font = `700 ${ft.size}px "Russo One", "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(5, 8, 17, 0.72)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
