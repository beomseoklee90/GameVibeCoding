/**
 * 05. Technical Validator — Reproducible Verification Suite
 * Target Game: PROTOCOL: ICARUS (Tactical Vertical Arena FPS)
 *
 * Tests 3 Critical Uncertainties identified in 04_architecture.md:
 *   EXP-01: 120Hz Fixed-Timestep Booster Physics (15m Burst Ascent, 2.5m/s Feather Hover, 22m/s Cut-off Dive)
 *   EXP-02: 3D Permanent Homing Critical Missile vs. Turn-Rate Limit & Breaker Pillar Collision Counter-play
 *   EXP-03: Data-Driven 5-Class x 3-Tier Horizontal Weapon TTK Invariant (±5% Guardrail)
 */

const fs = require('fs');
const path = require('path');

const DT = 1 / 120; // 120Hz high-precision FPS physics tick
const report = {
  timestamp: new Date().toISOString(),
  environment: {
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch
  },
  experiments: {}
};

// ============================================================================
// EXP-01: ICARUS Exo-Rig Booster Physics & Fuel Capacitor Verification
// ============================================================================
function runExp01_BoosterPhysics() {
  // Physics constants tuned for target 15.0m jump height without jump pads
  const GRAVITY = -28.0; // m/s^2 snappy arena gravity
  // v0 = sqrt(2 * |g| * h) => sqrt(2 * 28 * 15.2) ≈ 29.17 m/s
  const BURST_IMPULSE = 29.18;
  const HOVER_TARGET_VY = -2.5;
  const DIVE_MAX_VY = -22.0;

  // Test A: Burst Ascent Peak Altitude & Fuel Cost
  let y = 0, vy = BURST_IMPULSE, fuel = 100 - 45;
  let maxAltitude = 0, timeToApex = 0;
  for (let tick = 0; tick < 600; tick++) {
    vy += GRAVITY * DT;
    y += vy * DT;
    if (y > maxAltitude) {
      maxAltitude = y;
      timeToApex = tick * DT;
    }
    if (vy <= 0) break;
  }

  // Test B: Feather Hover Descent from 15m
  let hy = maxAltitude, hvy = 0, hFuel = 55, hoverDuration = 0;
  let totalHoverTicks = 0;
  for (let tick = 0; tick < 1200; tick++) {
    if (hFuel > 0) {
      hFuel = Math.max(0, hFuel - 22 * DT);
      // Smoothly damp vy toward -2.5 m/s
      hvy = hvy + (HOVER_TARGET_VY - hvy) * 0.25;
      hoverDuration += DT;
    } else {
      hvy = Math.max(DIVE_MAX_VY, hvy + GRAVITY * DT);
    }
    hy += hvy * DT;
    totalHoverTicks++;
    if (hy <= 0) break;
  }
  const hoverDescentTime = totalHoverTicks * DT;

  // Test C: Cut-off Dive Descent from 15m (Zero Fuel Cost)
  let dy = maxAltitude, dvy = -4.0; // Active downward dive kick
  let diveTicks = 0, peakDiveSpeed = 0;
  for (let tick = 0; tick < 1200; tick++) {
    dvy = Math.max(DIVE_MAX_VY, dvy + GRAVITY * 1.45 * DT);
    if (Math.abs(dvy) > peakDiveSpeed) peakDiveSpeed = Math.abs(dvy);
    dy += dvy * DT;
    diveTicks++;
    if (dy <= 0) break;
  }
  const diveDescentTime = diveTicks * DT;

  const passed =
    maxAltitude >= 14.8 && maxAltitude <= 15.6 &&
    hoverDuration >= 2.4 &&
    diveDescentTime < hoverDescentTime * 0.35;

  return {
    name: 'EXP-01: 120Hz Booster Ascent & Variable Descent Control',
    passed,
    metrics: {
      peakAltitudeMeters: Number(maxAltitude.toFixed(2)),
      timeToApexSec: Number(timeToApex.toFixed(3)),
      activeFeatherHoverWindowSec: Number(hoverDuration.toFixed(2)),
      totalHoverLandingSec: Number(hoverDescentTime.toFixed(2)),
      cutoffDiveLandingSec: Number(diveDescentTime.toFixed(2)),
      peakDiveSpeedMps: Number(peakDiveSpeed.toFixed(2)),
      speedRatioHoverVsDive: Number((hoverDescentTime / diveDescentTime).toFixed(2))
    }
  };
}

// ============================================================================
// EXP-02: 3D Permanent Homing Critical Missile & Breaker Pillar Counter-Play
// ============================================================================
function vec3(x, y, z) { return { x, y, z }; }
function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function add(a, b) { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function scale(v, s) { return { x: v.x * s, y: v.y * s, z: v.z * s }; }
function len(v) { return Math.hypot(v.x, v.y, v.z); }
function norm(v) { const l = len(v) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; }
function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }

function pointInAABB(p, box) {
  return (
    p.x >= box.min.x && p.x <= box.max.x &&
    p.y >= box.min.y && p.y <= box.max.y &&
    p.z >= box.min.z && p.z <= box.max.z
  );
}

