// 2D Vertical VR Gladiator Arena Renderer
// Draws 5-floor Coliseum architecture, glowing 15s pickup pads, projectiles, Metal Slug VR gladiators,
// Speed Lines around falling characters, and Red Ground Impact Warning Markers!

import { ARENA, PHYSICS, COMBAT, WEAPONS, PLATFORMS } from './config.js';

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(state, viewportW, viewportH) {
    const ctx = this.ctx;
    const { camera, fighters, pickups, projectiles, vfx, player, time } = state;

    // 1. Deep VR Coliseum Sky Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, viewportH);
    bgGrad.addColorStop(0, '#070b14');
    bgGrad.addColorStop(0.55, '#0e1728');
    bgGrad.addColorStop(1, '#161122');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewportW, viewportH);

    ctx.save();
    camera.applyTransform(ctx, viewportW, viewportH);

    // 2. Vertical VR Tier Altitude Banners (1F ~ 5F Depth Architecture)
    this._drawArenaBackdrop(ctx, time);

    // 3. Platforms (5 Floors + Ring-Out Hazard Pits)
    this._drawPlatforms(ctx, time);

    // 4. Glowing Pickup Pads (15s Respawn Radial Gauges)
    this._drawPickups(ctx, pickups, time);

    // 5. Red Ground Landing Warning Markers & Speed Lines for Dangerous Descent!
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive && f.fallWarningActive) {
        this._drawFallHazardIndicators(ctx, f, time);
      }
    }

    // 6. Fighters (Player & FFA Gladiator Bots)
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive) {
        this._drawFighter(ctx, f, time);
      }
    }

    // 7. Projectiles
    this._drawProjectiles(ctx, projectiles, time);

    // 8. VFX Particles, Shell Casings, Muzzle Flashes, Lightning, Shockwaves
    vfx.render(ctx);

    ctx.restore();

    // 9. Screen-Space Edge Danger Vignette when Player is at Lethal Fall Speed
    if (player && player.alive && player.fallWarningActive) {
      this._drawScreenSpeedLines(ctx, viewportW, viewportH, player.fallDangerRatio, time);
    }
  }

  _drawArenaBackdrop(ctx, time) {
    // Outer VR Arena Boundary Pillars
    ctx.fillStyle = 'rgba(0, 229, 255, 0.06)';
    ctx.fillRect(36, 60, 10, ARENA.VOID_LIMIT_Y);
    ctx.fillRect(ARENA.WIDTH - 46, 60, 10, ARENA.VOID_LIMIT_Y);

    // Vertical Structural Columns
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let x = 400; x <= 2400; x += 500) {
      ctx.fillRect(x - 24, 140, 48, ARENA.FLOOR_Y - 140);
    }

    // Floor Elevation Zone Labels (1F -> 5F APEX)
    const tiers = [
      { y: 2350, label: 'TIER 01 // COLISEUM FLOOR', sub: 'CAUTION: OUTER RING-OUT PITS' },
      { y: 1920, label: 'TIER 02 // TACTICAL GALLERIES', sub: 'ELEVATION +450M' },
      { y: 1430, label: 'TIER 03 // AERIAL COMBAT HUB', sub: 'ELEVATION +940M // FALL HAZARD ZONE' },
      { y: 970, label: 'TIER 04 // HIGH SPIRES', sub: 'ELEVATION +1400M // LETHAL DESCENT' },
      { y: 490, label: 'TIER 05 // APEX NOVA CROWN', sub: 'ELEVATION +1880M // RETRO-THRUST REQUIRED' },
    ];

    ctx.save();
    ctx.textAlign = 'center';
    for (const t of tiers) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(120, t.y + 30);
      ctx.lineTo(ARENA.WIDTH - 120, t.y + 30);
      ctx.stroke();

      ctx.font = '700 34px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.065)';
      ctx.fillText(t.label, ARENA.WIDTH * 0.5, t.y);

      ctx.font = '700 14px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(255, 157, 28, 0.14)';
      ctx.fillText(t.sub, ARENA.WIDTH * 0.5, t.y + 20);
    }
    ctx.restore();

    // Bottom Void Laser Hazard Plane (Ring-Out Zone)
    const pulse = 0.45 + 0.25 * Math.sin(time * 5);
    const voidGrad = ctx.createLinearGradient(0, ARENA.FLOOR_Y + 60, 0, ARENA.VOID_LIMIT_Y);
    voidGrad.addColorStop(0, 'rgba(255, 42, 84, 0)');
    voidGrad.addColorStop(1, `rgba(255, 42, 84, ${0.38 * pulse})`);
    ctx.fillStyle = voidGrad;
    ctx.fillRect(0, ARENA.FLOOR_Y + 60, ARENA.WIDTH, ARENA.VOID_LIMIT_Y - ARENA.FLOOR_Y);
  }

  _drawPlatforms(ctx) {
    const tierAccent = ['#94a3b8', '#38bdf8', '#22d3ee', '#ff9d1c', '#ffd43b', '#ff2a54'];

    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const accent = tierAccent[pl.tier] || '#00e5ff';

      // Main metallic chassis
      ctx.fillStyle = pl.solid ? '#1b263b' : '#152033';
      ctx.fillRect(pl.x, pl.y, pl.w, pl.h);

      // Industrial hazard stripes on solid decks
      if (pl.solid) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(pl.x, pl.y, pl.w, pl.h);
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 157, 28, 0.09)';
        for (let sx = pl.x - 40; sx < pl.x + pl.w + 40; sx += 36) {
          ctx.beginPath();
          ctx.moveTo(sx, pl.y + pl.h);
          ctx.lineTo(sx + 16, pl.y);
          ctx.lineTo(sx + 28, pl.y);
          ctx.lineTo(sx + 12, pl.y + pl.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Top luminous deck strip
      ctx.fillStyle = accent;
      ctx.fillRect(pl.x, pl.y, pl.w, 4);

      // Edge caps
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pl.x, pl.y, 6, 8);
      ctx.fillRect(pl.x + pl.w - 6, pl.y, 6, 8);

      // Subtle label underneath
      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.textAlign = 'left';
      ctx.fillText(pl.label, pl.x + 8, pl.y + pl.h - 6);
    }
  }

  _drawPickups(ctx, pickups, time) {
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      let padColor = '#1eff8e';
      if (p.kind === 'armor') padColor = '#00e5ff';
      if (p.kind === 'weapon') padColor = WEAPONS[p.weaponId].color;

      // Glowing Emitter Base on Platform Top
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(p.x - 24, p.y - 6, 48, 6);
      ctx.fillStyle = p.active ? padColor : 'rgba(148, 163, 184, 0.3)';
      ctx.fillRect(p.x - 20, p.y - 5, 40, 3);

      if (!p.active) {
        // 15-Second Respawn Radial Progress Ring
        const progress = 1 - p.timer / COMBAT.PICKUP_RESPAWN_SEC;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 26, 15, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = padColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 26, 15, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
        ctx.stroke();

        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.ceil(p.timer)}s`, p.x, p.y - 22);
        ctx.restore();
        continue;
      }

      // Active Floating Hologram Icon + Vertical Light Pillar
      const bob = Math.sin(p.phase + time * 2) * 5;
      const iy = p.y - 30 + bob;

      const beamGrad = ctx.createLinearGradient(p.x, p.y - 64, p.x, p.y - 5);
      beamGrad.addColorStop(0, 'rgba(0,0,0,0)');
      beamGrad.addColorStop(1, padColor + '44');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(p.x - 16, p.y - 64, 32, 59);

      // Rotating Diamond Frame
      ctx.translate(p.x, iy);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
      ctx.strokeStyle = padColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 16);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Icon Symbol
      ctx.fillStyle = padColor;
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      if (p.kind === 'health') {
        ctx.fillRect(-7, -2.5, 14, 5);
        ctx.fillRect(-2.5, -7, 5, 14);
      } else if (p.kind === 'armor') {
        ctx.fillText('SHD', 0, 4);
      } else {
        ctx.fillText(WEAPONS[p.weaponId].code.slice(0, 4), 0, 4);
      }

      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.label, 0, -22);
      ctx.restore();
    }
  }

  // Core Visual Feature: Character Speed Lines + Bright Red Ground Landing Warning Marker!
  _drawFallHazardIndicators(ctx, f, time) {
    const isLethal = f.vy >= PHYSICS.LETHAL_FALL_SPEED;
    const warnColor = isLethal ? '#ff1e42' : '#ff9d1c';
    const flash = 0.65 + 0.35 * Math.sin(time * (isLethal ? 28 : 16));

    ctx.save();

    // 1. Vertical Speed Lines whipping past the falling character
    ctx.strokeStyle = isLethal ? `rgba(255, 30, 66, ${0.85 * flash})` : `rgba(255, 196, 61, 0.7)`;
    ctx.lineWidth = isLethal ? 2.6 : 1.8;
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const lx = f.x + i * 11 + Math.sin(time * 35 + i) * 3;
      const len = 36 + f.fallDangerRatio * 52;
      const ly = f.y + ((time * 900 + i * 47) % 40) - 20;
      ctx.beginPath();
      ctx.moveTo(lx, ly - len);
      ctx.lineTo(lx, ly + 12);
      ctx.stroke();
    }

    // 2. Vertical Trajectory Laser & RED GROUND IMPACT WARNING MARKER
    const impactY = f.predictedImpactY;
    if (impactY !== null) {
      // Dashed trajectory drop line
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = isLethal ? 'rgba(255, 30, 66, 0.62)' : 'rgba(255, 157, 28, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y + f.h * 0.5);
      ctx.lineTo(f.x, impactY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground Red Bullseye / Hazard Reticle
      const markerRadius = 28 + Math.sin(time * 24) * 6;
      ctx.strokeStyle = warnColor;
      ctx.fillStyle = isLethal ? `rgba(255, 30, 66, ${0.34 * flash})` : 'rgba(255, 157, 28, 0.22)';
      ctx.lineWidth = 3.5;

      // Flattened perspective impact ellipse on platform surface
      ctx.beginPath();
      ctx.ellipse(f.x, impactY, markerRadius * 1.35, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warning chevrons pointing at ground impact spot
      ctx.fillStyle = warnColor;
      ctx.beginPath();
      ctx.moveTo(f.x, impactY - 4);
      ctx.lineTo(f.x - 12, impactY - 22);
      ctx.lineTo(f.x + 12, impactY - 22);
      ctx.closePath();
      ctx.fill();

      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        isLethal ? 'LETHAL IMPACT! [BOOST]' : 'FAST DESCENT',
        f.x,
        impactY - 28
      );
    }

    ctx.restore();
  }

  _drawFighter(ctx, f, time) {
    const isFlashing = f.hitFlashTimer > 0;
    const wSpec = WEAPONS[f.weaponId];

    ctx.save();
    ctx.translate(f.x, f.y);

    // Overhead Nameplate + Compact Health/Armor Bars (for Bots and Player Indicator)
    ctx.save();
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = f.isPlayer ? '#00e5ff' : '#f8fafc';
    ctx.fillText(f.isPlayer ? 'YOU // GLADIATOR' : f.name, 0, -44);

    // HP + Armor micro bars
    const barW = 42;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
    ctx.fillRect(-barW * 0.5, -39, barW, 8);
    ctx.fillStyle = '#1eff8e';
    ctx.fillRect(-barW * 0.5, -39, barW * Math.max(0, f.hp / COMBAT.MAX_HP), 4);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-barW * 0.5, -35, barW * Math.max(0, f.armor / COMBAT.MAX_ARMOR), 3);
    ctx.restore();

    // Retro-Thrust Nozzle Cone Visual underneath feet when braking!
    if (f.isRetroThrusting) {
      ctx.save();
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(-11, f.h * 0.45);
      ctx.lineTo(11, f.h * 0.45);
      ctx.lineTo(0, f.h * 0.45 + 28 + Math.random() * 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Articulated Chunky Metal-Slug-meets-VR-Gladiator Sprite
    const runCycle = f.onGround && Math.abs(f.vx) > 25 ? Math.sin(time * 18) * 6 : 0;
    const tilt = Math.max(-0.18, Math.min(0.18, f.vx * 0.00028));
    ctx.rotate(tilt);

    // Jetpack Thruster Pack on back
    ctx.fillStyle = isFlashing ? '#ffffff' : '#334155';
    ctx.fillRect(-f.facing * 15 - 5, -14, 10, 24);
    ctx.fillStyle = f.fuel > 30 ? '#ff9d1c' : '#ff2a54';
    ctx.fillRect(-f.facing * 15 - 3, -10, 6, Math.max(2, (f.fuel / 100) * 16));

    // Legs
    ctx.fillStyle = isFlashing ? '#ffffff' : '#1e293b';
    ctx.fillRect(-10 + runCycle * 0.5, 10, 8, 17);
    ctx.fillRect(2 - runCycle * 0.5, 10, 8, 17);

    // Armored Boots
    ctx.fillStyle = isFlashing ? '#ffffff' : f.color;
    ctx.fillRect(-11 + runCycle * 0.5, 22, 10, 5);
    ctx.fillRect(1 - runCycle * 0.5, 22, 10, 5);

    // Torso Heavy Chestplate
    ctx.fillStyle = isFlashing ? '#ffffff' : f.color;
    ctx.fillRect(-13, -15, 26, 27);
    ctx.fillStyle = isFlashing ? '#ffffff' : 'rgba(9, 13, 22, 0.45)';
    ctx.fillRect(-8, -9, 16, 14);

    // Helmet & Glowing VR Visor
    ctx.fillStyle = isFlashing ? '#ffffff' : '#e2e8f0';
    ctx.fillRect(-11, -29, 22, 15);
    ctx.fillStyle = isFlashing ? '#ffffff' : f.visor;
    ctx.fillRect(f.facing > 0 ? -2 : -10, -25, 12, 6);

    // 360-Degree Aiming Heavy Weapon Barrel
    ctx.save();
    ctx.translate(0, -6);
    ctx.rotate(f.aimAngle);
    if (Math.cos(f.aimAngle) < 0) {
      ctx.scale(1, -1);
    }

    // Gun receiver
    ctx.fillStyle = isFlashing ? '#ffffff' : '#0f172a';
    ctx.fillRect(-4, -5, 24, 10);
    // Weapon color stripe & muzzle barrel
    ctx.fillStyle = isFlashing ? '#ffffff' : wSpec.color;
    ctx.fillRect(6, -3, 22, 6);
    if (f.weaponId === 2 || f.weaponId === 4) {
      // Heavy launcher shroud for Rocket / Homing Nova
      ctx.fillRect(-6, -8, 28, 5);
    }
    ctx.restore();

    ctx.restore();
  }

  _drawProjectiles(ctx, projectiles, time) {
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      if (p.type === 'nova') {
        // Homing Nova Core Orb
        const pulse = 1 + 0.2 * Math.sin(time * 25);
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'rocket') {
        // Multi-Rocket Warhead
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-10, -4, 16, 8);
        ctx.fillStyle = '#ff3b5c';
        ctx.beginPath();
        ctx.moveTo(6, -5);
        ctx.lineTo(15, 0);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
      } else {
        // High-velocity glowing slug / shotgun pellet
        ctx.fillStyle = p.color;
        ctx.fillRect(-11, -2.5, 20, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3, -1.5, 11, 3);
      }

      ctx.restore();
    }
  }

  _drawScreenSpeedLines(ctx, w, h, dangerRatio, time) {
    ctx.save();
    const alpha = Math.min(0.6, 0.18 + dangerRatio * 0.35);
    ctx.strokeStyle = dangerRatio >= 1 ? `rgba(255, 42, 84, ${alpha})` : `rgba(255, 157, 28, ${alpha})`;
    ctx.lineWidth = 2;

    // Edge vertical speed lines framing the viewport
    for (let i = 0; i < 18; i++) {
      const sideX = i % 2 === 0 ? (i * 19) % (w * 0.16) : w - ((i * 19) % (w * 0.16));
      const yOffset = ((time * 1600 + i * 130) % (h + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(sideX, yOffset);
      ctx.lineTo(sideX, yOffset + 95 + dangerRatio * 70);
      ctx.stroke();
    }
    ctx.restore();
  }
}
