// Commercial Cyberpunk / Sci-Fi Indie Action Sprite & Glow Art Engine
// Pure Canvas 2D procedural vector rigs + mobile-safe Fake Glow (layered radial gradients + 'lighter' additive pass)
// Zero heavy per-frame mobile shadowBlur drops — maintains locked 60fps!

export function hexToRgba(hex, alpha = 1) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function shadeColor(hex, percent) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// Fast 60fps Mobile-Friendly "Fake Glow" using layered radial gradient + 'lighter' blend
export function drawFakeGlow(ctx, x, y, radius, colorHex, intensity = 0.55) {
  if (radius <= 0.5 || intensity <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(x, y, radius * 0.06, x, y, radius);
  grad.addColorStop(0, hexToRgba('#ffffff', Math.min(1, intensity * 0.85)));
  grad.addColorStop(0.32, hexToRgba(colorHex, Math.min(1, intensity * 0.65)));
  grad.addColorStop(0.68, hexToRgba(colorHex, Math.min(1, intensity * 0.2)));
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Inline SVG Weapon Silhouettes for the Commercial HUD Loadout Rack
export const WEAPON_HUD_SVGS = [
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 8h10l3-4h18l3 3h12v4H38l-2 3h-7l-2 4h-5l1-4H14l-4 4H4z" fill="currentColor"/></svg>`,
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M3 10l8-4h34v4H33l-2 3H16l-5 4H3zm18-6h26v3H21z" fill="currentColor"/></svg>`,
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 5h38l7 2v6l-7 2H26l-3 4h-6l1-4H4zm6-3h24v2H10z" fill="currentColor"/></svg>`,
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M5 8h14l3-4h15v3h12l-3 3 3 3H37v3H22l-3-4H5z" fill="currentColor"/><circle cx="31" cy="10" r="3" fill="#fff"/></svg>`,
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 6h16l5-4h17l8 8-8 8H25l-5-4H4z" fill="currentColor"/><circle cx="34" cy="10" r="4.2" fill="#070b14"/><circle cx="34" cy="10" r="2.2" fill="#fff"/></svg>`,
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M2 5h14l4-3h22l10 5v6l-10 5H20l-4-3H2z" fill="currentColor"/><circle cx="33" cy="10" r="5" fill="#fff"/><circle cx="33" cy="10" r="2.4" fill="#ff1e56"/></svg>`,
];

// Articulated Cyberpunk Exo-Suit Leg with Hydraulic Strut, Knee LED & Armored Sabaton
function drawExoSuitLeg(ctx, hipX, hipY, thighAngle, kneeAngle, armorLight, armorDark, neonTrim, isFlashing) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(thighAngle);

  // Sculpted Thigh Exo-Plate
  ctx.fillStyle = isFlashing ? '#ffffff' : armorDark;
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-5.2, -2);
  ctx.lineTo(5.2, -2);
  ctx.lineTo(4.2, 11);
  ctx.lineTo(-4.2, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thigh panel seam highlight
  if (!isFlashing) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(-1.5, 0, 2, 9);
  }

  // Glowing Knee Servo Joint
  ctx.translate(0, 10.2);
  ctx.fillStyle = isFlashing ? '#ffffff' : '#0f172a';
  ctx.beginPath();
  ctx.arc(1, 0, 4.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isFlashing ? '#ffffff' : neonTrim;
  ctx.beginPath();
  ctx.arc(1, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Lower Shin Greave & Mag-Grip Combat Boot
  ctx.rotate(kneeAngle);
  const shinGrad = ctx.createLinearGradient(-5, 0, 6, 11);
  shinGrad.addColorStop(0, armorLight);
  shinGrad.addColorStop(1, armorDark);
  ctx.fillStyle = isFlashing ? '#ffffff' : shinGrad;
  ctx.beginPath();
  ctx.moveTo(-4.6, 0);
  ctx.lineTo(5.0, 0);
  ctx.lineTo(6.2, 11.2);
  ctx.lineTo(-5.2, 11.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armored Boot Sabaton
  ctx.fillStyle = isFlashing ? '#ffffff' : '#162033';
  ctx.beginPath();
  ctx.moveTo(-6.2, 10.2);
  ctx.lineTo(9.0, 10.2);
  ctx.lineTo(10.2, 14.8);
  ctx.lineTo(-6.6, 14.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Neon boot rim strip
  ctx.fillStyle = isFlashing ? '#ffffff' : neonTrim;
  ctx.fillRect(-5.2, 13.1, 13.8, 1.6);

  ctx.restore();
}

// 5 Commercial Sci-Fi / Cyberpunk Weapons with Glowing Energy Cores & Recoil Mechanics
export function drawDetailedWeapon(ctx, weaponId, weaponColor, recoilOffset, time, isFlashing) {
  ctx.save();
  ctx.translate(-recoilOffset, 0);
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.5;

  if (isFlashing) {
    ctx.fillStyle = '#ffffff';
    roundPath(ctx, -9, -6.5, 40, 13, 3);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (weaponId === 0) {
    // 1. PULSE ASSAULT RIFLE: Cyberpunk bullpup with glowing heat-sink vents & holo-sight
    const bodyGrad = ctx.createLinearGradient(0, -7, 0, 7);
    bodyGrad.addColorStop(0, '#334155');
    bodyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(19, -6.2);
    ctx.lineTo(23, -3.2);
    ctx.lineTo(23, 4.2);
    ctx.lineTo(8, 6.2);
    ctx.lineTo(-11, 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rifled Heavy Barrel + Slotted Muzzle Compensator
    ctx.fillStyle = '#64748b';
    ctx.fillRect(21, -3.5, 13, 4.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(32, -4.5, 5.5, 6.5);

    // Holo-Optic Sight + Neon Pulse Rail
    ctx.fillStyle = '#090f1c';
    ctx.fillRect(-2, -9.5, 14, 3.8);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(9, -8.8, 2.5, 2.4);

    ctx.fillStyle = weaponColor;
    ctx.fillRect(-4, -2.2, 22, 2.2);

    // Angled Mag
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(4, 5);
    ctx.lineTo(11, 5);
    ctx.lineTo(9, 13.5);
    ctx.lineTo(2, 12.5);
    ctx.closePath();
    ctx.fill();
  } else if (weaponId === 1) {
    // 2. SCATTER HEAVY BREACHER: Twin over-under barrels, glowing thermal vents, amber pump action
    ctx.fillStyle = '#1e293b';
    roundPath(ctx, -11, -6, 26, 11.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.fillRect(13, -6, 21, 4.6);
    ctx.fillRect(13, -0.5, 21, 4.6);
    ctx.strokeRect(13, -6, 21, 10.1);

    // Amber Pump Forend
    ctx.fillStyle = '#ff9d1c';
    roundPath(ctx, 11, 1.8, 14.5, 5.5, 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Thermal Shell Chamber
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-1, -3.2, 8.5, 2.8);
    drawFakeGlow(ctx, 3, -1.8, 9, '#ff9d1c', 0.35);
  } else if (weaponId === 2) {
    // 3. TRI-ROCKET POD: Heavy shoulder launcher with caution chevrons & glowing warhead ports
    const podGrad = ctx.createLinearGradient(0, -10, 0, 8);
    podGrad.addColorStop(0, '#991b1b');
    podGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = podGrad;
    roundPath(ctx, -18, -9.5, 45, 15.5, 4);
    ctx.fill();
    ctx.stroke();

    // Rear Venturi Exhaust Bell
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-18, -7);
    ctx.lineTo(-24.5, -10.5);
    ctx.lineTo(-24.5, 7.5);
    ctx.lineTo(-18, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center Tactical Shroud
    ctx.fillStyle = '#162033';
    ctx.fillRect(-4, -10, 18, 16.5);
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(-1, -6.5, 12, 3);
    ctx.fillRect(-1, 0, 12, 3);

    // Glowing Laser Targeter Pod
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(25, -6.5, 3.2, 3.2);
    ctx.fillRect(25, 0, 3.2, 3.2);
  } else if (weaponId === 3) {
    // 4. ARC LIGHTNING CANNON: Tesla dual prongs + high-luminance plasma coil
    ctx.fillStyle = '#0f172a';
    roundPath(ctx, -10, -6.8, 28, 13.6, 3);
    ctx.fill();
    ctx.stroke();

    const pulse = 0.72 + 0.28 * Math.sin(time * 22);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(-2, -4, 16, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -1.8, 12, 3.6);
    drawFakeGlow(ctx, 6, 0, 16, '#00e5ff', 0.48 * pulse);

    // Conductive Tuning Prongs
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(17, -6.8);
    ctx.lineTo(36, -5.2);
    ctx.lineTo(36, -2.2);
    ctx.lineTo(17, -2.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(17, 2.2);
    ctx.lineTo(36, 2.2);
    ctx.lineTo(36, 5.2);
    ctx.lineTo(17, 6.8);
    ctx.closePath();
    ctx.fill();

    // Live Arc Spark across Muzzle Prongs
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#67f3ff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(34, -3.5);
    ctx.lineTo(36 + Math.sin(time * 65) * 2.5, 0);
    ctx.lineTo(34, 3.5);
    ctx.stroke();
    ctx.restore();
  } else if (weaponId === 4) {
    // 5. HOMING NOVA SINGULARITY CANNON: Obsidian/Gold frame cradling a glowing miniature sun!
    ctx.fillStyle = '#171526';
    ctx.beginPath();
    ctx.moveTo(-14, -8.5);
    ctx.lineTo(22, -10.5);
    ctx.lineTo(35, -5.2);
    ctx.lineTo(22, -3.2);
    ctx.lineTo(22, 3.2);
    ctx.lineTo(35, 5.2);
    ctx.lineTo(22, 10.5);
    ctx.lineTo(-14, 8.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-8, -7.2, 25, 3);
    ctx.fillRect(-8, 4.2, 25, 3);

    const orbR = 4.6 + Math.sin(time * 18) * 1.0;
    drawFakeGlow(ctx, 29, 0, 18, '#ffd43b', 0.72);
    ctx.fillStyle = '#ff9d1c';
    ctx.beginPath();
    ctx.arc(29, 0, orbR + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(29, 0, orbR * 0.65, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 6. HYPER-CANON (BFG-9000 CLASS SHIELD-BREAKER): Massive Crimson-Obsidian Dual Rail Chassis + Overcharged Reactor Core!
    const chassisGrad = ctx.createLinearGradient(0, -12, 0, 12);
    chassisGrad.addColorStop(0, '#3b0a1e');
    chassisGrad.addColorStop(0.5, '#130916');
    chassisGrad.addColorStop(1, '#2a0714');
    ctx.fillStyle = chassisGrad;
    ctx.beginPath();
    ctx.moveTo(-18, -9.5);
    ctx.lineTo(24, -12);
    ctx.lineTo(41, -7.2);
    ctx.lineTo(28, -3.5);
    ctx.lineTo(28, 3.5);
    ctx.lineTo(41, 7.2);
    ctx.lineTo(24, 12);
    ctx.lineTo(-18, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Crimson Accelerator Strips
    ctx.fillStyle = '#ff1e56';
    ctx.fillRect(-12, -8.5, 32, 3.2);
    ctx.fillRect(-12, 5.3, 32, 3.2);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-6, -2.2, 16, 4.4);

    // Unstable Shield-Piercing Singularity Core between the BFG Jaws
    const pulse = 5.4 + Math.sin(time * 24) * 1.4;
    drawFakeGlow(ctx, 33, 0, 24, '#ff1e56', 0.88);
    ctx.fillStyle = '#ff1e56';
    ctx.beginPath();
    ctx.arc(33, 0, pulse + 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(33, 0, pulse * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // Crimson arc crackle across jaws
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#ff85a2';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(38, -6);
    ctx.lineTo(34 + Math.sin(time * 70) * 3, 0);
    ctx.lineTo(38, 6);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// Draw Cyberpunk Motion Afterimage Ghost Silhouettes when Sprinting, High-Jumping, or Boosting!
function drawMotionGhostTrail(ctx, f, primaryColor) {
  const speed = Math.hypot(f.vx, f.vy);
  if (speed < 250 || !f.posHistory || f.posHistory.length < 3) return;

  const isBoost = speed > 520 || f.isRetroThrusting;
  const ghostCount = isBoost ? 4 : 2;
  const stepBack = 2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let g = 1; g <= ghostCount; g++) {
    const idx = f.posHistory.length - 1 - g * stepBack;
    if (idx < 0) break;
    const pt = f.posHistory[idx];
    const dx = pt.x - f.x;
    const dy = pt.y - f.y;
    if (Math.hypot(dx, dy) < 6) continue;

    const alpha = (isBoost ? 0.24 : 0.12) * (1 - g / (ghostCount + 1));
    ctx.fillStyle = hexToRgba(isBoost ? '#00e5ff' : primaryColor, alpha);

    ctx.save();
    ctx.translate(dx, dy);
    // Streamlined armored silhouette ghost
    roundPath(ctx, -11, -28, 22, 50, 7);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// Draw Dynamic Multi-Ribbon Glowing Energy Scarf fluttering behind Gladiator!
function drawEnergyScarf(ctx, f, visorColor, primaryColor, bodyBob, time) {
  const speedX = Math.abs(f.vx);
  const scarfLen = 20 + Math.min(28, speedX * 0.055);
  const dir = -f.facing;
  const liftY = Math.max(-16, Math.min(20, -f.vy * 0.022));
  const wave1 = Math.sin(time * 17 + f.id) * (4 + speedX * 0.012);
  const wave2 = Math.cos(time * 13 + f.id * 2) * (5 + speedX * 0.015);

  const anchorX = dir * 5;
  const anchorY = -15 + bodyBob;
  const midX = anchorX + dir * scarfLen * 0.55;
  const midY = anchorY + 4 + liftY * 0.45 + wave1;
  const tipX = anchorX + dir * scarfLen;
  const tipY = anchorY + 8 + liftY + wave2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const scarfGrad = ctx.createLinearGradient(anchorX, anchorY, tipX, tipY);
  scarfGrad.addColorStop(0, hexToRgba(visorColor, 0.92));
  scarfGrad.addColorStop(0.55, hexToRgba(primaryColor, 0.68));
  scarfGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');

  ctx.fillStyle = scarfGrad;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY - 2.5);
  ctx.quadraticCurveTo(midX, midY - 4.5, tipX, tipY);
  ctx.quadraticCurveTo(midX, midY + 4.5, anchorX, anchorY + 3.5);
  ctx.closePath();
  ctx.fill();

  // Secondary thin streamer ribbon
  ctx.strokeStyle = hexToRgba('#ffffff', 0.55);
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(anchorX, anchorY);
  ctx.quadraticCurveTo(midX, midY - 1, tipX * 0.88, tipY - 2);
  ctx.stroke();

  ctx.restore();
}

// Draw Full Commercial Futuristic Gladiator Exo-Suit Character
export function drawGladiatorCharacter(ctx, f, wSpec, time) {
  // True crisp 1-2 frame bright white Hit Flash when damaged!
  const isFlashing = f.hitFlashTimer > 0.045;
  const primary = f.color;
  const darkArmor = shadeColor(primary, -38);
  const lightArmor = shadeColor(primary, 26);

  // 0. Motion Afterimage Ghost Trail (drawn behind character when sprinting/boosting)
  if (!isFlashing) {
    drawMotionGhostTrail(ctx, f, primary);
  }

  // Procedural Animation Kinematics
  const speedRatio = Math.min(1, Math.abs(f.vx) / 380);
  let backThigh = -0.12;
  let backKnee = 0.22;
  let frontThigh = 0.16;
  let frontKnee = 0.15;
  let bodyBob = 0;

  if (f.onGround) {
    if (speedRatio > 0.08) {
      const phase = time * 17.0;
      frontThigh = Math.sin(phase) * 0.66 * speedRatio;
      frontKnee = Math.max(0.08, Math.cos(phase) * 0.68 * speedRatio + 0.36);
      backThigh = Math.sin(phase + Math.PI) * 0.66 * speedRatio;
      backKnee = Math.max(0.08, Math.cos(phase + Math.PI) * 0.68 * speedRatio + 0.36);
      bodyBob = Math.abs(Math.cos(phase)) * -3.4 * speedRatio;
    } else {
      bodyBob = Math.sin(time * 4.4 + f.id) * 1.5;
    }
  } else if (f.vy < -120) {
    frontThigh = -0.62;
    frontKnee = 0.95;
    backThigh = 0.26;
    backKnee = 0.4;
  } else if (f.isRetroThrusting) {
    frontThigh = -0.36;
    frontKnee = 0.58;
    backThigh = 0.34;
    backKnee = 0.5;
  } else {
    frontThigh = -0.28;
    frontKnee = 0.66;
    backThigh = 0.18;
    backKnee = 0.56;
  }

  ctx.save();

  // Contact Ambient Occlusion Shadow + Subtle Neon Under-reflection on Platform Deck
  if (f.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, f.h * 0.5, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluttering Glowing Energy Scarf
  if (!isFlashing) {
    drawEnergyScarf(ctx, f, f.visor, primary, bodyBob, time);
  }

  const bodyLean = Math.max(-0.17, Math.min(0.17, f.vx * 0.00034));
  ctx.save();
  ctx.translate(0, bodyBob);
  ctx.rotate(bodyLean);

  // 1. Twin-Core Vectored Plasma Thruster Pack
  ctx.save();
  ctx.translate(-f.facing * 11.5, -5);
  ctx.fillStyle = isFlashing ? '#ffffff' : '#162033';
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.6;
  roundPath(ctx, -6, -12.5, 12, 23.5, 3.5);
  ctx.fill();
  ctx.stroke();

  // Glowing Fuel Cell Bar on Jetpack
  const fuelRatio = Math.max(0.06, f.fuel / 100);
  const fuelColor = f.fuel > 28 ? '#00e5ff' : '#ff2a54';
  ctx.fillStyle = isFlashing ? '#ffffff' : fuelColor;
  ctx.fillRect(-2.4, 7.5 - 15.5 * fuelRatio, 4.8, 15.5 * fuelRatio);

  // Thruster Nozzle Bell
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-5, 11);
  ctx.lineTo(5, 11);
  ctx.lineTo(7.2, 16.5);
  ctx.lineTo(-7.2, 16.5);
  ctx.closePath();
  ctx.fill();

  // Dual-Layer Blue/Orange Plasma Afterburner Plume + Speed Streaks when Boosting!
  const isBoostingNow = f.isRetroThrusting || f.vy < -520 || f.boostDashCooldown > 0.14;
  if (isBoostingNow && !isFlashing) {
    const flameLen = (f.isRetroThrusting ? 36 : 30) + Math.random() * 16;
    drawFakeGlow(ctx, 0, 20, 24, '#00e5ff', 0.72);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Outer Orange Plasma Sheath
    const outerGrad = ctx.createLinearGradient(0, 15, 0, 15 + flameLen);
    outerGrad.addColorStop(0, '#ff9d1c');
    outerGrad.addColorStop(0.55, 'rgba(255, 110, 20, 0.7)');
    outerGrad.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(-8.5, 15.5);
    ctx.lineTo(8.5, 15.5);
    ctx.lineTo(0, 15.5 + flameLen);
    ctx.closePath();
    ctx.fill();

    // Inner Cyan/White Mach Diamond Core
    const coreGrad = ctx.createLinearGradient(0, 15, 0, 15 + flameLen * 0.72);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.5, '#00e5ff');
    coreGrad.addColorStop(1, 'rgba(0, 229, 255, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(-4.8, 15.5);
    ctx.lineTo(4.8, 15.5);
    ctx.lineTo(0, 15.5 + flameLen * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // 2. Back Exo-Leg
  drawExoSuitLeg(
    ctx,
    -f.facing * 3.2,
    11 - bodyBob * 0.4,
    backThigh * f.facing,
    backKnee * f.facing,
    darkArmor,
    '#162033',
    primary,
    isFlashing
  );

  // 3. Sculpted Cyberpunk Exo-Cuirass & Waist Harness
  ctx.fillStyle = isFlashing ? '#ffffff' : '#162033';
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.lineTo(9, 6);
  ctx.lineTo(7, 14);
  ctx.lineTo(-7, 14);
  ctx.closePath();
  ctx.fill();

  const chestGrad = ctx.createLinearGradient(-12, -16, 13, 9);
  chestGrad.addColorStop(0, lightArmor);
  chestGrad.addColorStop(0.5, primary);
  chestGrad.addColorStop(1, darkArmor);
  ctx.fillStyle = isFlashing ? '#ffffff' : chestGrad;
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-11.5, -15.5);
  ctx.lineTo(12.2, -15.5);
  ctx.lineTo(14.5 * f.facing, -5);
  ctx.lineTo(9.2, 8.5);
  ctx.lineTo(-9.2, 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armor Panel Rim Seam + Glowing Chest Reactor Core
  if (!isFlashing) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-8, -13);
    ctx.lineTo(9, -13);
    ctx.stroke();

    drawFakeGlow(ctx, f.facing * 3.2, -5, 11, f.visor, 0.45);
    ctx.fillStyle = '#070c18';
    ctx.beginPath();
    ctx.arc(f.facing * 3.2, -5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.visor;
    ctx.beginPath();
    ctx.arc(f.facing * 3.2, -5, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Front Exo-Leg
  drawExoSuitLeg(
    ctx,
    f.facing * 3.2,
    11 - bodyBob * 0.4,
    frontThigh * f.facing,
    frontKnee * f.facing,
    lightArmor,
    darkArmor,
    f.visor,
    isFlashing
  );

  // 5. Futuristic Cyberpunk Gladiator Helmet & High-Bloom Neon Visor!
  ctx.save();
  ctx.translate(f.facing * 1.2, -23.5);
  const aimPitch = Math.sin(f.aimAngle) * 0.22 * f.facing;
  ctx.rotate(aimPitch);

  const helmGrad = ctx.createLinearGradient(-11, -12, 11, 9);
  helmGrad.addColorStop(0, '#f8fafc');
  helmGrad.addColorStop(0.45, '#cbd5e1');
  helmGrad.addColorStop(1, '#475569');
  ctx.fillStyle = isFlashing ? '#ffffff' : helmGrad;
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(-10.2 * f.facing, 7);
  ctx.lineTo(-11.5 * f.facing, -3);
  ctx.quadraticCurveTo(-8.5 * f.facing, -12.5, 3.2 * f.facing, -11.5);
  ctx.quadraticCurveTo(12.5 * f.facing, -10.2, 12.5 * f.facing, 1.2);
  ctx.lineTo(9.2 * f.facing, 8.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Aerodynamic Cyber-Ear Fin / Antenna
  ctx.fillStyle = isFlashing ? '#ffffff' : primary;
  ctx.beginPath();
  ctx.moveTo(-4.5 * f.facing, -9.5);
  ctx.lineTo(-14.5 * f.facing, -16.5);
  ctx.lineTo(-1.5 * f.facing, -12.2);
  ctx.closePath();
  ctx.fill();

  // Glowing Neon Visor Eye-Slit + Bloom Halo!
  if (!isFlashing) {
    ctx.fillStyle = '#050811';
    ctx.beginPath();
    ctx.moveTo(-0.5 * f.facing, -5.2);
    ctx.lineTo(12.4 * f.facing, -4.0);
    ctx.lineTo(10.8 * f.facing, 3.6);
    ctx.lineTo(-1.2 * f.facing, 2.0);
    ctx.closePath();
    ctx.fill();

    // Fake Glow Bloom around Visor
    drawFakeGlow(ctx, 6.8 * f.facing, -1.0, 14, f.visor, 0.72);

    ctx.fillStyle = f.visor;
    ctx.beginPath();
    ctx.moveTo(1.0 * f.facing, -3.9);
    ctx.lineTo(11.6 * f.facing, -3.0);
    ctx.lineTo(10.0 * f.facing, 2.4);
    ctx.lineTo(0.4 * f.facing, 1.0);
    ctx.closePath();
    ctx.fill();

    // White-hot inner visor eye streak
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f.facing > 0 ? 3.5 : -9.5, -2.6, 6.2, 1.6);
  }
  ctx.restore();

  // 6. Articulated Weapon Arm, Pauldron & Recoil-Animated Weapon
  ctx.save();
  ctx.translate(0, -6);
  ctx.rotate(f.aimAngle);
  if (Math.cos(f.aimAngle) < 0) {
    ctx.scale(1, -1);
  }

  const recoilKick = Math.max(0, Math.min(8, (f.fireCooldown / (wSpec.fireInterval || 0.1)) * 5.0));
  drawDetailedWeapon(ctx, f.weaponId, wSpec.color, recoilKick, time, isFlashing);

  // Sculpted Shoulder Pauldron with Neon Trim
  ctx.fillStyle = isFlashing ? '#ffffff' : lightArmor;
  ctx.strokeStyle = '#050811';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-2, -2, 6.8, Math.PI * 0.78, Math.PI * 2.12);
  ctx.fill();
  ctx.stroke();

  // Forearm Exo-Gauntlet
  ctx.fillStyle = isFlashing ? '#ffffff' : darkArmor;
  roundPath(ctx, -1 - recoilKick * 0.65, 0, 11.5, 5.2, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end weapon arm
  ctx.restore(); // end bodyLean

  // 7. Aegis Hex-Shield Flash Rim on Armor Absorption
  if (f.armor > 0 && f.hitFlashTimer > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -2, 24, 33, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