function simulateHomingScenario(playerManeuver) {
  // Breaker Pillar located at x=0, z=0, width 2.4m ([-1.2, 1.2]), height 10.5m ([0, 10.5])
  const pillar = {
    min: vec3(-1.2, 0, -1.2),
    max: vec3(1.2, 10.5, 1.2)
  };

  // Player starts airborne at 14.5m altitude above pillar height (clear line-of-sight!)
  let playerPos = vec3(-2.6, 14.5, 0);
  // Missile fired by Nemesis from (x = +20, y = 13.5, z = 0) — clear LOS above 10.5m pillar!
  let missilePos = vec3(20.0, 13.5, 0);
  let missileDir = norm(sub(playerPos, missilePos));
  const MISSILE_SPEED = 24.0; // m/s
  const MAX_TURN_RAD_PER_SEC = (72 * Math.PI) / 180; // 72 deg/s physical turn limit

  let outcome = 'TIMEOUT';
  let elapsed = 0;
  let playerHP = 200;

  for (let tick = 0; tick < 120 * 8; tick++) {
    elapsed = tick * DT;

    // Player movement
    if (playerManeuver === 'STATIC_HOVER') {
      // Slow feather hover stays high above the 10.5m pillar -> exposed in open air!
      playerPos.y = Math.max(11.5, playerPos.y - 2.5 * DT);
    } else if (playerManeuver === 'CUTOFF_DIVE_BEHIND_PILLAR') {
      // When missile closes within 13m, player cuts throttle and dives at 22m/s below 10.5m behind pillar!
      const dist = len(sub(playerPos, missilePos));
      if (dist < 13.5) {
        playerPos.y = Math.max(1.0, playerPos.y - 22.0 * DT);
        playerPos.x = Math.max(-3.0, playerPos.x - 2.0 * DT);
      } else {
        playerPos.y = Math.max(1.0, playerPos.y - 2.0 * DT);
      }
    }

    // Missile Homing with strict angular turn-rate clamping
    const desiredDir = norm(sub(playerPos, missilePos));
    const cosTheta = Math.max(-1, Math.min(1, dot(missileDir, desiredDir)));
    const angle = Math.acos(cosTheta);
    const maxStepAngle = MAX_TURN_RAD_PER_SEC * DT;

    if (angle > 0.0001) {
      const t = Math.min(1, maxStepAngle / angle);
      missileDir = norm(add(scale(missileDir, 1 - t), scale(desiredDir, t)));
    }

    missilePos = add(missilePos, scale(missileDir, MISSILE_SPEED * DT));

    // Check Pillar Collision
    if (pointInAABB(missilePos, pillar)) {
      outcome = 'DESTROYED_ON_BREAKER_PILLAR';
      break;
    }

    // Check Player Hit (radius 0.85m)
    if (len(sub(playerPos, missilePos)) <= 0.85) {
      outcome = 'CRITICAL_HIT_NON_LETHAL';
      playerHP -= 110; // Critical hit, never 1-shot kill from 200 HP
      break;
    }
  }

  return { outcome, elapsedSec: Number(elapsed.toFixed(3)), remainingPlayerHP: playerHP };
}

function runExp02_HomingCounterPlay() {
  const hoverResult = simulateHomingScenario('STATIC_HOVER');
  const diveResult = simulateHomingScenario('CUTOFF_DIVE_BEHIND_PILLAR');

  const passed =
    hoverResult.outcome === 'CRITICAL_HIT_NON_LETHAL' &&
    hoverResult.remainingPlayerHP === 90 &&
    diveResult.outcome === 'DESTROYED_ON_BREAKER_PILLAR' &&
    diveResult.remainingPlayerHP === 200;

  return {
    name: 'EXP-02: Permanent Homing Critical Missile & Breaker Pillar Dive Counter-Play',
    passed,
    scenarios: {
      openAirHover: hoverResult,
      tacticalCutoffDiveBehindPillar: diveResult
    }
  };
}

// ============================================================================
// EXP-03: 5-Class x 3-Tier Weapon TTK ±5% Fairness Guardrail Verification
// ============================================================================
function calculateOptimalBodyTTK(dmgPerShot, rpm, pellets = 1) {
  const TARGET_HP = 200;
  const shotDamage = dmgPerShot * pellets;
  const shotsToKill = Math.ceil(TARGET_HP / shotDamage);
  const fireInterval = 60 / rpm;
  return Number(((shotsToKill - 1) * fireInterval).toFixed(4));
}

