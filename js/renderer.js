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

import { ARENA, PHYSICS, COMBAT, WEAPONS, PLATFORMS } from './config.js';
import { drawGladiatorCharacter, drawDetailedWeapon, drawFakeGlow, hexToRgba } from './sprites.js';

export class ArenaRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.energyMotes = this._generateEnergyMotes();
    this.holoBillboards = this._defineHoloBillboards();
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
      { x: 520, y: 1840, w: 230, h: 92, color: '#00e5ff', title: 'HYPER//DROP', sub: 'VR LEAGUE S-09' },
      { x: 2120, y: 1820, w: 240, h: 94, color: '#ff9d1c', title: 'AEGIS CORP', sub: 'COMBAT EXO-RIGS' },
      { x: 1360, y: 1220, w: 280, h: 104, color: '#ff2a54', title: 'NOVA CROWN', sub: 'LIVE BROADCAST // FFA' },
      { x: 640, y: 840, w: 210, h: 84, color: '#00e5ff', title: 'PULSE ARMS', sub: 'ZERO FALL PROTOCOL' },
      { x: 2040, y: 860, w: 220, h: 86, color: '#ffd43b', title: 'APEX TIER 05', sub: 'CHAMPIONSHIP SECTOR' },
    ];
  }

  // Pre-bake every platform's metallic seams, rivets, hazard stripes, lower steel trusses, and neon top rim-light
  // onto an offscreen canvas once at startup -> commercial pixel/vector detail at 0ms runtime cost!
  _bakeAllPlatforms() {
    const tierColors = ['#38bdf8', '#00e5ff', '#00e5ff', '#ff9d1c', '#ffd43b', '#ff2a54'];
    const sprites = new Map();

    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const accent = tierColors[pl.tier] || '#00e5ff';
      const trussH = pl.solid ? 20 : 24; // Exposed steel under-truss framework depth
      const padGlow = 10;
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

      // Zig-zag Warren Truss diagonal steel struts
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

      // Subtle cyan LED conduit running inside the truss belly
      c.strokeStyle = hexToRgba(accent, 0.25);
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(ox + 28, trussBot - 3);
      c.lineTo(ox + pl.w - 28, trussBot - 3);
      c.stroke();

      // 2. Beveled Heavy Armored Steel Deck Chassis
      const bevel = pl.solid ? 12 : 8;
      const bodyGrad = c.createLinearGradient(ox, oy, ox, oy + pl.h);
      bodyGrad.addColorStop(0, '#30435f');
      bodyGrad.addColorStop(0.28, '#1e2c44');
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

      // 3. Diagonal Hazard Stripes Band (Yellow/Black on solid & bridges, Cyan/Dark on upper tiers)
      const useAmberHazard = pl.solid || pl.label.includes('BRIDGE') || pl.tier >= 4;
      const stripeH = Math.min(11, pl.h * 0.36);
      const stripeY = oy + pl.h - stripeH - 2;
      c.fillStyle = '#080d17';
      c.fillRect(ox, stripeY, pl.w, stripeH);

      c.fillStyle = useAmberHazard ? 'rgba(255, 180, 28, 0.42)' : 'rgba(0, 229, 255, 0.26)';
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
        // Dark recessed seam + 1px light edge bevel
        c.fillStyle = 'rgba(4, 7, 14, 0.78)';
        c.fillRect(px, oy + 5, 2, pl.h - stripeH - 7);
        c.fillStyle = 'rgba(186, 214, 247, 0.16)';
        c.fillRect(px + 2, oy + 5, 1, pl.h - stripeH - 7);

        // Twin bolts/rivets flanking each panel seam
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

      c.restore(); // release clip

      // Crisp dark metallic outline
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

      // 6. HIGH-CONTRAST WALKABLE TOP SURFACE NEON CYAN / WHITE RIM LIGHT (Edge Highlight!)
      // Soft upward neon bloom along walkable surface
      const rimGlow = c.createLinearGradient(ox, oy - 8, ox, oy + 6);
      rimGlow.addColorStop(0, 'rgba(0, 229, 255, 0)');
      rimGlow.addColorStop(0.58, hexToRgba('#00e5ff', 0.34));
      rimGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
      c.fillStyle = rimGlow;
      c.fillRect(ox + 2, oy - 8, pl.w - 4, 14);

      // Sub-rim Neon Cyan Strip (3px) + Razor-Sharp White Specular Top Edge (1.8px)
      c.fillStyle = '#00e5ff';
      c.fillRect(ox + 3, oy + 1.5, pl.w - 6, 2.8);
      c.fillStyle = '#ffffff';
      c.fillRect(ox + 2, oy, pl.w - 4, 1.8);

      // Industrial Stencil Callsign
      c.font = '700 9.5px "Chakra Petch", sans-serif';
      c.fillStyle = 'rgba(226, 238, 255, 0.55)';
      c.textAlign = 'left';
      c.fillText(pl.label, ox + 18, oy + pl.h - 4);

      sprites.set(i, { canvas: off, padGlow, accent, trussH });
    }

    return sprites;
  }

  render(state, viewportW, viewportH) {
    const ctx = this.ctx;
    const { camera, fighters, pickups, droppedWeapons = [], projectiles, vfx, player, time } = state;

    // 1. 4-Layer Deep Cyberpunk / VR Dome Parallax Background (Screen + Parallax Space)
    this._drawMultiLayerParallax(ctx, camera, viewportW, viewportH, time);

    ctx.save();
    camera.applyTransform(ctx, viewportW, viewportH);

    // 2. World-Space Arena Pillars, Volumetric Spotlights, Containment Walls & Ring-Out Plasma Abyss
    this._drawArenaWorldProps(ctx, time);

    // 3. Pre-Baked Riveted Steel & Truss Platforms + Animated Hover-Thruster Plumes
    this._drawPlatforms(ctx, time);

    // 4. Fake-Glow Holographic Pedestal Pickups (15s radial respawn + 1-of-1 Unique ARC lock badge)
    this._drawPickups(ctx, pickups, time);

    // 4b. Contested Dropped ARC Weapon on Arena Floor (Sky Beacon + Bouncing Neon Gun + Lightning Sparks!)
    this._drawDroppedWeapons(ctx, droppedWeapons, time);

    // 5. Fast-Drop Aerodynamic Airflow Streaks & Landing Spot Ring
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive && f.fallWarningActive) {
        this._drawFallHazardIndicators(ctx, f, time);
      }
    }

    // 6. Futuristic Gladiator Exo-Suits + ARC Carrier Electric Bounty Aura/Crown + Auto-Aim Lock-On Reticle
    const lockedEnemyId = player && player.alive ? player.lockOnTargetId : null;
    for (let i = 0; i < fighters.length; i++) {
      const f = fighters[i];
      if (f.alive) {
        this._drawFighterWithPlate(ctx, f, time, f.id === lockedEnemyId, player);
      }
    }

    // 7. Neon Fake-Glow Projectiles (Plasma Bolts, Finned Missiles, Homing Nova Sun)
    this._drawProjectiles(ctx, projectiles, time);

    // 8. Layered Combat VFX (Casings, Shattered Armor Shards, Booster Smoke/Flames, Explosions)
    vfx.render(ctx);

    ctx.restore();

    // 9. Cinematic Vignette, High-Speed Edge Wind Streaks & Off-Screen ARC Contested Radar Pointer
    this._drawPostAtmosphere(ctx, viewportW, viewportH, player, time);
    this._drawOffscreenArcTracker(ctx, camera, viewportW, viewportH, fighters, droppedWeapons, player, time);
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
    ctx.translate(l2X - ARENA.WIDTH * 0.5, l2Y - ARENA.HEIGHT * 0.5);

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
    // 1. Vertical Industrial Columns with Cross-Bracing Girders
    const pillarXs = [360, 1050, 1750, 2440];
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
    const beams = [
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
        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(wallX - 3, ny - 8, 6, 16);
      }
    }

    // 4. Holographic Elevation Sector Signboards (1F ~ 5F)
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
    ctx.fillText('▼ RING-OUT ABYSS ▼', 140, ARENA.FLOOR_Y + 18);
    ctx.fillText('▼ RING-OUT ABYSS ▼', ARENA.WIDTH - 140, ARENA.FLOOR_Y + 18);
    ctx.restore();
  }

  _drawPlatforms(ctx, time) {
    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      const baked = this.platformSprites.get(i);

      if (baked) {
        // Blit pre-baked riveted metal panel + hazard stripe + under-truss + neon cyan/white rim-light sprite!
        ctx.drawImage(baked.canvas, pl.x - baked.padGlow, pl.y - baked.padGlow);
      }

      // Live Animated Hover-Thruster Plasma Cones underneath aerial platforms
      if (pl.tier >= 2 || !pl.solid) {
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
      if (p.kind === 'weapon') padColor = WEAPONS[p.weaponId].color;

      ctx.save();

      // Emitter Pedestal Base + Fake Glow Pad Bloom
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

      ctx.fillStyle = p.active ? padColor : 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(p.x - 16, p.y - 6, 32, 3.5);

      if (p.active) {
        drawFakeGlow(ctx, p.x, p.y - 6, 28, padColor, 0.42);
      }

      if (!p.active) {
        if (p.lockedByUnique) {
          // 1-of-1 Unique ARC is currently held by a fighter or dropped on the map!
          ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 30, 18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = '700 9.5px "Chakra Petch", sans-serif';
          ctx.fillStyle = '#00e5ff';
          ctx.textAlign = 'center';
          ctx.fillText('IN PLAY', p.x, p.y - 27);
          ctx.restore();
          continue;
        }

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

      const bob = Math.sin(p.phase + time * 2.2) * 5.5;
      const iy = p.y - 34 + bob;

      // Additive Volumetric Hologram Projector Beam & Fake Glow Halo
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const coneGrad = ctx.createLinearGradient(p.x, p.y - 74, p.x, p.y - 7);
      coneGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      coneGrad.addColorStop(1, hexToRgba(padColor, 0.28));
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(p.x - 15, p.y - 7);
      ctx.lineTo(p.x + 15, p.y - 7);
      ctx.lineTo(p.x + 26, p.y - 72);
      ctx.lineTo(p.x - 26, p.y - 72);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawFakeGlow(ctx, p.x, iy, 32, padColor, 0.36);

      ctx.strokeStyle = hexToRgba(padColor, 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, iy, 24, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(p.x, iy);
      if (p.kind === 'weapon') {
        ctx.scale(0.92, 0.92);
        drawDetailedWeapon(ctx, p.weaponId, padColor, 0, time, false);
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
      ctx.fillText(p.label, p.x + 1, iy - 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.label, p.x, iy - 23);

      ctx.restore();
    }
  }

  _drawDroppedWeapons(ctx, droppedWeapons, time) {
    if (!droppedWeapons || droppedWeapons.length === 0) return;

    for (let i = 0; i < droppedWeapons.length; i++) {
      const dw = droppedWeapons[i];
      const bob = dw.onGround ? Math.sin(dw.phase) * 6 : 0;
      const gx = dw.x;
      const gy = dw.y - 24 + bob;
      const pulse = 0.72 + 0.28 * Math.sin(time * 14);

      ctx.save();

      // 1. Tall Vertical Sky-Beacon Beam so everyone sees where the Unique ARC fell!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pillarGrad = ctx.createLinearGradient(gx, dw.y - 240, gx, dw.y);
      pillarGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      pillarGrad.addColorStop(0.65, `rgba(0, 229, 255, ${0.14 * pulse})`);
      pillarGrad.addColorStop(1, `rgba(0, 229, 255, ${0.38 * pulse})`);
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(gx - 20, dw.y - 240, 40, 240);
      ctx.restore();

      // Ground Electric Pulse Ellipse
      ctx.strokeStyle = `rgba(0, 229, 255, ${0.8 * pulse})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(gx, dw.y - 2, 28 + Math.sin(time * 12) * 5, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Intense Neon Fake Glow Halo around Dropped ARC
      drawFakeGlow(ctx, gx, gy, 44, '#00e5ff', 0.75 * pulse);

      // 2. Crackling Mini Jagged Lightning Ring around the Weapon
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#80f5ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      const ringPts = 12;
      for (let k = 0; k <= ringPts; k++) {
        const a = (k / ringPts) * Math.PI * 2 + time * 4;
        const rad = 22 + Math.sin(time * 48 + k * 3.7) * 5;
        const px = gx + Math.cos(a) * rad;
        const py = gy + Math.sin(a) * rad * 0.72;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // 3. Detailed ARC Cannon Sprite Rotating Gently
      ctx.save();
      ctx.translate(gx, gy);
      const tilt = dw.onGround ? Math.sin(time * 4) * 0.14 : dw.vy * 0.0008;
      ctx.rotate(tilt);
      ctx.scale(1.12, 1.12);
      drawDetailedWeapon(ctx, dw.weaponId, '#00e5ff', 0, time, false);
      ctx.restore();

      // 4. Floating High-Visibility Contested Tag
      const badgeText = '⚡ ARC DROPPED!';
      ctx.font = '700 11.5px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(badgeText).width + 14;
      ctx.fillStyle = 'rgba(5, 12, 24, 0.9)';
      ctx.strokeStyle = '#00e5ff';
      ctx.lineWidth = 1.5;
      ctx.fillRect(gx - tw * 0.5, gy - 39, tw, 18);
      ctx.strokeRect(gx - tw * 0.5, gy - 39, tw, 18);
      ctx.fillStyle = '#ffd43b';
      ctx.fillText(badgeText, gx, gy - 26);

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
    const wSpec = WEAPONS[f.weaponId];
    const isArcCarrier = typeof f.hasArc === 'function' && f.hasArc();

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

    // 0. BOUNTY / AGGRO ELECTRIC AURA under & around whoever holds the 1-of-1 ARC Lightning!
    if (isArcCarrier) {
      this._drawArcCarrierAura(ctx, time);
    }

    drawGladiatorCharacter(ctx, f, wSpec, time);

    if (isLockedOn) {
      this._drawLockOnReticle(ctx, time);
    }

    ctx.save();
    ctx.translate(0, -46);

    // Overhead Lightning Crown / Bounty Icon above Nameplate when carrying ARC!
    if (isArcCarrier) {
      this._drawArcCarrierCrown(ctx, time);
    }

    ctx.font = '700 10.5px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    const labelText = f.isPlayer
      ? isArcCarrier
        ? '⚡ YOU [ARC]'
        : '★ YOU'
      : isArcCarrier
      ? `⚡ ${f.name}`
      : f.name;
    ctx.fillStyle = '#050811';
    ctx.fillText(labelText, 1, -10);
    ctx.fillStyle = isArcCarrier ? '#00e5ff' : f.isPlayer ? '#00e5ff' : isLockedOn ? '#ffd43b' : '#f1f5f9';
    ctx.fillText(labelText, 0, -11);

    const bw = 46;
    ctx.transform(1, 0, -0.25, 1, 0, 0);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.88)';
    ctx.strokeStyle = isArcCarrier
      ? '#00e5ff'
      : isLockedOn
      ? 'rgba(255, 212, 59, 0.7)'
      : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = isArcCarrier ? 1.5 : 1;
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

  _drawArcCarrierAura(ctx, time) {
    const pulse = 0.75 + 0.25 * Math.sin(time * 16);
    drawFakeGlow(ctx, 0, 2, 46, '#00e5ff', 0.42 * pulse);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Underfoot Dual Electric Vortex Rings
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

    // Crackling Electric Arcs climbing around the Carrier's body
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

    // Golden-Cyan Bounty Crown + Central Lightning Bolt Crest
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

    // Neon Cyan Gem inside Crown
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

      if (p.type === 'nova') {
        // HOMING NOVA: High-Bloom Additive Singularity Sun + Orbiting Rings!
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
        // MULTI-ROCKET: Fin-stabilized Missile + Additive Afterburner Glow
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
        // PULSE / SCATTER: Additive Neon Bloom Plasma Bolt (Fake-Glow Halo + White-Hot Core)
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
    // Subtle Commercial Cinema Vignette focusing player gaze onto the center combat arena!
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

  _drawOffscreenArcTracker(ctx, camera, w, h, fighters, droppedWeapons, player, time) {
    if (!player || (typeof player.hasArc === 'function' && player.hasArc())) return;

    let targetX = null;
    let targetY = null;
    let tag = '⚡ ARC';
    let badgeColor = '#00e5ff';

    if (droppedWeapons && droppedWeapons.length > 0) {
      targetX = droppedWeapons[0].x;
      targetY = droppedWeapons[0].y - 20;
      tag = '⚡ ARC DROP';
      badgeColor = '#00e5ff';
    } else {
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        if (!f.isPlayer && typeof f.hasArc === 'function' && f.hasArc()) {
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

    // Only draw edge radar pointer when the ARC drop or carrier is outside the current viewport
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
    ctx.fillStyle = 'rgba(6, 12, 24, 0.88)';
    ctx.strokeStyle = badgeColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Directional chevron arrow pointing toward offscreen ARC
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = badgeColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(14, -6);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = '700 8.5px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(tag, 0, 3);
    ctx.restore();
  }
}
