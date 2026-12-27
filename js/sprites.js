// Commercial-Grade Procedural Vector & Pre-Baked Sprite Art Engine
// Replaces all primitive rectangles with detailed armored gladiator rigs, 5 bespoke sci-fi heavy weapons,
// baked steel deck textures, and holographic arena items.

function shadeColor(hex, percent) {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.min(255, Math.max(0, (num >> 16) + amt));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00ff) + amt));
  const b = Math.min(255, Math.max(0, (num & 0x0000ff) + amt));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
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
  // 0: Pulse Assault MG
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 8h10l3-4h18l3 3h12v4H38l-2 3h-7l-2 4h-5l1-4H14l-4 4H4z" fill="currentColor"/></svg>`,
  // 1: Scatter Heavy Shotgun
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M3 10l8-4h34v4H33l-2 3H16l-5 4H3zm18-6h26v3H21z" fill="currentColor"/></svg>`,
  // 2: Multi-Rocket Tri-Pod Launcher
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 5h38l7 2v6l-7 2H26l-3 4h-6l1-4H4zm6-3h24v2H10z" fill="currentColor"/></svg>`,
  // 3: Arc Lightning Tesla Cannon
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M5 8h14l3-4h15v3h12l-3 3 3 3H37v3H22l-3-4H5z" fill="currentColor"/><circle cx="31" cy="10" r="3" fill="#fff"/></svg>`,
  // 4: Homing Nova Singularity Cannon
  `<svg viewBox="0 0 54 20" width="46" height="16"><path d="M4 6h16l5-4h17l8 8-8 8H25l-5-4H4z" fill="currentColor"/><circle cx="34" cy="10" r="4.2" fill="#070b14"/><circle cx="34" cy="10" r="2.2" fill="#fff"/></svg>`,
];