function runExp03_HorizontalWeaponBalance() {
  const weaponCatalog = [
    // Hawkeye DMR (4 shots * 52 = 208 >= 200 HP, 3 shots intervals @ 225 RPM = 0.80s)
    { cls: 'Hawkeye', tier: 1, name: 'MK-1 Scout DMR', dmg: 52, rpm: 225, pellets: 1, perks: [] },
    { cls: 'Hawkeye', tier: 2, name: 'MK-2 Aero DMR', dmg: 52, rpm: 225, pellets: 1, perks: ['HoverGyro70'] },
    { cls: 'Hawkeye', tier: 3, name: 'MK-3 Icarus Prime', dmg: 52, rpm: 228, pellets: 1, perks: ['HoverGyro70', 'BurstToggle_CoreMagnet'] },

    // Gravity Shotgun (2 shots * (14*8=112) = 224 >= 200 HP, 1 interval @ 110 RPM = 0.545s)
    { cls: 'Gravity', tier: 1, name: 'SG-1 Breacher', dmg: 14, rpm: 110, pellets: 8, perks: [] },
    { cls: 'Gravity', tier: 2, name: 'SG-2 Meteor', dmg: 14, rpm: 110, pellets: 8, perks: ['DiveSpreadTighten40'] },
    { cls: 'Gravity', tier: 3, name: 'SG-3 Singularity', dmg: 14, rpm: 112, pellets: 8, perks: ['DiveSpreadTighten40', 'PlasmaSlugAltFire'] },

    // Nemesis AR (8 shots * 26 = 208 >= 200 HP, 7 intervals @ 560 RPM = 0.75s)
    { cls: 'Nemesis', tier: 1, name: 'AR-1 Vanguard', dmg: 26, rpm: 560, pellets: 1, perks: [] },
    { cls: 'Nemesis', tier: 2, name: 'AR-2 Tracker Carbine', dmg: 26, rpm: 560, pellets: 1, perks: ['MissileVictimMarker'] },
    { cls: 'Nemesis', tier: 3, name: 'AR-3 Predator', dmg: 26, rpm: 570, pellets: 1, perks: ['MissileVictimMarker', 'KillSpeedAndHalfReload'] },

    // Aegis LMG (7 shots * 30 = 210 >= 200 HP, 6 intervals @ 460 RPM = 0.7826s)
    { cls: 'Aegis', tier: 1, name: 'LMG-1 Bastion', dmg: 30, rpm: 460, pellets: 1, perks: [] },
    { cls: 'Aegis', tier: 2, name: 'LMG-2 Anchor Bolt', dmg: 30, rpm: 460, pellets: 1, perks: ['GroundedZeroRecoil'] },
    { cls: 'Aegis', tier: 3, name: 'LMG-3 Citadel', dmg: 30, rpm: 455, pellets: 1, perks: ['GroundedZeroRecoil', 'GunShield45HP'] },

    // Spectre SMG (11 shots * 19 = 209 >= 200 HP, 10 intervals @ 880 RPM = 0.6818s)
    { cls: 'Spectre', tier: 1, name: 'SMG-1 Viper', dmg: 19, rpm: 880, pellets: 1, perks: [] },
    { cls: 'Spectre', tier: 2, name: 'SMG-2 Velocity', dmg: 19, rpm: 880, pellets: 1, perks: ['SlideZeroSpread'] },
    { cls: 'Spectre', tier: 3, name: 'SMG-3 Phantom Akimbo', dmg: 19, rpm: 900, pellets: 1, perks: ['SlideZeroSpread', 'AkimboToggle'] }
  ];

  const byClass = {};
  weaponCatalog.forEach(w => {
    w.ttk = calculateOptimalBodyTTK(w.dmg, w.rpm, w.pellets);
    if (!byClass[w.cls]) byClass[w.cls] = [];
    byClass[w.cls].push(w);
  });

  const deviations = [];
  let allWithin5Percent = true;

  Object.keys(byClass).forEach(cls => {
    const t1 = byClass[cls].find(x => x.tier === 1);
    byClass[cls].forEach(w => {
      const diffPct = Number((((w.ttk - t1.ttk) / t1.ttk) * 100).toFixed(2));
      if (Math.abs(diffPct) > 5.0) allWithin5Percent = false;
      deviations.push({
        class: cls,
        tier: w.tier,
        weapon: w.name,
        bodyTTKSec: w.ttk,
        deviationFromTier1Pct: diffPct,
        unlockedPerksCount: w.perks.length
      });
    });
  });

  return {
    name: 'EXP-03: 15-Weapon Horizontal Progression TTK ±5% Invariant Guardrail',
    passed: allWithin5Percent,
    maxAllowedDeviationPct: 5.0,
    results: deviations
  };
}

// Execute Suite
report.experiments.exp01 = runExp01_BoosterPhysics();
report.experiments.exp02 = runExp02_HomingCounterPlay();
report.experiments.exp03 = runExp03_HorizontalWeaponBalance();
report.allPassed =
  report.experiments.exp01.passed &&
  report.experiments.exp02.passed &&
  report.experiments.exp03.passed;

const outPath = path.join(__dirname, 'validation_results.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf-8');

console.log('=== PROTOCOL: ICARUS TECHNICAL VALIDATION SUITE ===');
console.log('EXP-01 Passed:', report.experiments.exp01.passed, report.experiments.exp01.metrics);
console.log('EXP-02 Passed:', report.experiments.exp02.passed, report.experiments.exp02.scenarios);
console.log('EXP-03 Passed:', report.experiments.exp03.passed, `(${report.experiments.exp03.results.length} weapons verified within ±5% TTK)`);
console.log('ALL PASSED:', report.allPassed);
console.log('Saved evidence to:', outPath);

if (!report.allPassed) process.exit(1);
