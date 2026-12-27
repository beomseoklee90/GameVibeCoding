// Commercial 2D Vertical VR Coliseum Renderer
// Features multi-layer parallax megastructure skyline, riveted steel truss platforms with thruster engines,
// holographic 3D weapon pedestals, articulated armored gladiators, bespoke projectiles, and holographic HUD reticles.

import { ARENA, PHYSICS, COMBAT, WEAPONS, PLATFORMS } from './config.js';
import { drawGladiatorCharacter, drawDetailedWeapon } from './sprites.js';

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.skyStars = this._generateSkyProps();
  }

  _generateSkyProps() {
    const props = [];
    for (let i = 0; i < 65; i++) {
      props.push({
        x: Math.random() * 3200,
        y: Math.random() * 2200,
        r: 0.8 + Math.random() * 1.9,
        alpha: 0.25 + Math.random() * 0.6,
        speed: 0.5 + Math.random() * 1.5,
      });
    }
    return props;
  }

  render(state, viewportW, viewportH) {
    const ctx = this.ctx;
    const { camera, fighters, pickups, projectiles, vfx, player, time } = state;

    // 1. Atmospheric Multi-Stop Sci-Fi Coliseum Skybox + Distant Megastructure Parallax
    this._drawParallaxSkybox(ctx, camera, viewportW, viewportH, time);

    ctx.save();
    camera.applyTransform(ctx, viewportW, viewportH);

    // 2. Arena Megastructure Towers, Stadium Floodlights & Elevation Tier Gates
    this._drawArenaArchitecture(ctx, time);

    // 3. Riveted Heavy Steel & Hover-Thruster Platforms (5 Vertical Tiers)
    this._drawPlatforms(ctx, time);

    // 4. Holographic Pedestal Pickups (with actual weapon models & 15s radial recharge rings)
    this._drawPickups(ctx, pickups, time);

    // 5. Aerodynamic Speed Cones & Holographic Red Ground Target Reticles for Lethal Fall!
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive && f.fallWarningActive) {
        this._drawFallHazardIndicators(ctx, f, time);
      }
    }

    // 6. Articulated Armored VR Gladiators + Sleek Tactical Nameplates + Player Auto-Aim Lock-On Marker
    const lockedEnemyId = player && player.alive ? player.lockOnTargetId : null;
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive) {
        this._drawFighterWithPlate(ctx, f, time, f.id === lockedEnemyId, player);
      }
    }

    // 7. Commercial Projectiles (Finned Rockets, Singularity Nova Orbs, Plasma Tracer Bolts)
    this._drawProjectiles(ctx, projectiles, time);

    // 8. Layered Combat VFX (Casings, Additive Fireballs, Sparks, Lightning, Shockwaves)
    vfx.render(ctx);

    ctx.restore();

    // 9. Screen-Space Cinematic Post Vignette & Terminal Velocity Cockpit Speed Streaks
    this._drawPostAtmosphere(ctx, viewportW, viewportH, player, time);
  }

  _drawParallaxSkybox(ctx, camera, w, h, time) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#040813');
    skyGrad.addColorStop(0.45, '#0b162a');
    skyGrad.addColorStop(0.82, '#13223c');
    skyGrad.addColorStop(1, '#1e162b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Distant Nebula / Stadium Upper Spotlight Glow
    const sunGrad = ctx.createRadialGradient(w * 0.5, h * 0.18, 20, w * 0.5, h * 0.22, Math.max(w, h) * 0.65);
    sunGrad.addColorStop(0, 'rgba(0, 229, 255, 0.14)');
    sunGrad.addColorStop(0.5, 'rgba(255, 157, 28, 0.05)');
    sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Far Parallax Floating Dust / Distant Stadium Lights (Factor 0.18)
    const px = camera.x * 0.16;
    const py = camera.y * 0.16;
    for (let i = 0; i < this.skyStars.length; i++) {
      const s = this.skyStars[i];
      const sx = ((s.x - px) % w + w) % w;
      const sy = ((s.y - py) % h + h) % h;
      const twinkle = s.alpha * (0.65 + 0.35 * Math.sin(time * s.speed + i));
      ctx.fillStyle = i % 5 === 0 ? `rgba(255, 190, 92, ${twinkle})` : `rgba(180, 232, 255, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mid-Parallax Distant Coliseum Spire Silhouettes (Factor 0.32)
    ctx.save();
    const midShiftX = -(camera.x - ARENA.WIDTH * 0.5) * 0.22;
    const midShiftY = -(camera.y - ARENA.HEIGHT * 0.5) * 0.15;
    ctx.translate(w * 0.5 + midShiftX, h * 0.58 + midShiftY);

    ctx.fillStyle = 'rgba(8, 15, 28, 0.72)';
    const towers = [
      { x: -920, w: 150, h: 680 },
      { x: -640, w: 190, h: 520 },
      { x: -320, w: 230, h: 760 },
      { x: 90, w: 220, h: 710 },
      { x: 420, w: 175, h: 560 },
      { x: 740, w: 165, h: 690 },
    ];
    for (const tw of towers) {
      ctx.beginPath();
      ctx.moveTo(tw.x, 420);
      ctx.lineTo(tw.x, 420 - tw.h);
      ctx.lineTo(tw.x + tw.w * 0.25, 420 - tw.h - 38);
      ctx.lineTo(tw.x + tw.w * 0.75, 420 - tw.h - 38);
      ctx.lineTo(tw.x + tw.w, 420 - tw.h);
      ctx.lineTo(tw.x + tw.w, 420);
      ctx.closePath();
      ctx.fill();

      // Tower vertical beacon strip
      ctx.fillStyle = 'rgba(0, 229, 255, 0.11)';
      ctx.fillRect(tw.x + tw.w * 0.46, 420 - tw.h + 24, 6, tw.h - 60);
      ctx.fillStyle = 'rgba(8, 15, 28, 0.72)';
    }
    ctx.restore();
  }

  _drawArenaArchitecture(ctx, time) {
    // Diagonal Stadium Floodlight Beams sweeping from top corners
    ctx.save();
    const beamAlpha = 0.045 + 0.015 * Math.sin(time * 1.4);
    const leftBeam = ctx.createLinearGradient(200, 80, 1300, 1900);
    leftBeam.addColorStop(0, `rgba(0, 229, 255, ${beamAlpha * 1.6})`);
    leftBeam.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = leftBeam;
    ctx.beginPath();
    ctx.moveTo(120, 60);
    ctx.lineTo(420, 60);
    ctx.lineTo(1550, 2400);
    ctx.lineTo(950, 2400);
    ctx.closePath();
    ctx.fill();

    const rightBeam = ctx.createLinearGradient(ARENA.WIDTH - 200, 80, 1500, 1900);
    rightBeam.addColorStop(0, `rgba(255, 157, 28, ${beamAlpha * 1.5})`);
    rightBeam.addColorStop(1, 'rgba(255, 157, 28, 0)');
    ctx.fillStyle = rightBeam;
    ctx.beginPath();
    ctx.moveTo(ARENA.WIDTH - 420, 60);
    ctx.lineTo(ARENA.WIDTH - 120, 60);
    ctx.lineTo(1850, 2400);
    ctx.lineTo(1250, 2400);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Heavy Background Support Megapillars with Cross-Bracing Trusses
    const pillarXs = [360, 1050, 1750, 2440];
    ctx.strokeStyle = 'rgba(148, 179, 219, 0.055)';
    ctx.fillStyle = 'rgba(11, 19, 34, 0.52)';
    ctx.lineWidth = 2;

    for (const px of pillarXs) {
      ctx.fillRect(px - 34, 140, 68, ARENA.FLOOR_Y - 100);
      ctx.beginPath();
      for (let y = 180; y < ARENA.FLOOR_Y - 120; y += 140) {
        ctx.moveTo(px - 32, y);
        ctx.lineTo(px + 32, y + 70);
        ctx.lineTo(px - 32, y + 140);
      }
      ctx.stroke();
    }

    // Outer Energy Containment Wall Emitters (x = 40 and x = ARENA.WIDTH - 40)
    for (const wallX of [38, ARENA.WIDTH - 38]) {
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.25)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wallX, 70);
      ctx.lineTo(wallX, ARENA.VOID_LIMIT_Y);
      ctx.stroke();

      // Emitter nodes every 240px
      for (let ny = 180; ny < ARENA.FLOOR_Y; ny += 240) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wallX - 9, ny - 14, 18, 28);
        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(wallX - 3, ny - 8, 6, 16);
      }
    }

    // Sleek Holographic Elevation Sector Signboards (1F ~ 5F)
    const tiers = [
      { y: 2335, code: '01', title: 'COLISEUM MAIN DECK', tag: 'RING-OUT ABYSS ON OUTER FLANKS' },
      { y: 1905, code: '02', title: 'TACTICAL GALLERIES', tag: 'ALTITUDE +460M' },
      { y: 1425, code: '03', title: 'AERIAL COMBAT HUB', tag: 'ALTITUDE +940M // ROCKET & HEALTH ZONE' },
      { y: 965, code: '04', title: 'SKYLINE SPIRES', tag: 'ALTITUDE +1400M // MEGA PICKUP ZONE' },
      { y: 485, code: '05', title: 'APEX NOVA CROWN', tag: 'ALTITUDE +1880M // ULTIMATE NOVA WEAPON' },
    ];

    ctx.save();
    for (const t of tiers) {
      const cx = ARENA.WIDTH * 0.5;
      // Subtle horizon laser divider
      const lineGrad = ctx.createLinearGradient(220, t.y, ARENA.WIDTH - 220, t.y);
      lineGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      lineGrad.addColorStop(0.5, 'rgba(148, 187, 233, 0.09)');
      lineGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(220, t.y + 18, ARENA.WIDTH - 440, 2);

      // Center Holo Badge
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Russo One", "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(226, 238, 255, 0.075)';
      ctx.fillText(`SECTOR ${t.code} // ${t.title}`, cx, t.y);

      ctx.font = '700 12px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(255, 157, 28, 0.19)';
      ctx.fillText(t.tag, cx, t.y + 14);
    }
    ctx.restore();

    // Bottom Ring-Out Plasma Reactor Abyss (Glowing Hazard Field)
    const abyssPulse = 0.65 + 0.35 * Math.sin(time * 4.5);
    const voidGrad = ctx.createLinearGradient(0, ARENA.FLOOR_Y + 20, 0, ARENA.VOID_LIMIT_Y);
    voidGrad.addColorStop(0, 'rgba(255, 42, 84, 0)');
    voidGrad.addColorStop(0.65, `rgba(255, 42, 84, ${0.18 * abyssPulse})`);
    voidGrad.addColorStop(1, `rgba(255, 60, 100, ${0.52 * abyssPulse})`);
    ctx.fillStyle = voidGrad;
    ctx.fillRect(40, ARENA.FLOOR_Y + 20, ARENA.WIDTH - 80, ARENA.VOID_LIMIT_Y - ARENA.FLOOR_Y);

    // Warning floating laser buoys over outer ring-out pits (x < 240 and x > 2560)
    ctx.save();
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255, 62, 98, ${0.55 + 0.3 * Math.sin(time * 8)})`;
    ctx.fillText('▼ RING-OUT ABYSS ▼', 140, ARENA.FLOOR_Y + 18);
    ctx.fillText('▼ RING-OUT ABYSS ▼', ARENA.WIDTH - 140, ARENA.FLOOR_Y + 18);
    ctx.restore();
  }

  _drawPlatforms(ctx, time) {
    const tierColors = ['#94a3b8', '#38bdf8', '#00e5ff', '#ff9d1c', '#ffd43b', '#ff2a54'];

    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const accent = tierColors[pl.tier] || '#00e5ff';

      ctx.save();

      // 1. Beveled Steel Girder Body (chamfered lower corners instead of flat box!)
      const bevel = pl.solid ? 14 : 9;
      const bodyGrad = ctx.createLinearGradient(pl.x, pl.y, pl.x, pl.y + pl.h);
      bodyGrad.addColorStop(0, '#27364f');
      bodyGrad.addColorStop(0.35, '#182338');
      bodyGrad.addColorStop(1, '#0b1220');

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#060a13';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pl.x, pl.y);
      ctx.lineTo(pl.x + pl.w, pl.y);
      ctx.lineTo(pl.x + pl.w, pl.y + pl.h - bevel);
      ctx.lineTo(pl.x + pl.w - bevel, pl.y + pl.h);
      ctx.lineTo(pl.x + bevel, pl.y + pl.h);
      ctx.lineTo(pl.x, pl.y + pl.h - bevel);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 2. Internal Structural Truss Bays & Rivets / Hazard Stripes
      ctx.save();
      ctx.clip();

      if (pl.solid) {
        // Heavy Coliseum Deck Diagonal Caution Stripes along lower band
        ctx.fillStyle = 'rgba(255, 157, 28, 0.14)';
        for (let sx = pl.x - 30; sx < pl.x + pl.w + 30; sx += 34) {
          ctx.beginPath();
          ctx.moveTo(sx, pl.y + pl.h);
          ctx.lineTo(sx + 14, pl.y + 10);
          ctx.lineTo(sx + 25, pl.y + 10);
          ctx.lineTo(sx + 11, pl.y + pl.h);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Aerial Platform Recessed Truss Ribbing
        ctx.strokeStyle = 'rgba(148, 187, 233, 0.14)';
        ctx.lineWidth = 1.8;
        for (let rx = pl.x + 24; rx < pl.x + pl.w - 20; rx += 38) {
          ctx.beginPath();
          ctx.moveTo(rx, pl.y + 6);
          ctx.lineTo(rx + 16, pl.y + pl.h - 3);
          ctx.lineTo(rx + 32, pl.y + 6);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 3. Underside Hover-Thruster Pods keeping aerial platforms aloft!
      if (pl.tier >= 2) {
        const podOffsets = pl.w > 460 ? [52, pl.w * 0.5, pl.w - 52] : [48, pl.w - 48];
        const jetFlicker = 0.72 + 0.28 * Math.sin(time * 24 + i);

        for (const off of podOffsets) {
          const tx = pl.x + off;
          const ty = pl.y + pl.h;

          // Thruster nozzle housing
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.moveTo(tx - 14, ty - 2);
          ctx.lineTo(tx + 14, ty - 2);
          ctx.lineTo(tx + 9, ty + 8);
          ctx.lineTo(tx - 9, ty + 8);
          ctx.closePath();
          ctx.fill();

          // Hover plasma glow cone
          const hoverGrad = ctx.createLinearGradient(tx, ty + 6, tx, ty + 24);
          hoverGrad.addColorStop(0, accent);
          hoverGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
          ctx.fillStyle = hoverGrad;
          ctx.globalAlpha = 0.55 * jetFlicker;
          ctx.beginPath();
          ctx.moveTo(tx - 8, ty + 7);
          ctx.lineTo(tx + 8, ty + 7);
          ctx.lineTo(tx, ty + 22 + jetFlicker * 5);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // 4. High-Grip Metallic Top Tread Deck + Glowing Energy Edge Rail
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(pl.x + 2, pl.y, pl.w - 4, 2.5);

      ctx.fillStyle = accent;
      ctx.fillRect(pl.x + 10, pl.y + 2.5, pl.w - 20, 3);

      // Armored Bumper End-Caps with LED Beacon
      for (const sideX of [pl.x, pl.x + pl.w - 12]) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(sideX, pl.y - 1, 12, 11);
        ctx.fillStyle = accent;
        ctx.fillRect(sideX + 3, pl.y + 2, 6, 4);
      }

      // Sector stencil plate
      ctx.font = '700 9.5px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(226, 238, 255, 0.42)';
      ctx.textAlign = 'left';
      ctx.fillText(pl.label, pl.x + 16, pl.y + pl.h - 6);

      ctx.restore();
    }
  }

  _drawPickups(ctx, pickups, time) {
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      let padColor = '#16f48b';
      if (p.kind === 'armor') padColor = '#00e5ff';
      if (p.kind === 'weapon') padColor = WEAPONS[p.weaponId].color;

      ctx.save();

      // 1. Sculpted Emitter Pedestal on Platform Surface
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - 28, p.y);
      ctx.lineTo(p.x - 22, p.y - 8);
      ctx.lineTo(p.x + 22, p.y - 8);
      ctx.lineTo(p.x + 28, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Emitter aperture glow bar
      ctx.fillStyle = p.active ? padColor : 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(p.x - 16, p.y - 6, 32, 3.5);

      if (!p.active) {
        // 15-Second Holographic Recharge Ring
        const progress = Math.max(0, 1 - p.timer / COMBAT.PICKUP_RESPAWN_SEC);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30, 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = padColor;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 30, 16, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
        ctx.stroke();

        ctx.font = '700 10.5px "Chakra Petch", sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.ceil(p.timer)}s`, p.x, p.y - 26);
        ctx.restore();
        continue;
      }

      // 2. Active Volumetric Hologram Projector Cone
      const bob = Math.sin(p.phase + time * 2.2) * 5.5;
      const iy = p.y - 34 + bob;

      const coneGrad = ctx.createLinearGradient(p.x, p.y - 72, p.x, p.y - 7);
      coneGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      coneGrad.addColorStop(1, padColor + '40');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(p.x - 15, p.y - 7);
      ctx.lineTo(p.x + 15, p.y - 7);
      ctx.lineTo(p.x + 26, p.y - 70);
      ctx.lineTo(p.x - 26, p.y - 70);
      ctx.closePath();
      ctx.fill();

      // Orbiting Holo-Ring
      ctx.strokeStyle = padColor + '88';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(p.x, iy, 24, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 3. Render Actual Detailed Item Artwork (Actual Gun / Med-Core / Hex Aegis Shield)
      ctx.save();
      ctx.translate(p.x, iy);

      if (p.kind === 'weapon') {
        // Render the actual commercial sci-fi gun sprite floating on the pad!
        ctx.scale(0.92, 0.92);
        drawDetailedWeapon(ctx, p.weaponId, padColor, 0, time, false);
      } else if (p.kind === 'health') {
        // Armored Bio-Med Stim Capsule
        ctx.fillStyle = '#091526';
        ctx.strokeStyle = '#16f48b';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#16f48b';
        ctx.fillRect(-8, -2.8, 16, 5.6);
        ctx.fillRect(-2.8, -8, 5.6, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5, -1.2, 10, 2.4);
        ctx.fillRect(-1.2, -5, 2.4, 10);
      } else {
        // Hexagonal Aegis Energy Shield Battery
        ctx.fillStyle = '#08182b';
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = -Math.PI * 0.5 + (s * Math.PI) / 3;
          const rx = Math.cos(a) * 16;
          const ry = Math.sin(a) * 16;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner crest
        ctx.fillStyle = '#00e5ff';
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(8, -4);
        ctx.lineTo(6, 6);
        ctx.lineTo(0, 10);
        ctx.lineTo(-6, 6);
        ctx.lineTo(-8, -4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Floating Tag Label
      ctx.font = '700 10.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#060a12';
      ctx.fillText(p.label, p.x + 1, iy - 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.label, p.x, iy - 23);

      ctx.restore();
    }
  }

  // Cool Aerodynamic Cyan Speed Lines + Drop-Zone Guide Ring (Zero Fall Damage!)
  _drawFallHazardIndicators(ctx, f, time) {
    const isSuperDrop = f.vy >= PHYSICS.LETHAL_FALL_SPEED;
    const dropColor = '#00e5ff';

    ctx.save();

    // 1. Sleek Cyan Airflow Streaks around Fast-Dropping Fighter
    ctx.strokeStyle = isSuperDrop ? 'rgba(0, 229, 255, 0.65)' : 'rgba(180, 236, 255, 0.42)';
    ctx.lineWidth = isSuperDrop ? 2.0 : 1.4;

    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const lx = f.x + i * 14 + Math.sin(time * 32 + i) * 2;
      const len = 34 + f.fallDangerRatio * 40;
      const ly = f.y + ((time * 860 + i * 53) % 40) - 20;
      ctx.beginPath();
      ctx.moveTo(lx, ly - len);
      ctx.lineTo(lx, ly + 10);
      ctx.stroke();
    }

    // 2. Subtle Landing Spot Guide Ring for the Player only
    if (f.isPlayer && f.predictedImpactY !== null) {
      const impactY = f.predictedImpactY;
      const rOuter = 24 + Math.sin(time * 14) * 3;
      ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
      ctx.strokeStyle = dropColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(f.x, impactY, rOuter * 1.25, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawFighterWithPlate(ctx, f, time, isLockedOn = false, player = null) {
    const wSpec = WEAPONS[f.weaponId];

    // Faint hairline sightline from player weapon muzzle to locked-on target
    if (isLockedOn && player && player.alive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 6);
      ctx.lineTo(f.x, f.y - 4);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(f.x, f.y);

    // Draw Full Articulated Armored Gladiator Character
    drawGladiatorCharacter(ctx, f, wSpec, time);

    // Thin, Intuitive Auto-Aim Lock-On Marker around Target!
    if (isLockedOn) {
      this._drawLockOnReticle(ctx, time);
    }

    // Sleek Skewed Esports Overhead HUD Plate
    ctx.save();
    ctx.translate(0, -45);

    ctx.font = '700 10.5px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#050811';
    ctx.fillText(f.isPlayer ? '★ YOU' : f.name, 1, -10);
    ctx.fillStyle = f.isPlayer ? '#00e5ff' : isLockedOn ? '#ffd43b' : '#f1f5f9';
    ctx.fillText(f.isPlayer ? '★ YOU' : f.name, 0, -11);

    // Skewed Dual-Layer Vitality + Aegis Shield Bar
    const bw = 46;
    ctx.transform(1, 0, -0.25, 1, 0, 0);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.88)';
    ctx.strokeStyle = isLockedOn ? 'rgba(255, 212, 59, 0.7)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    ctx.fillRect(-bw * 0.5, -7, bw, 8.5);
    ctx.strokeRect(-bw * 0.5, -7, bw, 8.5);

    const hpRatio = Math.max(0, Math.min(1, f.hp / COMBAT.MAX_HP));
    const armorRatio = Math.max(0, Math.min(1, f.armor / COMBAT.MAX_ARMOR));

    ctx.fillStyle = hpRatio > 0.35 ? '#16f48b' : '#ff2a54';
    ctx.fillRect(-bw * 0.5 + 1, -6, (bw - 2) * hpRatio, 3.8);

    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-bw * 0.5 + 1, -1.8, (bw - 2) * armorRatio, 2.4);

    ctx.restore();
    ctx.restore();
  }

  _drawLockOnReticle(ctx, time) {
    const breathe = Math.sin(time * 12) * 2.2;
    const halfW = 24 + breathe;
    const halfH = 31 + breathe;
    const corner = 7;

    ctx.save();
    ctx.translate(0, -3);

    // 1. Thin Corner Framing Brackets (1.4px crisp hairline)
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    // Top-Left
    ctx.moveTo(-halfW, -halfH + corner);
    ctx.lineTo(-halfW, -halfH);
    ctx.lineTo(-halfW + corner, -halfH);
    // Top-Right
    ctx.moveTo(halfW - corner, -halfH);
    ctx.lineTo(halfW, -halfH);
    ctx.lineTo(halfW, -halfH + corner);
    // Bottom-Right
    ctx.moveTo(halfW, halfH - corner);
    ctx.lineTo(halfW, halfH);
    ctx.lineTo(halfW - corner, halfH);
    // Bottom-Left
    ctx.moveTo(-halfW + corner, halfH);
    ctx.lineTo(-halfW, halfH);
    ctx.lineTo(-halfW, halfH - corner);
    ctx.stroke();

    // 2. Center Hairline Rotating Diamond Pip & Micro "LOCK" Tick
    ctx.save();
    ctx.rotate(time * 2.4);
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, -0.35, 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 13, Math.PI - 0.35, Math.PI + 0.35);
    ctx.stroke();
    ctx.restore();

    // Top downward pointer chevron above nameplate
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.moveTo(0, -58 + breathe * 0.5);
    ctx.lineTo(-4.5, -65 + breathe * 0.5);
    ctx.lineTo(4.5, -65 + breathe * 0.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawProjectiles(ctx, projectiles, time) {
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      if (p.type === 'nova') {
        // 5. HOMING NOVA: Miniature Sun Singularity with Rotating Corona Rings!
        const pulse = 1 + 0.16 * Math.sin(time * 26);

        // Outer plasma halo
        const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 24 * pulse);
        halo.addColorStop(0, '#ffffff');
        halo.addColorStop(0.35, '#ffd43b');
        halo.addColorStop(0.7, 'rgba(255, 120, 20, 0.55)');
        halo.addColorStop(1, 'rgba(255, 60, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Rotating orbital gyro blades
        ctx.rotate(time * 12);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2);
        ctx.stroke();

        // White-hot core
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'rocket') {
        // 3. MULTI-ROCKET: Fin-stabilized Tactical Missile + Afterburner Plume
        // Jet flame plume
        const jetLen = 14 + Math.random() * 10;
        const jetGrad = ctx.createLinearGradient(-10, 0, -10 - jetLen, 0);
        jetGrad.addColorStop(0, '#ffffff');
        jetGrad.addColorStop(0.4, '#ff9d1c');
        jetGrad.addColorStop(1, 'rgba(255, 42, 84, 0)');
        ctx.fillStyle = jetGrad;
        ctx.beginPath();
        ctx.moveTo(-10, -3.5);
        ctx.lineTo(-10 - jetLen, 0);
        ctx.lineTo(-10, 3.5);
        ctx.closePath();
        ctx.fill();

        // Stabilizer tail fins
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-11, -3);
        ctx.lineTo(-15, -8);
        ctx.lineTo(-6, -3);
        ctx.moveTo(-11, 3);
        ctx.lineTo(-15, 8);
        ctx.lineTo(-6, 3);
        ctx.fill();

        // Cylindrical missile fuselage
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-11, -4);
        ctx.lineTo(6, -4);
        ctx.lineTo(15, 0);
        ctx.lineTo(6, 4);
        ctx.lineTo(-11, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crimson warhead nosecone
        ctx.fillStyle = '#ff2a54';
        ctx.beginPath();
        ctx.moveTo(4, -4);
        ctx.lineTo(15, 0);
        ctx.lineTo(4, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        // 1 & 2. PULSE / SCATTER: Glowing Aerodynamic Plasma Tracer Bolt (tapered teardrop + additive streak)
        const tailLen = p.type === 'shotgun' ? 24 : 34;
        const boltGrad = ctx.createLinearGradient(-tailLen, 0, 10, 0);
        boltGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        boltGrad.addColorStop(0.65, p.color);
        boltGrad.addColorStop(1, '#ffffff');

        ctx.fillStyle = boltGrad;
        ctx.beginPath();
        ctx.moveTo(-tailLen, 0);
        ctx.lineTo(5, -3.2);
        ctx.arc(6, 0, 3.2, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(4, 0, 6, 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawPostAtmosphere(ctx, w, h, player, time) {
    // Subtle Commercial Cinema Edge Vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(3, 6, 14, 0.44)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // Cool Cyan Wind Speed Streaks during High-Altitude Fast Drops (Zero Fall Damage)
    if (player && player.alive && player.fallWarningActive) {
      ctx.save();
      const alpha = Math.min(0.32, 0.1 + player.fallDangerRatio * 0.22);
      ctx.strokeStyle = `rgba(0, 229, 255, ${alpha})`;
      ctx.lineWidth = 1.8;

      for (let i = 0; i < 16; i++) {
        const sideX = i % 2 === 0 ? (i * 21) % (w * 0.14) : w - ((i * 21) % (w * 0.14));
        const yOffset = ((time * 1650 + i * 137) % (h + 220)) - 110;
        ctx.beginPath();
        ctx.moveTo(sideX, yOffset);
        ctx.lineTo(sideX, yOffset + 90 + player.fallDangerRatio * 60);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