// Draw articulated 2-segment armored mech/gladiator leg with knee joint & heavy thruster greave
function drawArmoredLeg(ctx, hipX, hipY, thighAngle, kneeAngle, armorLight, armorDark, trimColor, isFlashing) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(thighAngle);

  // Armored Thigh Plate
  ctx.fillStyle = isFlashing ? '#ffffff' : armorDark;
  ctx.strokeStyle = '#070b14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(5, -2);
  ctx.lineTo(4, 11);
  ctx.lineTo(-4, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Knee Pad Joint
  ctx.translate(0, 10);
  ctx.fillStyle = isFlashing ? '#ffffff' : trimColor;
  ctx.beginPath();
  ctx.arc(1, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Lower Greave / Shin & Heavy Combat Boot
  ctx.rotate(kneeAngle);
  ctx.fillStyle = isFlashing ? '#ffffff' : armorLight;
  ctx.beginPath();
  ctx.moveTo(-4.5, 0);
  ctx.lineTo(4.8, 0);
  ctx.lineTo(5.8, 11);
  ctx.lineTo(-5, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Boot Sabaton Toe & Heel Spur
  ctx.fillStyle = isFlashing ? '#ffffff' : '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(8.5, 10);
  ctx.lineTo(9.5, 14.5);
  ctx.lineTo(-6.5, 14.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sole tread highlight
  ctx.fillStyle = isFlashing ? '#ffffff' : trimColor;
  ctx.fillRect(-5, 13, 13, 1.8);

  ctx.restore();
}

// Draw 5 Bespoke Commercial Sci-Fi Weapons with distinct receivers, barrels, coils & scopes
export function drawDetailedWeapon(ctx, weaponId, weaponColor, recoilOffset, time, isFlashing) {
  ctx.save();
  ctx.translate(-recoilOffset, 0);
  ctx.strokeStyle = '#060a12';
  ctx.lineWidth = 1.6;

  if (isFlashing) {
    ctx.fillStyle = '#ffffff';
    roundPath(ctx, -8, -6, 38, 12, 3);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (weaponId === 0) {
    // 1. PULSE ASSAULT MG: Bullpup tactical receiver, cooling vents, ammo drum, laser sight
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(18, -6);
    ctx.lineTo(22, -3);
    ctx.lineTo(22, 4);
    ctx.lineTo(8, 6);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Heavy Rifled Barrel + Muzzle Brake
    ctx.fillStyle = '#64748b';
    ctx.fillRect(20, -3.5, 13, 4.5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(31, -4.5, 5, 6.5);

    // Top Optic Rail & Glowing Pulse Strip
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-2, -9, 14, 3.5);
    ctx.fillStyle = weaponColor;
    ctx.fillRect(-3, -2, 20, 2.4);

    // Magazine Box
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(4, 5);
    ctx.lineTo(11, 5);
    ctx.lineTo(9, 13);
    ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fill();
  } else if (weaponId === 1) {
    // 2. SCATTER SHOTGUN: Double-barrel heavy breacher, orange pump grip, heat-shield perforations
    ctx.fillStyle = '#1f2937';
    roundPath(ctx, -11, -6, 26, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Over-Under Twin Heavy Barrels
    ctx.fillStyle = '#475569';
    ctx.fillRect(13, -5.8, 20, 4.5);
    ctx.fillRect(13, -0.5, 20, 4.5);
    ctx.strokeRect(13, -5.8, 20, 9.8);

    // Pump Action Forend in signature Amber
    ctx.fillStyle = '#ff9d1c';
    roundPath(ctx, 11, 1.5, 14, 5.5, 2);
    ctx.fill();
    ctx.stroke();

    // Glowing Shell Ejection Port
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(0, -3, 7, 2.8);
  } else if (weaponId === 2) {
    // 3. MULTI-ROCKET LAUNCHER: Shoulder-mounted tri-tube pod with warhead tips & exhaust bell
    ctx.fillStyle = '#7f1d1d';
    roundPath(ctx, -18, -9, 44, 15, 4);
    ctx.fill();
    ctx.stroke();

    // Rear Venturi Exhaust Cone
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-18, -7);
    ctx.lineTo(-24, -10);
    ctx.lineTo(-24, 7);
    ctx.lineTo(-18, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored Housing Band & Hazard Stripes
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-4, -9.5, 18, 16);
    ctx.fillStyle = '#ff3b5c';
    ctx.fillRect(-1, -6, 12, 3);
    ctx.fillRect(-1, 0, 12, 3);

    // Muzzle Tri-Tube Ports
    ctx.fillStyle = '#090d16';
    ctx.fillRect(24, -7.5, 4, 12);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(25, -6, 3, 3);
    ctx.fillRect(25, 0, 3, 3);
  } else if (weaponId === 3) {
    // 4. ARC LIGHTNING CANNON: Twin Tesla prongs, glowing plasma core coil, energy capacitor
    ctx.fillStyle = '#0f172a';
    roundPath(ctx, -10, -6.5, 28, 13, 3);
    ctx.fill();
    ctx.stroke();

    // Pulsing Cyan Energy Core
    const pulse = 0.7 + 0.3 * Math.sin(time * 20);
    ctx.fillStyle = `rgba(0, 229, 255, ${pulse})`;
    ctx.fillRect(-2, -4, 16, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -1.8, 12, 3.6);

    // Upper & Lower Conductive Tuning Prongs
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(17, -6.5);
    ctx.lineTo(35, -5);
    ctx.lineTo(35, -2.2);
    ctx.lineTo(17, -2.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(17, 2.2);
    ctx.lineTo(35, 2.2);
    ctx.lineTo(35, 5);
    ctx.lineTo(17, 6.5);
    ctx.closePath();
    ctx.fill();

    // Mini electric spark between prongs
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(33, -3);
    ctx.lineTo(35 + Math.sin(time * 60) * 2, 0);
    ctx.lineTo(33, 3);
    ctx.stroke();
  } else {
    // 5. HOMING NOVA CANNON: Ultimate Golden/Obsidian Singularity Launcher with floating miniature sun
    ctx.fillStyle = '#1e1b2e';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(22, -10);
    ctx.lineTo(34, -5);
    ctx.lineTo(22, -3);
    ctx.lineTo(22, 3);
    ctx.lineTo(34, 5);
    ctx.lineTo(22, 10);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold Trim Plates
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(-8, -7, 24, 3);
    ctx.fillRect(-8, 4, 24, 3);

    // Floating Singularity Orb inside magnetic jaws
    const orbR = 4.5 + Math.sin(time * 16) * 0.9;
    ctx.fillStyle = '#ff9d1c';
    ctx.beginPath();
    ctx.arc(28, 0, orbR + 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(28, 0, orbR * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Draw Full Articulated Sci-Fi VR Gladiator Character (NO rectangle stickmen!)
export function drawGladiatorCharacter(ctx, f, wSpec, time) {
  const isFlashing = f.hitFlashTimer > 0;
  const primary = f.color;
  const darkArmor = shadeColor(primary, -36);
  const lightArmor = shadeColor(primary, 22);

  // Procedural Animation States (Run stride, Airborne tuck, Retro-thrust brace, Recoil kick)
  const speedRatio = Math.min(1, Math.abs(f.vx) / 380);
  let backThigh = -0.12;
  let backKnee = 0.22;
  let frontThigh = 0.16;
  let frontKnee = 0.15;
  let bodyBob = 0;

  if (f.onGround) {
    if (speedRatio > 0.08) {
      const phase = time * 16.5;
      frontThigh = Math.sin(phase) * 0.62 * speedRatio;
      frontKnee = Math.max(0.08, Math.cos(phase) * 0.65 * speedRatio + 0.35);
      backThigh = Math.sin(phase + Math.PI) * 0.62 * speedRatio;
      backKnee = Math.max(0.08, Math.cos(phase + Math.PI) * 0.65 * speedRatio + 0.35);
      bodyBob = Math.abs(Math.cos(phase)) * -3.2 * speedRatio;
    } else {
      // Combat idle breathing
      bodyBob = Math.sin(time * 4.2 + f.id) * 1.4;
    }
  } else if (f.vy < -120) {
    // Dynamic Ascending Leap Pose
    frontThigh = -0.58;
    frontKnee = 0.92;
    backThigh = 0.25;
    backKnee = 0.38;
  } else if (f.isRetroThrusting) {
    // Wide Stance Retro-Braking Pose
    frontThigh = -0.35;
    frontKnee = 0.55;
    backThigh = 0.32;
    backKnee = 0.48;
  } else {
    // Falling Air-Control Pose
    frontThigh = -0.28;
    frontKnee = 0.65;
    backThigh = 0.18;
    backKnee = 0.55;
  }

  ctx.save();

  // Soft Ground Contact Shadow when standing or close to deck
  if (f.onGround) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, f.h * 0.5, 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing Energy Scarf / Tactical Capelet trailing behind motion!
  if (!isFlashing) {
    const capeWave = Math.sin(time * 14 + f.id) * 5;
    const trailX = -f.facing * (14 + Math.min(22, Math.abs(f.vx) * 0.045));
    const trailY = 4 + Math.max(-14, Math.min(18, -f.vy * 0.018));
    ctx.fillStyle = darkArmor;
    ctx.beginPath();
    ctx.moveTo(-f.facing * 6, -15 + bodyBob);
    ctx.quadraticCurveTo(trailX * 0.7, -4 + capeWave * 0.4, trailX, trailY + capeWave);
    ctx.lineTo(trailX + f.facing * 7, trailY + 7 + capeWave * 0.6);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle velocity lean
  const bodyLean = Math.max(-0.16, Math.min(0.16, f.vx * 0.00032));
  ctx.save();
  ctx.translate(0, bodyBob);
  ctx.rotate(bodyLean);

  // 1. Heavy Twin-Nozzle Jump/Retro Thruster Backpack
  ctx.save();
  ctx.translate(-f.facing * 11, -5);
  ctx.fillStyle = isFlashing ? '#ffffff' : '#1e293b';
  ctx.strokeStyle = '#060a12';
  ctx.lineWidth = 1.6;
  roundPath(ctx, -6, -12, 12, 23, 3.5);
  ctx.fill();
  ctx.stroke();

  // Live Fuel Core Gauge on Jetpack
  const fuelRatio = Math.max(0.06, f.fuel / 100);
  ctx.fillStyle = isFlashing ? '#ffffff' : f.fuel > 28 ? '#00e5ff' : '#ff2a54';
  ctx.fillRect(-2.5, 7 - 15 * fuelRatio, 5, 15 * fuelRatio);

  // Angled Vectored Thruster Bell
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(-5, 11);
  ctx.lineTo(5, 11);
  ctx.lineTo(7, 16);
  ctx.lineTo(-7, 16);
  ctx.closePath();
  ctx.fill();

  // High-intensity Plasma Jet Cone when Retro-Thrusting or High-Jumping!
  if (f.isRetroThrusting || f.vy < -550) {
    const flameLen = (f.isRetroThrusting ? 30 : 24) + Math.random() * 14;
    const flameGrad = ctx.createLinearGradient(0, 15, 0, 15 + flameLen);
    flameGrad.addColorStop(0, '#ffffff');
    flameGrad.addColorStop(0.35, '#00e5ff');
    flameGrad.addColorStop(1, 'rgba(255, 157, 28, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-6.5, 15);
    ctx.lineTo(6.5, 15);
    ctx.lineTo(0, 15 + flameLen);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2. Back Articulated Leg
  drawArmoredLeg(
    ctx,
    -f.facing * 3,
    11 - bodyBob * 0.4,
    backThigh * f.facing,
    backKnee * f.facing,
    darkArmor,
    '#1e293b',
    primary,
    isFlashing
  );

  // 3. Sculpted Torso Cuirass & Pelvis Guard
  ctx.fillStyle = isFlashing ? '#ffffff' : '#1e293b';
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.lineTo(9, 6);
  ctx.lineTo(7, 14);
  ctx.lineTo(-7, 14);
  ctx.closePath();
  ctx.fill();

  // Main Angled Chest Armor Plate
  const chestGrad = ctx.createLinearGradient(-12, -16, 12, 8);
  chestGrad.addColorStop(0, lightArmor);
  chestGrad.addColorStop(0.55, primary);
  chestGrad.addColorStop(1, darkArmor);
  ctx.fillStyle = isFlashing ? '#ffffff' : chestGrad;
  ctx.strokeStyle = '#060a12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-11, -15);
  ctx.lineTo(12, -15);
  ctx.lineTo(14 * f.facing, -5);
  ctx.lineTo(9, 8);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing Reactor Core Emblem on Chest
  if (!isFlashing) {
    ctx.fillStyle = '#090f1c';
    ctx.beginPath();
    ctx.arc(f.facing * 3, -5, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.visor;
    ctx.beginPath();
    ctx.arc(f.facing * 3, -5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Front Articulated Leg
  drawArmoredLeg(
    ctx,
    f.facing * 3,
    11 - bodyBob * 0.4,
    frontThigh * f.facing,
    frontKnee * f.facing,
    lightArmor,
    darkArmor,
    f.visor,
    isFlashing
  );

  // 5. Aerodynamic Combat Helmet, Mandible Guard, Antenna & Glowing Visor
  ctx.save();
  ctx.translate(f.facing * 1, -23);
  // Slight head tracking toward aim pitch
  const aimPitch = Math.sin(f.aimAngle) * 0.22 * f.facing;
  ctx.rotate(aimPitch);

  // Helmet Dome
  const helmGrad = ctx.createLinearGradient(-11, -11, 11, 9);
  helmGrad.addColorStop(0, '#ffffff');
  helmGrad.addColorStop(0.5, '#cbd5e1');
  helmGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = isFlashing ? '#ffffff' : helmGrad;
  ctx.strokeStyle = '#060a12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-10 * f.facing, 7);
  ctx.lineTo(-11 * f.facing, -3);
  ctx.quadraticCurveTo(-8 * f.facing, -12, 3 * f.facing, -11);
  ctx.quadraticCurveTo(12 * f.facing, -10, 12 * f.facing, 1);
  ctx.lineTo(9 * f.facing, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tactical Comms Crest / Fin
  ctx.fillStyle = isFlashing ? '#ffffff' : primary;
  ctx.beginPath();
  ctx.moveTo(-5 * f.facing, -10);
  ctx.lineTo(-13 * f.facing, -16);
  ctx.lineTo(-2 * f.facing, -12);
  ctx.closePath();
  ctx.fill();

  // Glowing Wrap-Around VR Visor + Specular Glint
  if (!isFlashing) {
    ctx.fillStyle = '#070b14';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(12 * f.facing, -4);
    ctx.lineTo(10.5 * f.facing, 3.5);
    ctx.lineTo(-1 * f.facing, 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = f.visor;
    ctx.beginPath();
    ctx.moveTo(1.2 * f.facing, -3.8);
    ctx.lineTo(11.2 * f.facing, -3);
    ctx.lineTo(9.8 * f.facing, 2.2);
    ctx.lineTo(0.5 * f.facing, 1);
    ctx.closePath();
    ctx.fill();

    // Visor highlight streak
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f.facing > 0 ? 4 : -9, -3, 5, 1.5);
  }
  ctx.restore();

  // 6. 360-Degree Weapon Arm, Pauldron & Detailed Heavy Weapon
  ctx.save();
  ctx.translate(0, -6);
  ctx.rotate(f.aimAngle);
  if (Math.cos(f.aimAngle) < 0) {
    ctx.scale(1, -1);
  }

  const recoilKick = Math.max(0, Math.min(7, (f.fireCooldown / (wSpec.fireInterval || 0.1)) * 4.5));
  drawDetailedWeapon(ctx, f.weaponId, wSpec.color, recoilKick, time, isFlashing);

  // Armored Pauldron (Shoulder Guard) & Forearm Grip overlapping weapon stock
  ctx.fillStyle = isFlashing ? '#ffffff' : lightArmor;
  ctx.strokeStyle = '#060a12';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(-2, -2, 6.5, Math.PI * 0.8, Math.PI * 2.1);
  ctx.fill();
  ctx.stroke();

  // Gauntlet gripping receiver
  ctx.fillStyle = isFlashing ? '#ffffff' : darkArmor;
  roundPath(ctx, -1 - recoilKick * 0.6, 0, 11, 5, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end weapon arm
  ctx.restore(); // end bodyLean

  // 7. Aegis Shield Energy Rim when Fighter has Active Armor (>0)
  if (f.armor > 0 && f.hitFlashTimer > 0.04) {
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -2, 24, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}
