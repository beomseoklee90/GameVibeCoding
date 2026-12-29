// Commercial 2D Indie Sci-Fi / Cyberpunk Vertical Arena Renderer (Locked 60fps Pure Canvas 2D)
// 1. 4-Layer Deep Parallax Background:
//    - Layer 0 (Far): Deep navy/slate gradient + giant VR Coliseum Geodesic Dome ribs + Atmospheric Haze
//    - Layer 1 (Mid-Far): Megastructure steel silhouettes & diagonal girders
//    - Layer 2 (Mid-Near): Glowing Cyberpunk Hologram Billboards, vertical columns & floating energy motes
//    - Layer 3 (Foreground Atmosphere): Angled Volumetric Spotlights sweeping across the arena
// 2. Pre-Baked Procedural Platform Textures (zero per-frame geometry overhead!):
//    - Metal panel seams, bolts/rivets, yellow/black & cyan/dark hazard stripes, lower open steel truss framework,
//      and razor-sharp Neon Cyan / White Edge Rim-Light on top walkable surfaces!
// 3. Optimized Fake-Glow ('lighter' radial gradients) for projectiles, visor, nova, and item spawn pads + subtle edge vignette.

import {
  ARENA,
  PHYSICS,
  COMBAT,
  CONQUEST_CONFIG,
  HYPER_RELIC,
  WEAPONS,
  PLATFORMS,
  STEALTH_ZONES,
  NEON_SPIKES,
  getActiveMapId,
} from './config.js';
import { drawGladiatorCharacter, drawDetailedWeapon, drawFakeGlow, hexToRgba } from './sprites.js';

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.energyMotes = this._generateEnergyMotes();
    this.holoBillboards = this._defineHoloBillboards();
    this.platformSprites = this._bakeAllPlatforms();
  }

  rebuildPlatformSprites() {
    this.platformSprites = this._bakeAllPlatforms();
  }

  _generateEnergyMotes() {
    const motes = [];
    for (let i = 0; i < 80; i++) {
      motes.push({
        x: Math.random() * 3200,
        y: Math.random() * 2400,
        r: 1.0 + Math.random() * 2.4,
        alpha: 0.22 + Math.random() * 0.58,
        speedY: 10 + Math.random() * 26,
        driftPhase: Math.random() * Math.PI * 2,
        isCyan: i % 3 !== 0,
      });
    }
    return motes;
  }

  _defineHoloBillboards() {
    return [
      { x: 520, y: 1840, w: 230, h: 92, color: '#00e5ff', title: 'GUN//VIBE', sub: 'SHOOTING VIBE S-09' },
      { x: 2120, y: 1820, w: 240, h: 94, color: '#ff9d1c', title: 'AEGIS CORP', sub: 'COMBAT EXO-RIGS' },
      { x: 1360, y: 1220, w: 280, h: 104, color: '#ff2a54', title: 'SHOOTING VIBE', sub: 'LIVE ARENA // BROADCAST' },
      { x: 640, y: 840, w: 210, h: 84, color: '#00e5ff', title: 'PULSE ARMS', sub: 'ZERO FALL PROTOCOL' },
      { x: 2040, y: 860, w: 220, h: 86, color: '#ffd43b', title: 'APEX TIER 05', sub: 'CHAMPIONSHIP SECTOR' },
    ];
  }

  // Pre-bake every platform's metallic seams, rivets, hazard stripes, lower steel trusses, and themed neon top/ceiling rim-lights
  _bakeAllPlatforms() {
    const tierColors = ['#38bdf8', '#00e5ff', '#00e5ff', '#ff9d1c', '#ffd43b', '#ff2a54'];
    const sprites = new Map();

    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const rimColor =
        pl.theme === 'crimson' ? '#ff1e56' : pl.theme === 'gold' ? '#ffd43b' : '#00e5ff';
      const accent = pl.theme ? rimColor : tierColors[pl.tier] || '#00e5ff';
      const trussH = pl.solid ? 20 : 24;
      const padGlow = 12;
      const totalW = pl.w + padGlow * 2;
      const totalH = pl.h + trussH + padGlow * 2;

      const off = document.createElement('canvas');
      off.width = Math.ceil(totalW);
      off.height = Math.ceil(totalH);
      const c = off.getContext('2d');

      const ox = padGlow;
      const oy = padGlow;

      // 1. Open Lower Structural Steel Truss Girder Framework underneath the main deck!
      const trussTop = oy + pl.h - 2;
      const trussBot = oy + pl.h + trussH - 4;
      c.strokeStyle = '#182438';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(ox + 14, trussTop);
      c.lineTo(ox + 24, trussBot);
      c.lineTo(ox + pl.w - 24, trussBot);
      c.lineTo(ox + pl.w - 14, trussTop);
      c.stroke();

      c.strokeStyle = '#253652';
      c.lineWidth = 2.2;
      c.beginPath();
      const step = 32;
      for (let tx = ox + 24; tx < ox + pl.w - 36; tx += step) {
        c.moveTo(tx, trussTop);
        c.lineTo(tx + step * 0.5, trussBot);
        c.lineTo(tx + step, trussTop);
      }
      c.stroke();

      c.strokeStyle = hexToRgba(accent, 0.32);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(ox + 28, trussBot - 3);
      c.lineTo(ox + pl.w - 28, trussBot - 3);
      c.stroke();

      // If this platform is a hard Tunnel Ceiling (blockBottom), bake glowing ceiling neon tube fixtures underneath!
      if (pl.blockBottom) {
        const underGlow = c.createLinearGradient(ox, oy + pl.h, ox, oy + pl.h + 18);
        underGlow.addColorStop(0, hexToRgba(rimColor, 0.55));
        underGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = underGlow;
        c.fillRect(ox + 8, oy + pl.h, pl.w - 16, 18);

        c.fillStyle = rimColor;
        c.fillRect(ox + 12, oy + pl.h - 2, pl.w - 24, 3);
      }

      // 2. Beveled Heavy Armored Steel Deck Chassis
      const bevel = pl.solid ? 12 : 8;
      const bodyGrad = c.createLinearGradient(ox, oy, ox, oy + pl.h);
      bodyGrad.addColorStop(0, pl.theme === 'crimson' ? '#4a1c2d' : pl.theme === 'gold' ? '#3d3522' : '#30435f');
      bodyGrad.addColorStop(0.28, pl.theme === 'crimson' ? '#2d1220' : pl.theme === 'gold' ? '#27241c' : '#1e2c44');
      bodyGrad.addColorStop(0.78, '#111a2b');
      bodyGrad.addColorStop(1, '#090e19');

      c.save();
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(ox + pl.w, oy);
      c.lineTo(ox + pl.w, oy + pl.h - bevel);
      c.lineTo(ox + pl.w - bevel, oy + pl.h);
      c.lineTo(ox + bevel, oy + pl.h);
      c.lineTo(ox, oy + pl.h - bevel);
      c.closePath();
      c.fillStyle = bodyGrad;
      c.fill();
      c.clip();

      // 3. Diagonal Hazard Stripes Band
      const stripeH = Math.min(11, pl.h * 0.36);
      const stripeY = oy + pl.h - stripeH - 2;
      c.fillStyle = '#080d17';
      c.fillRect(ox, stripeY, pl.w, stripeH);

      c.fillStyle =
        pl.theme === 'crimson'
          ? 'rgba(255, 30, 86, 0.45)'
          : pl.theme === 'gold'
          ? 'rgba(255, 212, 59, 0.45)'
          : pl.solid || pl.label.includes('BRIDGE') || pl.tier >= 4
          ? 'rgba(255, 180, 28, 0.42)'
          : 'rgba(0, 229, 255, 0.26)';

      for (let sx = ox - 24; sx < ox + pl.w + 24; sx += 22) {
        c.beginPath();
        c.moveTo(sx, stripeY + stripeH);
        c.lineTo(sx + 10, stripeY);
        c.lineTo(sx + 18, stripeY);
        c.lineTo(sx + 8, stripeY + stripeH);
        c.closePath();
        c.fill();
      }

      // 4. Procedural Metal Panel Seams & Specular Bolt/Rivet Heads!
      const panelWidth = 76;
      for (let px = ox + panelWidth; px < ox + pl.w - 18; px += panelWidth) {
        c.fillStyle = 'rgba(4, 7, 14, 0.78)';
        c.fillRect(px, oy + 5, 2, pl.h - stripeH - 7);
        c.fillStyle = 'rgba(186, 214, 247, 0.16)';
        c.fillRect(px + 2, oy + 5, 1, pl.h - stripeH - 7);

        for (const rx of [px - 6, px + 7]) {
          for (const ry of [oy + 9, oy + Math.max(13, pl.h - stripeH - 6)]) {
            if (ry < stripeY - 2) {
              c.fillStyle = '#070b14';
              c.beginPath();
              c.arc(rx, ry + 0.8, 1.8, 0, Math.PI * 2);
              c.fill();
              c.fillStyle = '#94a3b8';
              c.beginPath();
              c.arc(rx, ry, 1.5, 0, Math.PI * 2);
              c.fill();
            }
          }
        }
      }

      c.restore();

      c.strokeStyle = '#060a13';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(ox + pl.w, oy);
      c.lineTo(ox + pl.w, oy + pl.h - bevel);
      c.lineTo(ox + pl.w - bevel, oy + pl.h);
      c.lineTo(ox + bevel, oy + pl.h);
      c.lineTo(ox, oy + pl.h - bevel);
      c.closePath();
      c.stroke();

      // 5. Armored Chamfered End-Bumpers with Neon Indicator Slits
      for (const isLeft of [true, false]) {
        const bx = isLeft ? ox : ox + pl.w - 14;
        c.fillStyle = '#283852';
        c.fillRect(bx, oy - 1, 14, Math.min(16, pl.h - 4));
        c.strokeStyle = '#050912';
        c.strokeRect(bx, oy - 1, 14, Math.min(16, pl.h - 4));
        c.fillStyle = accent;
        c.fillRect(bx + 3, oy + 3, 8, 3.5);
      }

      // 6. HIGH-CONTRAST WALKABLE TOP SURFACE NEON RIM LIGHT
      const rimGlow = c.createLinearGradient(ox, oy - 8, ox, oy + 6);
      rimGlow.addColorStop(0, 'rgba(0, 0, 0, 0)');
      rimGlow.addColorStop(0.58, hexToRgba(rimColor, 0.38));
      rimGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = rimGlow;
      c.fillRect(ox + 2, oy - 8, pl.w - 4, 14);

      c.fillStyle = rimColor;
      c.fillRect(ox + 3, oy + 1.5, pl.w - 6, 2.8);
      c.fillStyle = '#ffffff';
      c.fillRect(ox + 2, oy, pl.w - 4, 1.8);

      c.font = '700 9.5px "Chakra Petch", sans-serif';
      c.fillStyle = 'rgba(226, 238, 255, 0.62)';
      c.textAlign = 'left';
      c.fillText(pl.label, ox + 18, oy + pl.h - 4);

      sprites.set(i, { canvas: off, padGlow, accent, trussH });
    }

    return sprites;
  }

  render(state, viewportW, viewportH) {
    const ctx = this.ctx;
    const {
      camera,
      fighters,
      pickups,
      droppedWeapons = [],
      sectors = [],
      projectiles,
      vfx,
      player,
      time,
    } = state;

    // 1. 4-Layer Deep Cyberpunk / VR Dome Parallax Background (Screen + Parallax Space)
    this._drawMultiLayerParallax(ctx, camera, viewportW, viewportH, time);

    ctx.save();
    camera.applyTransform(ctx, viewportW, viewportH);

    // 2. World-Space Arena Pillars, Volumetric Spotlights, Containment Walls & Ring-Out Plasma Abyss
    this._drawArenaWorldProps(ctx, time);

    // 3. Pre-Baked Riveted Steel & Truss Platforms + Animated Hover-Thruster Plumes
    this._drawPlatforms(ctx, time);

    // 3a. Wall / Ceiling / Ledge Red-Orange Neon Spike Traps!
    this._drawNeonSpikes(ctx, time);

    // 3b. Battlefield-Style Conquest Territories, Fortified Energy Barricades & 10s Capture Gauges!
    if (sectors && sectors.length > 0) {
      this._drawConquestSectors(ctx, sectors, player, time);
    }

    // 3c. Stealth Curtain / Digital Reeds (Back Layer behind characters)
    this._drawStealthFieldsBack(ctx, time);

    // 4. Fake-Glow Holographic Pedestal Pickups (15s radial respawn + 1-of-1 Unique ARC lock badge)
    this._drawPickups(ctx, pickups, time);

    // 4b. Contested Dropped ARC Weapon on Arena Floor (Sky Beacon + Bouncing Neon Gun + Lightning Sparks!)
    this._drawDroppedWeapons(ctx, droppedWeapons, time);

    // 5. Fast-Drop Aerodynamic Airflow Streaks & Landing Spot Ring
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive && f.fallWarningActive && (!player || f.isVisibleTo(player))) {
        this._drawFallHazardIndicators(ctx, f, time);
      }
    }

    // 6. Futuristic Gladiator Exo-Suits + Stealth Semi-Transparency + Enemy Marker + Lock-On Reticle
    const lockedEnemyId = player && player.alive ? player.lockOnTargetId : null;
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive) {
        this._drawFighterWithPlate(ctx, f, time, f.id === lockedEnemyId, player);
      }
    }

    // 6b. Stealth Curtain / Digital Reeds (Front Layer swaying in front of characters!)
    this._drawStealthFieldsFront(ctx, fighters, time);

    // 7. Neon Fake-Glow Projectiles (Plasma Bolts, Finned Missiles, Homing Nova Sun)
    this._drawProjectiles(ctx, projectiles, time);

    // 8. Layered Combat VFX (Casings, Shattered Armor Shards, Booster Smoke/Flames, Explosions)
    vfx.render(ctx);

    ctx.restore();

    // 9. Cinematic Vignette, High-Speed Edge Wind Streaks & Off-Screen Contested Radar Pointer
    this._drawPostAtmosphere(ctx, viewportW, viewportH, player, time);
    this._drawOffscreenArcTracker(
      ctx,
      camera,
      viewportW,
      viewportH,
      fighters,
      droppedWeapons,
      pickups,
      sectors,
      player,
      time
    );
  }

  // Wall / Ceiling / Ledge Red-Orange Neon Energy Spike Traps!
  _drawNeonSpikes(ctx, time) {
    if (!NEON_SPIKES || NEON_SPIKES.length === 0) return;
    const pulse = 0.76 + 0.24 * Math.sin(time * 9.5);

    for (let i = 0; i < NEON_SPIKES.length; i++) {
      const sp = NEON_SPIKES[i];
      ctx.save();

      // Soft crimson/orange warning aura
      drawFakeGlow(
        ctx,
        sp.x + sp.w * 0.5,
        sp.y + sp.h * 0.5,
        Math.max(sp.w, sp.h) * 0.62,
        '#ff3b1f',
        0.26 * pulse
      );

      const toothStep = 20;
      if (sp.dir === 'right' || sp.dir === 'left') {
        const isRight = sp.dir === 'right';
        const baseX = isRight ? sp.x : sp.x + sp.w;
        const tipX = isRight ? sp.x + sp.w : sp.x;
        const railW = 7;

        // Armored hazard mounting rail
        ctx.fillStyle = '#1a1118';
        ctx.strokeStyle = '#ff5722';
        ctx.lineWidth = 1.4;
        ctx.fillRect(isRight ? sp.x : sp.x + sp.w - railW, sp.y, railW, sp.h);
        ctx.strokeRect(isRight ? sp.x : sp.x + sp.w - railW, sp.y, railW, sp.h);

        // Serrated Red-Orange Neon Plasma Teeth
        const count = Math.max(2, Math.floor(sp.h / toothStep));
        const segH = sp.h / count;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < count; k++) {
          const y0 = sp.y + k * segH;
          const yMid = y0 + segH * 0.5;
          const y1 = y0 + segH;
          const flicker = 0.8 + 0.2 * Math.sin(time * 18 + k * 1.9 + i);

          // Outer crimson-orange plasma blade
          ctx.fillStyle = `rgba(255, 58, 36, ${0.88 * flicker})`;
          ctx.beginPath();
          ctx.moveTo(isRight ? baseX + railW - 1 : baseX - railW + 1, y0 + 1.5);
          ctx.lineTo(tipX, yMid);
          ctx.lineTo(isRight ? baseX + railW - 1 : baseX - railW + 1, y1 - 1.5);
          ctx.closePath();
          ctx.fill();

          // Inner hot amber-white energy core
          ctx.fillStyle = `rgba(255, 206, 84, ${0.92 * flicker})`;
          ctx.beginPath();
          ctx.moveTo(isRight ? baseX + railW : baseX - railW, y0 + segH * 0.28);
          ctx.lineTo(isRight ? tipX - 3 : tipX + 3, yMid);
          ctx.lineTo(isRight ? baseX + railW : baseX - railW, y1 - segH * 0.28);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else {
        // Ceiling / Under-Deck downward spikes (`dir === 'down'`) or upward (`dir === 'up'`)
        const isDown = sp.dir !== 'up';
        const baseY = isDown ? sp.y : sp.y + sp.h;
        const tipY = isDown ? sp.y + sp.h : sp.y;
        const railH = 7;

        ctx.fillStyle = '#1a1118';
        ctx.strokeStyle = '#ff5722';
        ctx.lineWidth = 1.4;
        ctx.fillRect(sp.x, isDown ? sp.y : sp.y + sp.h - railH, sp.w, railH);
        ctx.strokeRect(sp.x, isDown ? sp.y : sp.y + sp.h - railH, sp.w, railH);

        const count = Math.max(3, Math.floor(sp.w / toothStep));
        const segW = sp.w / count;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < count; k++) {
          const x0 = sp.x + k * segW;
          const xMid = x0 + segW * 0.5;
          const x1 = x0 + segW;
          const flicker = 0.8 + 0.2 * Math.sin(time * 18 + k * 1.7 + i);

          ctx.fillStyle = `rgba(255, 58, 36, ${0.88 * flicker})`;
          ctx.beginPath();
          ctx.moveTo(x0 + 1.5, isDown ? baseY + railH - 1 : baseY - railH + 1);
          ctx.lineTo(xMid, tipY);
          ctx.lineTo(x1 - 1.5, isDown ? baseY + railH - 1 : baseY - railH + 1);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = `rgba(255, 206, 84, ${0.92 * flicker})`;
          ctx.beginPath();
          ctx.moveTo(x0 + segW * 0.28, isDown ? baseY + railH : baseY - railH);
          ctx.lineTo(xMid, isDown ? tipY - 3 : tipY + 3);
          ctx.lineTo(x1 - segW * 0.28, isDown ? baseY + railH : baseY - railH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }
  }

  // Stealth Field / Digital Reeds (Back Layer: emitter strip, optical cloak mist & rear swaying strands)
  _drawStealthFieldsBack(ctx, time) {
    if (!STEALTH_ZONES || STEALTH_ZONES.length === 0) return;

    for (let i = 0; i < STEALTH_ZONES.length; i++) {
      const sz = STEALTH_ZONES[i];
      const pulse = 0.78 + 0.22 * Math.sin(time * 3.8 + i);

      ctx.save();
      // Optical Cloak Mist Curtain
      const mistGrad = ctx.createLinearGradient(sz.x, sz.y - sz.h, sz.x, sz.y);
      mistGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      mistGrad.addColorStop(0.5, `rgba(22, 244, 139, ${0.07 * pulse})`);
      mistGrad.addColorStop(1, `rgba(0, 229, 255, ${0.2 * pulse})`);
      ctx.fillStyle = mistGrad;
      ctx.fillRect(sz.x, sz.y - sz.h, sz.w, sz.h);

      // Floor Emitter Base Bar
      ctx.fillStyle = '#0b1e28';
      ctx.fillRect(sz.x, sz.y - 4, sz.w, 4);
      ctx.fillStyle = '#16f48b';
      ctx.fillRect(sz.x + 4, sz.y - 3, sz.w - 8, 2);

      // Subtle holographic header tag
      ctx.font = '700 9.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(125, 249, 255, ${0.42 * pulse})`;
      ctx.fillText('◈ STEALTH FIELD ◈', sz.x + sz.w * 0.5, sz.y - sz.h - 4);

      // Rear Neon Energy Reeds
      ctx.globalCompositeOperation = 'lighter';
      const step = 18;
      for (let rx = sz.x + 10; rx <= sz.x + sz.w - 10; rx += step) {
        const seed = rx * 0.13 + i * 2.7;
        const reedH = sz.h * (0.62 + 0.28 * Math.sin(seed * 3.1));
        const sway = Math.sin(time * 2.9 + seed) * 9;
        ctx.strokeStyle =
          Math.floor(rx / step) % 2 === 0
            ? 'rgba(22, 244, 139, 0.26)'
            : 'rgba(0, 229, 255, 0.24)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(rx, sz.y - 2);
        ctx.quadraticCurveTo(rx + sway * 0.45, sz.y - reedH * 0.55, rx + sway, sz.y - reedH);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // Stealth Field / Digital Reeds (Front Layer: bright neon strands parting & swaying in front of fighters!)
  _drawStealthFieldsFront(ctx, fighters, time) {
    if (!STEALTH_ZONES || STEALTH_ZONES.length === 0) return;

    for (let i = 0; i < STEALTH_ZONES.length; i++) {
      const sz = STEALTH_ZONES[i];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      const step = 14;
      for (let rx = sz.x + 6; rx <= sz.x + sz.w - 6; rx += step) {
        const seed = rx * 0.19 + i * 1.7;
        const reedH = sz.h * (0.7 + 0.28 * Math.cos(seed * 2.3));
        let sway = Math.sin(time * 3.6 + seed) * 11;

        // Bend reeds dynamically away from any moving fighter brushing through!
        for (let fIdx = 0; fIdx < fighters.length; fIdx++) {
          const f = fighters[fIdx];
          if (!f.alive || !f.inStealthZone) continue;
          const dx = rx - f.x;
          if (Math.abs(dx) < 44 && Math.abs(f.y - (sz.y - 30)) < 75) {
            const push = (1 - Math.abs(dx) / 44) * (dx >= 0 ? 14 : -14) + f.vx * 0.018;
            sway += Math.max(-20, Math.min(20, push));
          }
        }

        const isEmerald = Math.floor(rx / step) % 2 === 0;
        ctx.strokeStyle = isEmerald ? 'rgba(22, 244, 139, 0.52)' : 'rgba(0, 229, 255, 0.48)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rx, sz.y - 2);
        ctx.quadraticCurveTo(rx + sway * 0.45, sz.y - reedH * 0.52, rx + sway, sz.y - reedH);
        ctx.stroke();

        // Glowing digital spore tip at top of reed
        ctx.fillStyle = isEmerald ? 'rgba(167, 243, 208, 0.78)' : 'rgba(165, 243, 252, 0.78)';
        ctx.beginPath();
        ctx.arc(rx + sway, sz.y - reedH, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  _drawMultiLayerParallax(ctx, camera, w, h, time) {
    // --- LAYER 0 (FAR - 0.08x): Deep Navy / Dark Slate Gradient + Giant VR Geodesic Dome Ribs ---
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#040711');
    skyGrad.addColorStop(0.38, '#091326');
    skyGrad.addColorStop(0.76, '#101f38');
    skyGrad.addColorStop(1, '#16233b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    const camOffsetX = camera.x - ARENA.WIDTH * 0.5;
    const camOffsetY = camera.y - ARENA.HEIGHT * 0.5;

    // Giant VR Arena Geodesic Dome Structural Ribs & Overhead Ocular Ring
    ctx.save();
    const domeX = w * 0.5 - camOffsetX * 0.08;
    const domeY = h * 0.46 - camOffsetY * 0.07;
    ctx.translate(domeX, domeY);

    const domeRadius = Math.max(w, h) * 0.78;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.075)';
    ctx.lineWidth = 3;
    for (let r = 0.45; r <= 1.15; r += 0.23) {
      ctx.beginPath();
      ctx.arc(0, domeRadius * 0.32, domeRadius * r, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();
    }

    // Radial Steel Arch Ribs converging toward the VR Dome Apex
    ctx.strokeStyle = 'rgba(15, 28, 48, 0.85)';
    ctx.lineWidth = 10;
    for (let a = -5; a <= 5; a++) {
      const ang = -Math.PI * 0.5 + a * 0.16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * domeRadius * 0.2, Math.sin(ang) * domeRadius * 0.2);
      ctx.lineTo(Math.cos(ang) * domeRadius * 1.25, Math.sin(ang) * domeRadius * 1.25 + 240);
      ctx.stroke();
    }
    ctx.restore();

    // --- LAYER 1 (MID-FAR - 0.20x): Cyberpunk Megastructure Steel Tower Silhouettes & Atmospheric Haze ---
    ctx.save();
    const l1X = w * 0.5 - camOffsetX * 0.2;
    const l1Y = h * 0.62 - camOffsetY * 0.14;
    ctx.translate(l1X, l1Y);

    const towers = [
      { x: -1040, w: 170, h: 740, neon: '#00e5ff' },
      { x: -730, w: 210, h: 580, neon: '#ff9d1c' },
      { x: -380, w: 250, h: 820, neon: '#00e5ff' },
      { x: 110, w: 240, h: 760, neon: '#ff2a54' },
      { x: 460, w: 195, h: 610, neon: '#00e5ff' },
      { x: 790, w: 185, h: 730, neon: '#ffd43b' },
    ];

    for (const tw of towers) {
      ctx.fillStyle = 'rgba(7, 13, 25, 0.82)';
      ctx.beginPath();
      ctx.moveTo(tw.x, 480);
      ctx.lineTo(tw.x, 480 - tw.h);
      ctx.lineTo(tw.x + tw.w * 0.24, 480 - tw.h - 42);
      ctx.lineTo(tw.x + tw.w * 0.76, 480 - tw.h - 42);
      ctx.lineTo(tw.x + tw.w, 480 - tw.h);
      ctx.lineTo(tw.x + tw.w, 480);
      ctx.closePath();
      ctx.fill();

      // Distant Cyber Window Grid & Vertical Neon Spine
      ctx.fillStyle = hexToRgba(tw.neon, 0.12);
      ctx.fillRect(tw.x + tw.w * 0.47, 480 - tw.h + 20, 5, tw.h - 80);
      for (let wy = 480 - tw.h + 60; wy < 360; wy += 48) {
        ctx.fillRect(tw.x + 22, wy, tw.w - 44, 2);
      }
    }
    ctx.restore();

    // Soft Atmospheric Haze Band separating far dome from mid-ground
    const hazeGrad = ctx.createLinearGradient(0, h * 0.25, 0, h);
    hazeGrad.addColorStop(0, 'rgba(10, 22, 42, 0)');
    hazeGrad.addColorStop(0.55, 'rgba(16, 36, 64, 0.22)');
    hazeGrad.addColorStop(1, 'rgba(12, 22, 40, 0.42)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, w, h);

    // --- LAYER 2 (MID-NEAR - 0.42x): Blurred Neon Hologram Billboards & Drifting Energy Particles ---
    ctx.save();
    const l2X = w * 0.5 - (camera.x - ARENA.WIDTH * 0.5) * 0.42;
    const l2Y = h * 0.5 - (camera.y - ARENA.HEIGHT * 0.5) * 0.36;
    ctx.translate(l2X - 1400, l2Y - 1300);

    for (let i = 0; i < this.holoBillboards.length; i++) {
      const bb = this.holoBillboards[i];
      const flicker = 0.82 + 0.18 * Math.sin(time * 3.5 + i * 2.1);

      // Soft Fake Glow behind billboard
      drawFakeGlow(ctx, bb.x + bb.w * 0.5, bb.y + bb.h * 0.5, bb.w * 0.72, bb.color, 0.16 * flicker);

      // Translucent Hologram Frame
      ctx.fillStyle = hexToRgba(bb.color, 0.065 * flicker);
      ctx.strokeStyle = hexToRgba(bb.color, 0.28 * flicker);
      ctx.lineWidth = 1.5;
      ctx.fillRect(bb.x, bb.y, bb.w, bb.h);
      ctx.strokeRect(bb.x, bb.y, bb.w, bb.h);

      // Hologram Scanlines
      ctx.fillStyle = hexToRgba(bb.color, 0.07 * flicker);
      for (let sy = bb.y + 6; sy < bb.y + bb.h - 4; sy += 8) {
        ctx.fillRect(bb.x + 4, sy, bb.w - 8, 2);
      }

      // Corner Brackets
      ctx.fillStyle = hexToRgba(bb.color, 0.55 * flicker);
      ctx.fillRect(bb.x - 2, bb.y - 2, 12, 3);
      ctx.fillRect(bb.x + bb.w - 10, bb.y + bb.h - 1, 12, 3);

      // Holographic Typography
      ctx.textAlign = 'center';
      ctx.font = '700 20px "Russo One", "Chakra Petch", sans-serif';
      ctx.fillStyle = hexToRgba(bb.color, 0.34 * flicker);
      ctx.fillText(bb.title, bb.x + bb.w * 0.5, bb.y + 44);

      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = hexToRgba('#e2f1ff', 0.28 * flicker);
      ctx.fillText(bb.sub, bb.x + bb.w * 0.5, bb.y + 66);
    }
    ctx.restore();

    // Drifting Fine Energy Motes / Dust (0.55x parallax)
    const mxShift = camera.x * 0.45;
    const myShift = camera.y * 0.45;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.energyMotes.length; i++) {
      const m = this.energyMotes[i];
      const sx = (((m.x - mxShift + Math.sin(time * 0.8 + m.driftPhase) * 24) % w) + w) % w;
      const sy = (((m.y - myShift - time * m.speedY) % h) + h) % h;
      const pulse = m.alpha * (0.6 + 0.4 * Math.sin(time * 2.2 + i));
      ctx.fillStyle = m.isCyan
        ? `rgba(0, 229, 255, ${pulse * 0.55})`
        : `rgba(255, 176, 64, ${pulse * 0.5})`;
      ctx.beginPath();
      ctx.arc(sx, sy, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawArenaWorldProps(ctx, time) {
    const activeMap = getActiveMapId();
    const isConquest = activeMap === 'conquest';

    // 1. Vertical Industrial Columns with Cross-Bracing Girders
    const pillarXs = isConquest
      ? [440, 1260, 2200, 3140, 3960]
      : [360, 1050, 1750, 2440];
    ctx.fillStyle = 'rgba(9, 16, 30, 0.48)';
    ctx.strokeStyle = 'rgba(148, 187, 233, 0.05)';
    ctx.lineWidth = 2;

    for (const px of pillarXs) {
      ctx.fillRect(px - 32, 120, 64, ARENA.FLOOR_Y - 80);
      ctx.beginPath();
      for (let y = 160; y < ARENA.FLOOR_Y - 120; y += 140) {
        ctx.moveTo(px - 30, y);
        ctx.lineTo(px + 30, y + 70);
        ctx.lineTo(px - 30, y + 140);
      }
      ctx.stroke();
    }

    // 2. Angled Volumetric Stadium Spotlights sweeping diagonally down from the upper dome!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sway = Math.sin(time * 0.7) * 90;
    const beams = isConquest
      ? [
          { topX: 480, botX: 1350 + sway, wTop: 210, wBot: 640, color: '0, 229, 255', alpha: 0.055 },
          { topX: 2200, botX: 2200 - sway * 0.6, wTop: 200, wBot: 580, color: '255, 212, 59', alpha: 0.038 },
          { topX: 3920, botX: 3050 - sway, wTop: 210, wBot: 640, color: '255, 42, 84', alpha: 0.052 },
        ]
      : [
          { topX: 260, botX: 1120 + sway, wTop: 180, wBot: 520, color: '0, 229, 255', alpha: 0.055 },
          { topX: 1180, botX: 1880 - sway * 0.6, wTop: 160, wBot: 460, color: '0, 210, 255', alpha: 0.042 },
          { topX: 2540, botX: 1640 - sway, wTop: 180, wBot: 520, color: '255, 165, 40', alpha: 0.048 },
        ];

    for (const b of beams) {
      const grad = ctx.createLinearGradient(b.topX, 60, b.botX, ARENA.FLOOR_Y);
      grad.addColorStop(0, `rgba(${b.color}, ${b.alpha * 1.45})`);
      grad.addColorStop(0.55, `rgba(${b.color}, ${b.alpha * 0.65})`);
      grad.addColorStop(1, `rgba(${b.color}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.topX - b.wTop * 0.5, 50);
      ctx.lineTo(b.topX + b.wTop * 0.5, 50);
      ctx.lineTo(b.botX + b.wBot * 0.5, ARENA.FLOOR_Y);
      ctx.lineTo(b.botX - b.wBot * 0.5, ARENA.FLOOR_Y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Outer Energy Containment Wall Emitters
    for (const wallX of [38, ARENA.WIDTH - 38]) {
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wallX, 70);
      ctx.lineTo(wallX, ARENA.VOID_LIMIT_Y);
      ctx.stroke();

      for (let ny = 180; ny < ARENA.FLOOR_Y; ny += 240) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wallX - 9, ny - 14, 18, 28);
        ctx.fillStyle = isConquest && wallX > ARENA.WIDTH * 0.5 ? '#ff2a54' : '#00e5ff';
        ctx.fillRect(wallX - 3, ny - 8, 6, 16);
      }
    }

    // 4. Map-Specific Sector Signboards & Map 2 Trinity Crossroads Neon Tunnel Lighting!
    if (activeMap === 'trinity') {
      this._drawTrinityCrossroadsZones(ctx, time);
    } else {
      const tiers = isConquest
        ? [
            { y: 3085, code: '1F', title: 'FRONTLINE TRENCHES // SECTORS A · B · C', tag: 'BLUE WEST HQ  ◀─── 10.0s STAY TO CAPTURE ───▶  RED EAST HQ' },
            { y: 2565, code: '2F', title: 'TACTICAL OVERWATCH GALLERIES', tag: 'ALTITUDE +540M // HYPER-CANON WEST & AEGIS CORE EAST' },
            { y: 2055, code: '3F', title: 'CENTRAL CITADEL // SECTOR D (DELTA)', tag: 'ALTITUDE +1050M // UNIQUE ARC LIGHTNING SHRINE' },
            { y: 1555, code: '4F', title: 'AERIAL OUTPOSTS // SECTORS E & F', tag: 'ALTITUDE +1550M // HIGHLAND GARRISON BASTIONS' },
            { y: 1055, code: '5F', title: 'STRATOSPHERE ASSAULT BRIDGES', tag: 'ALTITUDE +2050M // UPPER APPROACH DECKS' },
            { y: 505, code: '6F', title: 'SKY COMMAND // SECTOR G (GOLF)', tag: 'ALTITUDE +2600M // SUPREME ORBITAL CITADEL' },
          ]
        : [
            { y: 2335, code: '01', title: 'COLISEUM MAIN DECK', tag: 'RING-OUT ABYSS ON OUTER FLANKS' },
            { y: 1905, code: '02', title: 'TACTICAL GALLERIES', tag: 'ALTITUDE +460M' },
            { y: 1425, code: '03', title: 'AERIAL COMBAT HUB', tag: 'ALTITUDE +940M // ROCKET & HEALTH ZONE' },
            { y: 965, code: '04', title: 'SKYLINE SPIRES', tag: 'ALTITUDE +1400M // MEGA PICKUP ZONE' },
            { y: 485, code: '05', title: 'APEX NOVA CROWN', tag: 'ALTITUDE +1880M // ULTIMATE NOVA WEAPON' },
          ];

      ctx.save();
      for (const t of tiers) {
        const cx = ARENA.WIDTH * 0.5;
        const lineGrad = ctx.createLinearGradient(220, t.y, ARENA.WIDTH - 220, t.y);
        lineGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
        lineGrad.addColorStop(0.5, 'rgba(148, 187, 233, 0.085)');
        lineGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
        ctx.fillStyle = lineGrad;
        ctx.fillRect(220, t.y + 18, ARENA.WIDTH - 440, 2);

        ctx.textAlign = 'center';
        ctx.font = '700 26px "Russo One", "Chakra Petch", sans-serif';
        ctx.fillStyle = 'rgba(226, 238, 255, 0.068)';
        ctx.fillText(`SECTOR ${t.code} // ${t.title}`, cx, t.y);

        ctx.font = '700 11.5px "Chakra Petch", sans-serif';
        ctx.fillStyle = 'rgba(0, 229, 255, 0.17)';
        ctx.fillText(t.tag, cx, t.y + 14);
      }
      ctx.restore();
    }

    // 5. Bottom Ring-Out Plasma Reactor Abyss
    const abyssPulse = 0.68 + 0.32 * Math.sin(time * 4.5);
    const voidGrad = ctx.createLinearGradient(0, ARENA.FLOOR_Y + 20, 0, ARENA.VOID_LIMIT_Y);
    voidGrad.addColorStop(0, 'rgba(255, 42, 84, 0)');
    voidGrad.addColorStop(0.65, `rgba(255, 42, 84, ${0.2 * abyssPulse})`);
    voidGrad.addColorStop(1, `rgba(255, 60, 100, ${0.56 * abyssPulse})`);
    ctx.fillStyle = voidGrad;
    ctx.fillRect(40, ARENA.FLOOR_Y + 20, ARENA.WIDTH - 80, ARENA.VOID_LIMIT_Y - ARENA.FLOOR_Y);

    ctx.save();
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255, 72, 108, ${0.58 + 0.3 * Math.sin(time * 8)})`;
    const pitLabelX = activeMap === 'trinity' ? 110 : 120;
    ctx.fillText('▼ RING-OUT ▼', pitLabelX, ARENA.FLOOR_Y + 18);
    ctx.fillText('▼ RING-OUT ▼', ARENA.WIDTH - pitLabelX, ARENA.FLOOR_Y + 18);
    ctx.restore();
  }

  // Battlefield-Style Conquest Territory Outpost & Fortification Renderer:
  // - Territory floor zone strip, holographic beacon pylon & team banner flag
  // - When captured (owner !== null), builds Fortified Tactical Energy Barricades on both flanks + Garrison Heal Aura!
  // - Live 10.0s Capture Progress Bar (shows exact seconds `6.4s / 10.0s` or `CONTESTED!` or `VACATED -> 0.0s`)
  _drawConquestSectors(ctx, sectors, player, time) {
    const capMax = CONQUEST_CONFIG.CAPTURE_TIME_SEC || 10.0;

    for (let i = 0; i < sectors.length; i++) {
      const s = sectors[i];
      const ownerColor =
        s.owner === 'blue' ? '#00e5ff' : s.owner === 'red' ? '#ff2a54' : '#94a3b8';
      const ownerRgb =
        s.owner === 'blue' ? '0, 229, 255' : s.owner === 'red' ? '255, 42, 84' : '148, 163, 184';
      const activeTeam = s.capturingTeam || s.owner;
      const activeColor =
        activeTeam === 'blue' ? '#00e5ff' : activeTeam === 'red' ? '#ff2a54' : '#cbd5e1';
      const pulse = 0.74 + 0.26 * Math.sin(time * 5.2 + i * 1.1);
      const justCapturedGlow = s.justCapturedTimer > 0 ? s.justCapturedTimer / 1.8 : 0;

      const leftX = s.x - s.halfW;
      const rightX = s.x + s.halfW;
      const width = s.halfW * 2;
      const floorY = s.y;

      ctx.save();

      // 1. Territory Zone Atmospheric Curtain & Floor Boundary Strip
      const zoneH = 148;
      const zoneGrad = ctx.createLinearGradient(s.x, floorY - zoneH, s.x, floorY);
      zoneGrad.addColorStop(0, `rgba(${ownerRgb}, 0)`);
      zoneGrad.addColorStop(
        0.65,
        `rgba(${ownerRgb}, ${(s.owner ? 0.075 : 0.035) * pulse + justCapturedGlow * 0.18})`
      );
      zoneGrad.addColorStop(
        1,
        `rgba(${ownerRgb}, ${(s.owner ? 0.22 : 0.1) * pulse + justCapturedGlow * 0.3})`
      );
      ctx.fillStyle = zoneGrad;
      ctx.fillRect(leftX, floorY - zoneH, width, zoneH);

      // Glowing territory floor threshold bar & boundary corner posts
      ctx.fillStyle = ownerColor;
      ctx.fillRect(leftX, floorY - 3.5, width, 3.5);
      for (const bx of [leftX, rightX]) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx - 5, floorY - 22, 10, 22);
        ctx.fillStyle = s.contested ? '#ffd43b' : activeColor;
        ctx.fillRect(bx - 2, floorY - 20, 4, 16);
      }

      // 2. FORTIFIED OUTPOST CONSTRUCTION (Built automatically once a team owns the sector!)
      if (s.owner !== null) {
        for (const side of [-1, 1]) {
          const wallX = s.x + side * (s.halfW - 16);
          const wallH = 62;

          // Armored steel emitter base
          ctx.fillStyle = '#182438';
          ctx.strokeStyle = '#070b14';
          ctx.lineWidth = 1.6;
          ctx.fillRect(wallX - 9, floorY - 16, 18, 16);
          ctx.strokeRect(wallX - 9, floorY - 16, 18, 16);

          // Translucent Neon Tactical Energy Barricade Shield (blocks enemy bullets!)
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const shieldGrad = ctx.createLinearGradient(wallX - 7, floorY - wallH, wallX + 7, floorY - 14);
          shieldGrad.addColorStop(0, `rgba(${ownerRgb}, ${0.52 * pulse})`);
          shieldGrad.addColorStop(0.5, `rgba(${ownerRgb}, ${0.26 * pulse})`);
          shieldGrad.addColorStop(1, `rgba(${ownerRgb}, ${0.44 * pulse})`);
          ctx.fillStyle = shieldGrad;
          ctx.beginPath();
          ctx.moveTo(wallX - 6, floorY - 14);
          ctx.lineTo(wallX - 6, floorY - wallH + 8);
          ctx.lineTo(wallX, floorY - wallH);
          ctx.lineTo(wallX + 6, floorY - wallH + 8);
          ctx.lineTo(wallX + 6, floorY - 14);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = ownerColor;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
        }

        // Subtle Garrison Supply Aura (+HP / +ARMOR Crosses rising slowly inside owned base)
        ctx.save();
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(${ownerRgb}, ${0.42 * pulse})`;
        ctx.fillText(
          s.owner === 'blue' ? '🛡️ BLUE FORTIFIED // +HP +ARMOR' : '🛡️ RED FORTIFIED // +HP +ARMOR',
          s.x,
          floorY - 8
        );
        ctx.restore();
      }

      // 3. Central Outpost Command Pylon & Holographic Team Flag Banner
      const pylonH = 112;
      // Heavy pedestal base
      ctx.fillStyle = '#162235';
      ctx.strokeStyle = '#050912';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - 26, floorY);
      ctx.lineTo(s.x - 18, floorY - 14);
      ctx.lineTo(s.x + 18, floorY - 14);
      ctx.lineTo(s.x + 26, floorY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pylon mast
      ctx.fillStyle = '#1e2f48';
      ctx.fillRect(s.x - 4, floorY - pylonH, 8, pylonH - 14);
      ctx.fillStyle = ownerColor;
      ctx.fillRect(s.x - 1.5, floorY - pylonH + 4, 3, pylonH - 20);

      // Holographic Flag Pennant (rises with capture progress or waves proudly when owned!)
      const flagProgress =
        s.capturingTeam && s.progress > 0 ? Math.min(1, s.progress / capMax) : s.owner ? 1.0 : 0.28;
      const flagY = floorY - 26 - flagProgress * (pylonH - 36);
      const flagColor = s.capturingTeam ? activeColor : ownerColor;
      const wave = Math.sin(time * 7 + i) * 4;

      drawFakeGlow(ctx, s.x + 18, flagY + 12, 44, flagColor, 0.28 * pulse);

      ctx.fillStyle = hexToRgba(flagColor, 0.34);
      ctx.strokeStyle = flagColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x + 4, flagY);
      ctx.lineTo(s.x + 54, flagY + 6 + wave);
      ctx.lineTo(s.x + 44, flagY + 24 + wave * 0.6);
      ctx.lineTo(s.x + 4, flagY + 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 13px "Russo One", "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(s.id, s.x + 25, flagY + 18 + wave * 0.3);

      // 4. Overhead Sector Signboard + Live 10.0s Capture Progress Bar (See-Through!)
      const hudY = floorY - pylonH - 34;
      const boxW = 160;
      const boxH = s.progress > 0 || s.contested ? 38 : 22;

      ctx.save();
      ctx.fillStyle = 'rgba(5, 10, 22, 0.22)';
      ctx.strokeStyle = hexToRgba(
        s.contested ? '#ffd43b' : s.progress > 0 ? activeColor : ownerColor,
        s.progress > 0 || s.contested ? 0.65 : 0.42
      );
      ctx.lineWidth = s.progress > 0 || s.contested ? 1.4 : 1.0;
      ctx.fillRect(s.x - boxW * 0.5, hudY, boxW, boxH);
      ctx.strokeRect(s.x - boxW * 0.5, hudY, boxW, boxH);

      // Sector Title (`[B] BRAVO · BLUE` etc.)
      const ownerLabel = s.owner === 'blue' ? 'BLUE' : s.owner === 'red' ? 'RED' : 'NEUTRAL';
      ctx.font = '700 10.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(3, 6, 14, 0.85)';
      ctx.fillText(`[${s.id}] ${s.name} · ${ownerLabel}`, s.x + 1, hudY + 15);
      ctx.fillStyle = hexToRgba(ownerColor, 0.86);
      ctx.fillText(`[${s.id}] ${s.name} · ${ownerLabel}`, s.x, hudY + 14);

      // Active 10.0s Capture Gauge or Contested Alert
      if (s.contested) {
        ctx.font = '700 10px "Chakra Petch", sans-serif';
        ctx.fillStyle = 'rgba(3, 6, 14, 0.85)';
        ctx.fillText('⚔️ CONTESTED! CLEAR ENEMY', s.x + 1, hudY + 32);
        ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? 'rgba(255, 212, 59, 0.9)' : 'rgba(255, 157, 28, 0.9)';
        ctx.fillText('⚔️ CONTESTED! CLEAR ENEMY', s.x, hudY + 31);
      } else if (s.capturingTeam && s.progress > 0) {
        const ratio = Math.max(0, Math.min(1, s.progress / capMax));
        const barW = boxW - 18;
        const barX = s.x - barW * 0.5;
        const barY = hudY + 21;

        ctx.fillStyle = 'rgba(10, 16, 30, 0.35)';
        ctx.fillRect(barX, barY, barW, 10);
        ctx.fillStyle = hexToRgba(activeColor, 0.72);
        ctx.fillRect(barX + 1, barY + 1, (barW - 2) * ratio, 8);

        ctx.font = '700 9px "Chakra Petch", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        const teamTag = s.capturingTeam === 'blue' ? 'BLUE' : 'RED';
        ctx.fillText(`${teamTag} ${s.progress.toFixed(1)}s / ${capMax.toFixed(0)}s`, s.x, barY + 8.2);
      }
      ctx.restore();

      ctx.restore();
    }
  }

  // Map 2 (Trinity Crossroads // 삼거리 공방전) Symmetric 3-Way Architectural Neon Lighting:
  // - Left Tunnel: Crimson Neon BFG / HYPER-CANON Tunnel
  // - Center Bay: Open Sky Escape Chimney with upward boost chevrons
  // - Right Tunnel: Gold + Cyan Neon 30s Invincible Core Tunnel
  _drawTrinityCrossroadsZones(ctx, time) {
    const pulse = 0.78 + 0.22 * Math.sin(time * 4.2);

    ctx.save();

    // 1. LEFT CRIMSON TUNNEL (x: 180..1070, y: 2246..2440) — Ultimate HYPER-CANON Armory
    const leftGrad = ctx.createLinearGradient(180, 2340, 1070, 2340);
    leftGrad.addColorStop(0, `rgba(255, 30, 86, ${0.24 * pulse})`);
    leftGrad.addColorStop(0.65, `rgba(190, 18, 60, ${0.12 * pulse})`);
    leftGrad.addColorStop(1, 'rgba(255, 30, 86, 0.02)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(180, 2246, 890, 194);

    // Crimson Tunnel Wall Ribs & Animated Left-Pointing Neon Chevrons
    ctx.strokeStyle = 'rgba(255, 30, 86, 0.22)';
    ctx.lineWidth = 2;
    for (let rx = 250; rx <= 980; rx += 145) {
      ctx.strokeRect(rx, 2254, 8, 178);
      drawFakeGlow(ctx, rx + 4, 2262, 34, '#ff1e56', 0.22 * pulse);
    }

    ctx.font = '700 18px "Russo One", "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 70, 115, 0.34)';
    ctx.fillText('◀ CRIMSON TUNNEL // HYPER-CANON', 640, 2338);
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(255, 212, 59, 0.42)';
    ctx.fillText('[PIERCES & SHATTERS 30s INVINCIBLE SHIELD!]', 640, 2358);

    // Animated directional chevrons leading left toward HYPER-CANON
    for (let c = 0; c < 4; c++) {
      const wave = 0.25 + 0.55 * Math.max(0, Math.sin(time * 6 + c * 0.9));
      const cx = 960 - c * 140;
      ctx.fillStyle = `rgba(255, 30, 86, ${wave})`;
      ctx.fillText('◀', cx, 2398);
    }

    // 2. RIGHT GOLD/CYAN TUNNEL (x: 1730..2620, y: 2246..2440) — 30s Invincible Aegis Core Sanctum
    const rightGrad = ctx.createLinearGradient(1730, 2340, 2620, 2340);
    rightGrad.addColorStop(0, 'rgba(255, 212, 59, 0.02)');
    rightGrad.addColorStop(0.35, `rgba(0, 229, 255, ${0.1 * pulse})`);
    rightGrad.addColorStop(1, `rgba(255, 212, 59, ${0.24 * pulse})`);
    ctx.fillStyle = rightGrad;
    ctx.fillRect(1730, 2246, 890, 194);

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.22)';
    for (let rx = 1820; rx <= 2550; rx += 145) {
      ctx.strokeRect(rx, 2254, 8, 178);
      drawFakeGlow(ctx, rx + 4, 2262, 34, rx % 2 === 0 ? '#ffd43b' : '#00e5ff', 0.22 * pulse);
    }

    ctx.font = '700 18px "Russo One", "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(255, 212, 59, 0.36)';
    ctx.fillText('AEGIS TUNNEL // 30s INVINCIBLE CORE ▶', 2160, 2338);
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(0, 229, 255, 0.44)';
    ctx.fillText('[NULLIFIES ALL NORMAL WEAPONS TO 0 DAMAGE]', 2160, 2358);

    for (let c = 0; c < 4; c++) {
      const wave = 0.25 + 0.55 * Math.max(0, Math.sin(time * 6 - c * 0.9));
      const cx = 1840 + c * 140;
      ctx.fillStyle = `rgba(255, 212, 59, ${wave})`;
      ctx.fillText('▶', cx, 2398);
    }

    // 3. CENTER SPAWN JUNCTION & OPEN VERTICAL ESCAPE CHIMNEY (x: 1090..1710)
    const chimGrad = ctx.createLinearGradient(1400, 1520, 1400, 2440);
    chimGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
    chimGrad.addColorStop(0.5, 'rgba(0, 229, 255, 0.045)');
    chimGrad.addColorStop(1, 'rgba(0, 229, 255, 0.09)');
    ctx.fillStyle = chimGrad;
    ctx.fillRect(1100, 1520, 600, 920);

    // Rising Cyan Updraft Chevrons showing Open Ceiling Escape Path!
    ctx.font = '700 14px "Chakra Petch", sans-serif';
    for (let u = 0; u < 4; u++) {
      const uy = 2360 - (((time * 130 + u * 165) % 660));
      const alpha = Math.sin(((2360 - uy) / 660) * Math.PI) * 0.35;
      ctx.fillStyle = `rgba(0, 229, 255, ${Math.max(0, alpha)})`;
      ctx.fillText('▲ HI-JUMP ESCAPE ▲', 1400, uy);
    }

    ctx.font = '700 22px "Russo One", "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(226, 238, 255, 0.1)';
    ctx.fillText('TRINITY CROSSROADS // OPEN SKY SPAWN', 1400, 2120);
    ctx.fillText('TRINITY AERIAL CORE // 3F ARC HUB', 1400, 1425);
    ctx.fillText('TRINITY APEX // 5F NOVA CROWN', 1400, 545);

    ctx.restore();
  }

  _drawPlatforms(ctx, time) {
    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const baked = this.platformSprites.get(i);

      if (baked) {
        ctx.drawImage(baked.canvas, pl.x - baked.padGlow, pl.y - baked.padGlow);
      }

      // Live Animated Hover-Thruster Plasma Cones underneath non-ceiling aerial platforms
      if (!pl.blockBottom && (pl.tier >= 2 || !pl.solid)) {
        const accent = baked ? baked.accent : '#00e5ff';
        const podOffsets = pl.w > 460 ? [46, pl.w * 0.5, pl.w - 46] : [42, pl.w - 42];
        const jetFlicker = 0.74 + 0.26 * Math.sin(time * 24 + i * 1.7);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const off of podOffsets) {
          const tx = pl.x + off;
          const ty = pl.y + pl.h + 14;

          const hoverGrad = ctx.createLinearGradient(tx, ty, tx, ty + 24);
          hoverGrad.addColorStop(0, '#ffffff');
          hoverGrad.addColorStop(0.35, accent);
          hoverGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
          ctx.fillStyle = hoverGrad;
          ctx.globalAlpha = 0.52 * jetFlicker;
          ctx.beginPath();
          ctx.moveTo(tx - 7, ty);
          ctx.lineTo(tx + 7, ty);
          ctx.lineTo(tx, ty + 20 + jetFlicker * 6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  _drawPickups(ctx, pickups, time) {
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      let padColor = '#16f48b';
      if (p.kind === 'armor') padColor = '#00e5ff';
      else if (p.kind === 'invincible') padColor = '#ffd43b';
      else if (p.kind === 'weapon') padColor = WEAPONS[p.weaponId].color;

      ctx.save();

      // Emitter Pedestal Base + Fake Glow Pad Bloom
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = p.kind === 'invincible' || p.uniqueHyper ? padColor : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x - 28, p.y);
      ctx.lineTo(p.x - 22, p.y - 8);
      ctx.lineTo(p.x + 22, p.y - 8);
      ctx.lineTo(p.x + 28, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p.active ? padColor : 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(p.x - 16, p.y - 6, 32, 3.5);

      if (p.active) {
        const haloR = p.kind === 'invincible' || p.weaponId === HYPER_RELIC.WEAPON_ID ? 42 : 28;
        drawFakeGlow(ctx, p.x, p.y - 6, haloR, padColor, 0.52);
      }

      if (!p.active) {
        if (p.lockedByUnique) {
          ctx.strokeStyle = hexToRgba(padColor, 0.48);
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 30, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = '700 9.5px "Chakra Petch", sans-serif';
          ctx.fillStyle = padColor;
          ctx.textAlign = 'center';
          ctx.fillText('IN PLAY', p.x, p.y - 27);
          ctx.restore();
          continue;
        }

        const totalSec = p.maxTimer || p.respawnSec || COMBAT.PICKUP_RESPAWN_SEC;
        const progress = Math.max(0, 1 - p.timer / totalSec);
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

      const bob = Math.sin(p.phase + time * 2.2) * 5.5;
      const iy = p.y - 34 + bob;

      // Additive Volumetric Hologram Projector Beam & Fake Glow Halo
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const coneGrad = ctx.createLinearGradient(p.x, p.y - 84, p.x, p.y - 7);
      coneGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      coneGrad.addColorStop(1, hexToRgba(padColor, p.kind === 'invincible' || p.uniqueHyper ? 0.42 : 0.28));
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(p.x - 16, p.y - 7);
      ctx.lineTo(p.x + 16, p.y - 7);
      ctx.lineTo(p.x + 28, p.y - 80);
      ctx.lineTo(p.x - 28, p.y - 80);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawFakeGlow(ctx, p.x, iy, p.kind === 'invincible' || p.uniqueHyper ? 44 : 32, padColor, 0.48);

      ctx.strokeStyle = hexToRgba(padColor, 0.65);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(p.x, iy, 24, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(p.x, iy);
      if (p.kind === 'weapon') {
        const s = p.weaponId === HYPER_RELIC.WEAPON_ID ? 1.05 : 0.92;
        ctx.scale(s, s);
        drawDetailedWeapon(ctx, p.weaponId, padColor, 0, time, false);
      } else if (p.kind === 'invincible') {
        // 30-SECOND GOLDEN AEGIS INVINCIBLE CORE: Rotating Gold Hexagon + Cyan Orbit Ring + Shield Star!
        ctx.save();
        ctx.rotate(time * 2.4);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#241a05';
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = time * 1.4 + (s * Math.PI) / 3;
          const rx = Math.cos(a) * 16;
          const ry = Math.sin(a) * 16;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner Golden Aegis Crest
        ctx.fillStyle = '#ffd43b';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(9, -5);
        ctx.lineTo(7, 5);
        ctx.lineTo(0, 11);
        ctx.lineTo(-7, 5);
        ctx.lineTo(-9, -5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -1, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'health') {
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

      ctx.font = '700 10.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#060a12';
      ctx.fillText(p.label, p.x + 1, iy - 23);
      ctx.fillStyle = p.kind === 'invincible' ? '#ffd43b' : p.uniqueHyper ? '#ff85a2' : '#ffffff';
      ctx.fillText(p.label, p.x, iy - 24);

      ctx.restore();
    }
  }

  _drawDroppedWeapons(ctx, droppedWeapons, time) {
    if (!droppedWeapons || droppedWeapons.length === 0) return;

    for (let i = 0; i < droppedWeapons.length; i++) {
      const dw = droppedWeapons[i];
      const isHyper = dw.weaponId === HYPER_RELIC.WEAPON_ID;
      const mainColor = isHyper ? '#ff1e56' : '#00e5ff';
      const subColor = isHyper ? '#ff85a2' : '#80f5ff';
      const rgbStr = isHyper ? '255, 30, 86' : '0, 229, 255';

      const bob = dw.onGround ? Math.sin(dw.phase) * 6 : 0;
      const gx = dw.x;
      const gy = dw.y - 24 + bob;
      const pulse = 0.72 + 0.28 * Math.sin(time * 14);

      ctx.save();

      // 1. Tall Vertical Sky-Beacon Beam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamH = isHyper ? 185 : 240;
      const pillarGrad = ctx.createLinearGradient(gx, dw.y - beamH, gx, dw.y);
      pillarGrad.addColorStop(0, `rgba(${rgbStr}, 0)`);
      pillarGrad.addColorStop(0.65, `rgba(${rgbStr}, ${0.16 * pulse})`);
      pillarGrad.addColorStop(1, `rgba(${rgbStr}, ${0.42 * pulse})`);
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(gx - 22, dw.y - beamH, 44, beamH);
      ctx.restore();

      ctx.strokeStyle = `rgba(${rgbStr}, ${0.82 * pulse})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(gx, dw.y - 2, 28 + Math.sin(time * 12) * 5, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      drawFakeGlow(ctx, gx, gy, 48, mainColor, 0.78 * pulse);

      // 2. Crackling Jagged Plasma Ring around the Dropped Relic
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = subColor;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      const ringPts = 12;
      for (let k = 0; k <= ringPts; k++) {
        const a = (k / ringPts) * Math.PI * 2 + time * 4;
        const rad = 23 + Math.sin(time * 48 + k * 3.7) * 5;
        const px = gx + Math.cos(a) * rad;
        const py = gy + Math.sin(a) * rad * 0.72;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // 3. Detailed Weapon Sprite Rotating Gently
      ctx.save();
      ctx.translate(gx, gy);
      const tilt = dw.onGround ? Math.sin(time * 4) * 0.14 : dw.vy * 0.0008;
      ctx.rotate(tilt);
      ctx.scale(1.12, 1.12);
      drawDetailedWeapon(ctx, dw.weaponId, mainColor, 0, time, false);
      ctx.restore();

      // 4. Floating Contested Tag (Translucent so Arena Remains Visible)
      const badgeText = isHyper ? '☄️ HYPER DROPPED!' : '⚡ ARC DROPPED!';
      ctx.font = '700 11px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(badgeText).width + 12;
      ctx.fillStyle = 'rgba(5, 12, 24, 0.28)';
      ctx.strokeStyle = hexToRgba(mainColor, 0.58);
      ctx.lineWidth = 1.2;
      ctx.fillRect(gx - tw * 0.5, gy - 40, tw, 17);
      ctx.strokeRect(gx - tw * 0.5, gy - 40, tw, 17);
      ctx.fillStyle = 'rgba(3, 6, 14, 0.85)';
      ctx.fillText(badgeText, gx + 1, gy - 27);
      ctx.fillStyle = 'rgba(255, 212, 59, 0.9)';
      ctx.fillText(badgeText, gx, gy - 28);

      ctx.restore();
    }
  }

  _drawFallHazardIndicators(ctx, f, time) {
    const isSuperDrop = f.vy >= PHYSICS.LETHAL_FALL_SPEED;
    const dropColor = '#00e5ff';

    ctx.save();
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
    // Completely hide stealthed enemies from the viewer's screen!
    if (player && typeof f.isVisibleTo === 'function' && !f.isVisibleTo(player)) {
      return;
    }

    const wSpec = WEAPONS[f.weaponId];
    const isArcCarrier = typeof f.hasArc === 'function' && f.hasArc();
    const isHyperCarrier = typeof f.hasHyper === 'function' && f.hasHyper();
    const isInvincible = typeof f.isInvincible === 'function' && f.isInvincible();
    const isStealthed = typeof f.isStealthed === 'function' && f.isStealthed();
    const isRevealedInBush = Boolean(f.inStealthZone && f.stealthRevealTimer > 0);
    const isSearchingTarget = Boolean(!f.isPlayer && f.ai && f.ai.searchTimer > 0);
    const isTeamMode = Boolean(f.team);
    const isEnemyToPlayer = Boolean(isTeamMode && player && player.isEnemy(f));
    const isAllyToPlayer = Boolean(isTeamMode && !f.isPlayer && player && player.isTeammate(f));

    if (isLockedOn && player && player.alive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.24)';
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

    // Semi-transparent optical camouflage on own screen when stealthed + brief blink during 0.4s spike i-frames!
    if (isStealthed) {
      ctx.globalAlpha = 0.42;
    } else if (f.spikeInvulnTimer > 0 && Math.floor(time * 24) % 2 === 0) {
      ctx.globalAlpha = 0.65;
    }

    // 0a. HYPER-CANON Crimson Singularity Aura underfoot!
    if (isHyperCarrier) {
      this._drawHyperCarrierAura(ctx, time);
    } else if (isArcCarrier) {
      this._drawArcCarrierAura(ctx, time);
    }

    drawGladiatorCharacter(ctx, f, wSpec, time);

    // Optical Camouflage Hologram Outline when stealthed
    if (isStealthed) {
      ctx.save();
      ctx.strokeStyle = 'rgba(22, 244, 139, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(0, -2, 21, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 0b. 30-SECOND GOLDEN AEGIS INVINCIBLE SHIELD DOME around character!
    if (isInvincible) {
      this._drawInvincibleShieldAura(ctx, f, time);
    }

    if (isLockedOn) {
      this._drawLockOnReticle(ctx, time);
    }

    ctx.save();
    ctx.globalAlpha = isStealthed ? 0.82 : 1.0;
    ctx.translate(0, -46);

    // Overhead Bounty Crown for Unique Weapon Carriers
    if (isHyperCarrier) {
      this._drawHyperCarrierCrown(ctx, time);
    } else if (isArcCarrier) {
      this._drawArcCarrierCrown(ctx, time);
    }

    // Stealth / 1.5s Revealed / Bot Last-Known Search Status Pill above character!
    if (isStealthed || isRevealedInBush || isSearchingTarget) {
      const statusY = isHyperCarrier || isArcCarrier || isInvincible ? -54 : isEnemyToPlayer ? -48 : -28;
      ctx.font = '700 9.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      if (isStealthed) {
        ctx.fillStyle = '#050811';
        ctx.fillText('◈ STEALTH', 1, statusY + 1);
        ctx.fillStyle = '#16f48b';
        ctx.fillText('◈ STEALTH', 0, statusY);
      } else if (isRevealedInBush) {
        const revTxt = `! REVEALED ${f.stealthRevealTimer.toFixed(1)}s`;
        ctx.fillStyle = '#050811';
        ctx.fillText(revTxt, 1, statusY + 1);
        ctx.fillStyle = '#ff9d1c';
        ctx.fillText(revTxt, 0, statusY);
      } else if (isSearchingTarget) {
        ctx.fillStyle = '#050811';
        ctx.fillText('? SEARCHING', 1, statusY + 1);
        ctx.fillStyle = '#ffd43b';
        ctx.fillText('? SEARCHING', 0, statusY);
      }
    }

    // =========================================================================
    // OVERHEAD ENEMY TARGET MARKER (`◆ ENEMY` Red Tactical Diamond + Chevron)
    // Clearly floats above every RED Enemy Gladiator in Team Conquest Mode!
    // =========================================================================
    if (isEnemyToPlayer) {
      const bob = Math.sin(time * 7.5 + f.id * 1.3) * 2.8;
      const markerY = (isHyperCarrier || isArcCarrier ? -46 : isInvincible ? -44 : -27) + bob;

      drawFakeGlow(ctx, 0, markerY - 4, 24, '#ff2a54', 0.48);

      // Glowing Red Tactical Diamond + Downward Pointer Chevron
      ctx.fillStyle = '#ff2a54';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, markerY - 14);
      ctx.lineTo(8, markerY - 6);
      ctx.lineTo(0, markerY + 2);
      ctx.lineTo(-8, markerY - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner bright core dot
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, markerY - 6, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Compact `ENEMY` badge text right above the diamond
      ctx.font = '700 9.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#050811';
      ctx.fillText('ENEMY', 1, markerY - 17);
      ctx.fillStyle = '#ff6b8b';
      ctx.fillText('ENEMY', 0, markerY - 18);
    } else if (isAllyToPlayer && !isHyperCarrier && !isArcCarrier && !isInvincible && !isStealthed) {
      // Compact Cyan Squad Chevron above Friendly Allies (reminding player who is same team!)
      const markerY = -24;
      ctx.fillStyle = '#00e5ff';
      ctx.beginPath();
      ctx.moveTo(0, markerY);
      ctx.lineTo(5.5, markerY - 6);
      ctx.lineTo(-5.5, markerY - 6);
      ctx.closePath();
      ctx.fill();
    }

    // Overhead Remaining Invincibility Countdown Gauge Bar + Timer above Nameplate!
    if (isInvincible) {
      const ratio = Math.max(0, Math.min(1, f.invincibleTimer / (f.invincibleMax || 30)));
      const gw = 56;
      const gy = isHyperCarrier || isArcCarrier ? -46 : -28;
      ctx.fillStyle = 'rgba(15, 12, 4, 0.92)';
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 1.3;
      ctx.fillRect(-gw * 0.5, gy, gw, 6);
      ctx.strokeRect(-gw * 0.5, gy, gw, 6);

      ctx.fillStyle = f.invincibleTimer < 5 && Math.floor(time * 10) % 2 === 0 ? '#ff9d1c' : '#ffd43b';
      ctx.fillRect(-gw * 0.5 + 1, gy + 1, (gw - 2) * ratio, 4);

      ctx.font = '700 10px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#050811';
      ctx.fillText(`🛡️ INVINCIBLE ${f.invincibleTimer.toFixed(1)}s`, 1, gy - 3);
      ctx.fillStyle = '#ffd43b';
      ctx.fillText(`🛡️ INVINCIBLE ${f.invincibleTimer.toFixed(1)}s`, 0, gy - 4);
    }

    ctx.font = '700 10.5px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    const baseName = f.isPlayer ? 'YOU' : f.name;
    let labelText = f.isPlayer
      ? '★ YOU'
      : isEnemyToPlayer
      ? `◆ ${baseName}`
      : isAllyToPlayer
      ? `▲ ${baseName}`
      : f.name;
    if (isHyperCarrier) {
      labelText = f.isPlayer ? '☄️ YOU [HYPER]' : `☄️ ${baseName}`;
    } else if (isArcCarrier) {
      labelText = f.isPlayer ? '⚡ YOU [ARC]' : `⚡ ${baseName}`;
    }

    ctx.fillStyle = '#050811';
    ctx.fillText(labelText, 1, -10);
    ctx.fillStyle = isStealthed
      ? '#16f48b'
      : isInvincible
      ? '#ffd43b'
      : isHyperCarrier
      ? '#ff4d79'
      : isEnemyToPlayer
      ? '#ff5c7c'
      : isAllyToPlayer
      ? '#38bdf8'
      : isArcCarrier
      ? '#00e5ff'
      : f.isPlayer
      ? '#00e5ff'
      : isLockedOn
      ? '#ffd43b'
      : '#f1f5f9';
    ctx.fillText(labelText, 0, -11);

    const bw = 46;
    ctx.transform(1, 0, -0.25, 1, 0, 0);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.88)';
    ctx.strokeStyle = isStealthed
      ? '#16f48b'
      : isInvincible
      ? '#ffd43b'
      : isEnemyToPlayer
      ? 'rgba(255, 42, 84, 0.85)'
      : isAllyToPlayer
      ? 'rgba(0, 229, 255, 0.7)'
      : isHyperCarrier
      ? '#ff1e56'
      : isArcCarrier
      ? '#00e5ff'
      : isLockedOn
      ? 'rgba(255, 212, 59, 0.7)'
      : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = isInvincible || isHyperCarrier || isArcCarrier || isEnemyToPlayer ? 1.6 : 1;
    ctx.fillRect(-bw * 0.5, -7, bw, 8.5);
    ctx.strokeRect(-bw * 0.5, -7, bw, 8.5);

    const hpRatio = Math.max(0, Math.min(1, f.hp / COMBAT.MAX_HP));
    const armorRatio = Math.max(0, Math.min(1, f.armor / COMBAT.MAX_ARMOR));

    ctx.fillStyle = isInvincible
      ? '#ffd43b'
      : isEnemyToPlayer
      ? '#ff2a54'
      : isAllyToPlayer
      ? '#22d3ee'
      : hpRatio > 0.35
      ? '#16f48b'
      : '#ff2a54';
    ctx.fillRect(-bw * 0.5 + 1, -6, (bw - 2) * hpRatio, 3.8);

    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-bw * 0.5 + 1, -1.8, (bw - 2) * armorRatio, 2.4);

    ctx.restore();
    ctx.restore();
  }

  // Radiant 30-Second Golden Aegis Barrier Dome surrounding Invincible Fighter!
  _drawInvincibleShieldAura(ctx, f, time) {
    const lowBlink = f.invincibleTimer < 4.0 ? 0.55 + 0.45 * Math.sin(time * 24) : 1.0;
    const pulse = (0.78 + 0.22 * Math.sin(time * 10)) * lowBlink;

    drawFakeGlow(ctx, 0, -2, 52, '#ffd43b', 0.46 * pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer Golden Elliptical Force-Field Bubble
    ctx.strokeStyle = `rgba(255, 212, 59, ${0.88 * pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -2, 30, 38, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Fill Shimmer
    const domeGrad = ctx.createRadialGradient(0, -6, 6, 0, -2, 38);
    domeGrad.addColorStop(0, 'rgba(255, 212, 59, 0.03)');
    domeGrad.addColorStop(0.7, `rgba(255, 212, 59, ${0.14 * pulse})`);
    domeGrad.addColorStop(1, `rgba(0, 229, 255, ${0.22 * pulse})`);
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2, 30, 38, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating Hexagonal Aegis Lattice Segments
    ctx.save();
    ctx.rotate(time * 1.8);
    ctx.strokeStyle = `rgba(0, 229, 255, ${0.55 * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI) / 3;
      const rx = Math.cos(a) * 26;
      const ry = Math.sin(a) * 26;
      if (s === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Orbiting Golden Shield Stars
    for (let k = 0; k < 3; k++) {
      const ang = time * 4.2 + (k * Math.PI * 2) / 3;
      const ox = Math.cos(ang) * 32;
      const oy = Math.sin(ang) * 12 + 12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawHyperCarrierAura(ctx, time) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 18);
    drawFakeGlow(ctx, 0, 2, 50, '#ff1e56', 0.48 * pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 30, 86, ${0.9 * pulse})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 26, 28 + Math.sin(time * 20) * 3.5, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 26, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ff85a2';
    ctx.lineWidth = 1.8;
    for (let b = 0; b < 2; b++) {
      const side = b === 0 ? -1 : 1;
      const basePhase = time * 30 + b * 3.1;
      ctx.beginPath();
      ctx.moveTo(side * 19, 22);
      ctx.lineTo(side * (25 + Math.sin(basePhase) * 5), 5);
      ctx.lineTo(side * (16 + Math.cos(basePhase * 1.3) * 6), -11);
      ctx.lineTo(side * (22 + Math.sin(basePhase * 1.7) * 4), -25);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawHyperCarrierCrown(ctx, time) {
    const bob = Math.sin(time * 11) * 2.5;
    const cy = -29 + bob;
    drawFakeGlow(ctx, 0, cy, 20, '#ff1e56', 0.75);

    ctx.save();
    ctx.translate(0, cy);
    ctx.fillStyle = '#ff1e56';
    ctx.strokeStyle = '#050811';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-5, -1);
    ctx.lineTo(0, -10);
    ctx.lineTo(5, -1);
    ctx.lineTo(14, -6);
    ctx.lineTo(12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(0, 0.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawArcCarrierAura(ctx, time) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 16);
    drawFakeGlow(ctx, 0, 2, 46, '#00e5ff', 0.42 * pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    ctx.strokeStyle = `rgba(0, 229, 255, ${0.85 * pulse})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 26, 26 + Math.sin(time * 18) * 3, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 212, 59, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 26, 17, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#9ef8ff';
    ctx.lineWidth = 1.7;
    for (let b = 0; b < 2; b++) {
      const side = b === 0 ? -1 : 1;
      const basePhase = time * 28 + b * 3.1;
      ctx.beginPath();
      ctx.moveTo(side * 18, 22);
      ctx.lineTo(side * (23 + Math.sin(basePhase) * 5), 6);
      ctx.lineTo(side * (16 + Math.cos(basePhase * 1.3) * 6), -10);
      ctx.lineTo(side * (21 + Math.sin(basePhase * 1.7) * 4), -24);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawArcCarrierCrown(ctx, time) {
    const bob = Math.sin(time * 10) * 2.5;
    const cy = -29 + bob;

    drawFakeGlow(ctx, 0, cy, 18, '#ffd43b', 0.65);

    ctx.save();
    ctx.translate(0, cy);

    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#050811';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.lineTo(-13, -5);
    ctx.lineTo(-5, 0);
    ctx.lineTo(0, -9);
    ctx.lineTo(5, 0);
    ctx.lineTo(13, -5);
    ctx.lineTo(11, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(0, 0.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawLockOnReticle(ctx, time) {
    const breathe = Math.sin(time * 12) * 2.2;
    const halfW = 24 + breathe;
    const halfH = 31 + breathe;
    const corner = 7;

    ctx.save();
    ctx.translate(0, -3);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-halfW, -halfH + corner);
    ctx.lineTo(-halfW, -halfH);
    ctx.lineTo(-halfW + corner, -halfH);
    ctx.moveTo(halfW - corner, -halfH);
    ctx.lineTo(halfW, -halfH);
    ctx.lineTo(halfW, -halfH + corner);
    ctx.moveTo(halfW, halfH - corner);
    ctx.lineTo(halfW, halfH);
    ctx.lineTo(halfW - corner, halfH);
    ctx.moveTo(-halfW + corner, halfH);
    ctx.lineTo(-halfW, halfH);
    ctx.lineTo(-halfW, halfH - corner);
    ctx.stroke();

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

      if (p.type === 'hyper') {
        // HYPER-CANON (BFG-9000 SHIELD-BREAKER ORB): Massive Crimson-White Singularity + Counter-Rotating Plasma Rings!
        const pulse = 1 + 0.2 * Math.sin(time * 32);
        drawFakeGlow(ctx, 0, 0, 52 * pulse, '#ff1e56', 0.95);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(time * 14);
        ctx.strokeStyle = '#ff1e56';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 9, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-time * 26);
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#ff1e56';
        ctx.beginPath();
        ctx.arc(0, 0, 13 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'nova') {
        const pulse = 1 + 0.16 * Math.sin(time * 26);
        drawFakeGlow(ctx, 0, 0, 34 * pulse, '#ffd43b', 0.85);

        ctx.save();
        ctx.rotate(time * 12);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'rocket') {
        drawFakeGlow(ctx, -12, 0, 18, '#ff9d1c', 0.65);

        const jetLen = 15 + Math.random() * 10;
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

        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-11, -3);
        ctx.lineTo(-15, -8);
        ctx.lineTo(-6, -3);
        ctx.moveTo(-11, 3);
        ctx.lineTo(-15, 8);
        ctx.lineTo(-6, 3);
        ctx.fill();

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

        ctx.fillStyle = '#ff2a54';
        ctx.beginPath();
        ctx.moveTo(4, -4);
        ctx.lineTo(15, 0);
        ctx.lineTo(4, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        drawFakeGlow(ctx, 2, 0, p.type === 'shotgun' ? 14 : 17, p.color, 0.58);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tailLen = p.type === 'shotgun' ? 26 : 36;
        const boltGrad = ctx.createLinearGradient(-tailLen, 0, 10, 0);
        boltGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        boltGrad.addColorStop(0.62, p.color);
        boltGrad.addColorStop(1, '#ffffff');

        ctx.fillStyle = boltGrad;
        ctx.beginPath();
        ctx.moveTo(-tailLen, 0);
        ctx.lineTo(5, -3.4);
        ctx.arc(6, 0, 3.4, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(4, 0, 6.5, 1.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  _drawPostAtmosphere(ctx, w, h, player, time) {
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.34,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.76
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.68, 'rgba(4, 8, 18, 0.16)');
    vig.addColorStop(1, 'rgba(2, 5, 12, 0.54)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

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

  _drawOffscreenArcTracker(
    ctx,
    camera,
    w,
    h,
    fighters,
    droppedWeapons,
    pickups,
    sectors,
    player,
    time
  ) {
    if (!player) return;

    let targetX = null;
    let targetY = null;
    let tag = '⚡ ARC';
    let badgeColor = '#00e5ff';

    const enemyInvincible = fighters.find(
      (f) => player.isEnemy(f) && typeof f.isInvincible === 'function' && f.isInvincible()
    );
    const playerHasHyper = typeof player.hasHyper === 'function' && player.hasHyper();

    // Priority 0 (Conquest Mode): Alert if an allied sector is under enemy capture!
    if (sectors && sectors.length > 0 && player.team) {
      const threatened = sectors.find(
        (s) =>
          s.owner === player.team &&
          (s.contested || (s.capturingTeam && s.capturingTeam !== player.team && s.progress > 0.5))
      );
      if (threatened) {
        targetX = threatened.x;
        targetY = threatened.y - 60;
        tag = `⚠️ DEF [${threatened.id}]`;
        badgeColor = '#ff2a54';
      }
    }

    // Priority 1: If an enemy is Invincible and player doesn't have HYPER-CANON, guide player to HYPER-CANON counter!
    if (targetX === null && enemyInvincible && !playerHasHyper) {
      const droppedHyper = (droppedWeapons || []).find((d) => d.weaponId === HYPER_RELIC.WEAPON_ID);
      const hyperPad = (pickups || []).find((p) => p.kind === 'weapon' && p.weaponId === HYPER_RELIC.WEAPON_ID && p.active);
      if (droppedHyper) {
        targetX = droppedHyper.x;
        targetY = droppedHyper.y - 20;
        tag = '☄️ HYPER';
        badgeColor = '#ff1e56';
      } else if (hyperPad) {
        targetX = hyperPad.x;
        targetY = hyperPad.y - 24;
        tag = '☄️ COUNTER';
        badgeColor = '#ff1e56';
      }
    }

    // Priority 2: Dropped HYPER-CANON or Dropped ARC on the floor
    if (targetX === null && droppedWeapons && droppedWeapons.length > 0) {
      const dw =
        droppedWeapons.find((d) => d.weaponId === HYPER_RELIC.WEAPON_ID) || droppedWeapons[0];
      const isHyper = dw.weaponId === HYPER_RELIC.WEAPON_ID;
      if (!(isHyper && playerHasHyper) && !(!isHyper && player.hasArc && player.hasArc())) {
        targetX = dw.x;
        targetY = dw.y - 20;
        tag = isHyper ? '☄️ HYPER' : '⚡ ARC DROP';
        badgeColor = isHyper ? '#ff1e56' : '#00e5ff';
      }
    }

    // Priority 3 (Conquest Mode): Nearest unowned territory to capture!
    if (targetX === null && sectors && sectors.length > 0 && player.team) {
      let bestSec = null;
      let bestDist = Infinity;
      for (let i = 0; i < sectors.length; i++) {
        const s = sectors[i];
        if (s.owner === player.team) continue;
        const d = Math.hypot(s.x - player.x, s.y - player.y);
        if (d < bestDist) {
          bestDist = d;
          bestSec = s;
        }
      }
      if (bestSec) {
        targetX = bestSec.x;
        targetY = bestSec.y - 60;
        tag = `🚩 SEC [${bestSec.id}]`;
        badgeColor = bestSec.owner === 'red' ? '#ff9d1c' : '#00e5ff';
      }
    }

    // Priority 4: Visible Enemy Carrier of HYPER-CANON, Invincibility, or ARC
    if (targetX === null) {
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        if (!player.isEnemy(f) || !f.alive || (typeof f.isVisibleTo === 'function' && !f.isVisibleTo(player))) {
          continue;
        }
        if (typeof f.hasHyper === 'function' && f.hasHyper()) {
          targetX = f.x;
          targetY = f.y;
          tag = `☄️ ${f.name}`;
          badgeColor = '#ff1e56';
          break;
        }
        if (typeof f.isInvincible === 'function' && f.isInvincible()) {
          targetX = f.x;
          targetY = f.y;
          tag = `🛡️ ${f.name}`;
          badgeColor = '#ffd43b';
          break;
        }
        if (typeof f.hasArc === 'function' && f.hasArc() && !(player.hasArc && player.hasArc())) {
          targetX = f.x;
          targetY = f.y;
          tag = `👑 ${f.name}`;
          badgeColor = '#ffd43b';
          break;
        }
      }
    }

    if (targetX === null || targetY === null) return;

    const sx = (targetX - camera.x) * camera.zoom + w * 0.5;
    const sy = (targetY - camera.y) * camera.zoom + h * 0.5;
    const padX = 56;
    const padTop = 94;
    const padBot = 64;

    if (sx >= padX && sx <= w - padX && sy >= padTop && sy <= h - padBot) {
      return;
    }

    const cx = w * 0.5;
    const cy = h * 0.5;
    const ang = Math.atan2(sy - cy, sx - cx);
    const clampedX = Math.max(padX, Math.min(w - padX, sx));
    const clampedY = Math.max(padTop, Math.min(h - padBot, sy));

    ctx.save();
    ctx.translate(clampedX, clampedY);

    const pulse = 0.72 + 0.28 * Math.sin(time * 12);
    ctx.fillStyle = 'rgba(6, 12, 24, 0.34)';
    ctx.strokeStyle = hexToRgba(badgeColor, 0.68);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = hexToRgba(badgeColor, 0.8);
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(15, -6);
    ctx.lineTo(15, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = '700 8px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillText(tag, 0, 3);
    ctx.restore();
  }
}
