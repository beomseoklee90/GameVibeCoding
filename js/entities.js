// Fighter Entities (Player +Bots), Retro-Thrust Fall Survival, Pickups (15s respawn), and 5 Weapons Projectile System

import {
  ARENA,
  PHYSICS,
  COMBAT,
  AIM_ASSIST,
  ARC_RELIC,
  WEAPONS,
  PLATFORMS,
  PICKUP_PADS,
  SPAWN_POINTS,
  DIFFICULTY_PRESETS,
  DEFAULT_DIFFICULTY,
} from './config.js';

export class Fighter {
  constructor({ id, name, isPlayer = false, color = '#00e5ff', visor = '#ffffff', skill = 0.8 }) {
    this.id = id;
    this.name = name;
    this.isPlayer = isPlayer;
    this.color = color;
    this.visor = visor;
    this.skill = skill;

    this.w = 34;
    this.h = 54;
    this.x = 440;
    this.y = 2360;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.currentPlatform = null;
    this.dropThroughTimer = 0;

    this.hp = COMBAT.SPAWN_HP;
    this.armor = COMBAT.SPAWN_ARMOR;
    this.fuel = PHYSICS.MAX_FUEL;
    this.alive = true;
    this.respawnTimer = 0;

    // Weapon inventory: slot 0 (Pulse MG) always unlocked
    this.unlocked = [true, false, false, false, false];
    this.ammo = [999, 0, 0, 0, 0];
    this.weaponId = 0;
    this.fireCooldown = 0;
    this.burstQueue = 0;
    this.burstTimer = 0;

    this.aimAngle = 0;
    this.facing = 1;
    this.lockOnTargetId = null; // Active close/mid-range aim-assist target for player
    this.posHistory = [];       // Time-stamped position trail so bots perceive fast/boosting motion 0.25~0.4s late!

    // Movement & Retro-Thrust States
    this.boostDashCooldown = 0;
    this.highJumpCooldown = 0;
    this.isRetroThrusting = false;
    this.fallWarningActive = false;
    this.fallDangerRatio = 0;
    this.predictedImpactY = null;

    // Hit Flash & Attribution for Knockback Ring-out / Fall Kills
    this.hitFlashTimer = 0;
    this.lastAttackerId = null;
    this.lastAttackWeapon = null;
    this.lastHitTimer = 0;

    // Match Stats
    this.frags = 0;
    this.deaths = 0;
    this.ringOutKills = 0;
    this.streak = 0;

    // Bot AI Memory
    this.ai = {
      thinkTimer: 0,
      targetEnemyId: null,
      goalPickupIndex: -1,
      strafeDir: 1,
      strafeTimer: 0,
      triggerResting: false,
      trackedTargetId: null,
      perceivedX: null,
      perceivedY: null,
      fallDecisionMade: false,
    };
  }

  spawn(fighters = []) {
    // Pick farthest spawn point from living enemies
    let bestPt = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
    let bestMinDist = -1;

    for (const pt of SPAWN_POINTS) {
      let minDist = Infinity;
      for (const f of fighters) {
        if (f.id !== this.id && f.alive) {
          const d = Math.hypot(f.x - pt.x, f.y - pt.y);
          if (d < minDist) minDist = d;
        }
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestPt = pt;
      }
    }

    this.x = bestPt.x + (Math.random() - 0.5) * 36;
    this.y = bestPt.y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.hp = COMBAT.SPAWN_HP;
    this.armor = COMBAT.SPAWN_ARMOR;
    this.fuel = PHYSICS.MAX_FUEL;
    this.alive = true;
    this.unlocked = [true, false, false, false, false];
    this.ammo = [999, 0, 0, 0, 0];
    this.weaponId = 0;
    this.fireCooldown = 0.25;
    this.burstQueue = 0;
    this.hitFlashTimer = 0;
    this.lastAttackerId = null;
    this.lastHitTimer = 0;
    this.fallWarningActive = false;
    this.fallDangerRatio = 0;
    this.isRetroThrusting = false;
    this.lockOnTargetId = null;
    this.posHistory.length = 0;
  }

  cycleWeapon(dir = 1) {
    for (let step = 1; step <= WEAPONS.length; step++) {
      const next = (this.weaponId + dir * step + WEAPONS.length) % WEAPONS.length;
      if (this.unlocked[next] && (WEAPONS[next].infinite || this.ammo[next] > 0)) {
        this.weaponId = next;
        this.burstQueue = 0;
        return next;
      }
    }
    this.weaponId = 0;
    return 0;
  }

  selectWeapon(id) {
    if (id >= 0 && id < WEAPONS.length && this.unlocked[id]) {
      if (WEAPONS[id].infinite || this.ammo[id] > 0) {
        this.weaponId = id;
        this.burstQueue = 0;
        return true;
      }
    }
    return false;
  }

  hasArc() {
    return Boolean(this.alive && this.unlocked[ARC_RELIC.WEAPON_ID] && this.ammo[ARC_RELIC.WEAPON_ID] > 0);
  }

  // Raycast straight down to find landing Y
  computeGroundImpactY() {
    const footY = this.y + this.h * 0.5;
    let closestY = null;
    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      if (this.x + this.w * 0.45 >= pl.x && this.x - this.w * 0.45 <= pl.x + pl.w) {
        if (pl.y >= footY - 4) {
          if (closestY === null || pl.y < closestY) {
            closestY = pl.y;
          }
        }
      }
    }
    return closestY;
  }
}

// Check if the 1-of-1 Unique ARC weapon currently exists anywhere in the arena (held by a fighter OR lying on the ground)
export function isArcActiveInWorld(fighters, droppedWeapons = []) {
  for (let i = 0; i < fighters.length; i++) {
    if (fighters[i].hasArc()) return true;
  }
  for (let i = 0; i < droppedWeapons.length; i++) {
    if (droppedWeapons[i].weaponId === ARC_RELIC.WEAPON_ID) return true;
  }
  return false;
}

export function createPickups() {
  return PICKUP_PADS.map((pad, index) => ({
    index,
    ...pad,
    active: true,
    lockedByUnique: false,
    timer: 0,
    phase: Math.random() * Math.PI * 2,
  }));
}

export function updatePickups(pickups, fighters, droppedWeapons, dt, vfx, audio, player, onArcEvent) {
  const arcAlreadyOut = isArcActiveInWorld(fighters, droppedWeapons);

  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    p.phase += dt * 3.4;

    // 1-of-1 UNIQUE ARC RULE:
    // While ANY fighter holds ARC or a dropped ARC is on the ground, freeze the ARC Shrine Pad so a 2nd copy can NEVER spawn!
    if (p.kind === 'weapon' && p.weaponId === ARC_RELIC.WEAPON_ID) {
      if (arcAlreadyOut) {
        p.active = false;
        p.lockedByUnique = true;
        p.timer = COMBAT.PICKUP_RESPAWN_SEC;
        continue;
      } else {
        p.lockedByUnique = false;
      }
    }

    if (!p.active) {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.active = true;
        p.timer = 0;
        vfx.spawnHitSparks(p.x, p.y - 22, -Math.PI * 0.5, '#00e5ff', 10);
        if (p.kind === 'weapon' && p.weaponId === ARC_RELIC.WEAPON_ID && onArcEvent) {
          onArcEvent('spawn', null, p.x, p.y);
        }
      }
      continue;
    }

    // Check collision with alive fighters
    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      if (!f.alive) continue;
      if (Math.abs(f.x - p.x) < 34 && Math.abs(f.y - (p.y - 26)) < 42) {
        let consumed = false;

        if (p.kind === 'health') {
          if (f.hp < COMBAT.MAX_HP) {
            f.hp = Math.min(COMBAT.MAX_HP, f.hp + p.amount);
            consumed = true;
            if (f.isPlayer) vfx.spawnFloatingText(f.x, f.y - 40, `+${p.amount} HP`, '#1eff8e', 16);
          }
        } else if (p.kind === 'armor') {
          if (f.armor < COMBAT.MAX_ARMOR) {
            f.armor = Math.min(COMBAT.MAX_ARMOR, f.armor + p.amount);
            consumed = true;
            if (f.isPlayer) vfx.spawnFloatingText(f.x, f.y - 40, `+${p.amount} ARMOR`, '#00e5ff', 16);
          }
        } else if (p.kind === 'weapon') {
          // Double-guard 1-of-1 ARC uniqueness at exact moment of pickup
          if (p.weaponId === ARC_RELIC.WEAPON_ID && isArcActiveInWorld(fighters, droppedWeapons)) {
            p.active = false;
            p.lockedByUnique = true;
            p.timer = COMBAT.PICKUP_RESPAWN_SEC;
            break;
          }

          const wSpec = WEAPONS[p.weaponId];
          if (!f.unlocked[p.weaponId] || f.ammo[p.weaponId] < wSpec.maxAmmo) {
            const wasNew = !f.unlocked[p.weaponId];
            f.unlocked[p.weaponId] = true;
            f.ammo[p.weaponId] = Math.min(wSpec.maxAmmo, f.ammo[p.weaponId] + wSpec.pickupAmmo);
            if (p.weaponId === ARC_RELIC.WEAPON_ID || (wasNew && p.weaponId > f.weaponId) || (!f.isPlayer && p.weaponId > f.weaponId)) {
              f.weaponId = p.weaponId;
              f.burstQueue = 0;
            }
            consumed = true;
            if (p.weaponId === ARC_RELIC.WEAPON_ID) {
              vfx.spawnLightningArc(p.x, p.y - 90, f.x, f.y);
              if (onArcEvent) onArcEvent('pickup', f, p.x, p.y);
            } else if (f.isPlayer) {
              vfx.spawnFloatingText(f.x, f.y - 44, `${wSpec.code} READY!`, wSpec.color, 17);
            }
          }
        }

        if (consumed) {
          p.active = false;
          p.timer = COMBAT.PICKUP_RESPAWN_SEC;
          if (p.weaponId === ARC_RELIC.WEAPON_ID) p.lockedByUnique = true;
          vfx.spawnHitSparks(p.x, p.y - 24, -Math.PI * 0.5, p.weaponId === 3 ? '#00e5ff' : '#ffd43b', 14);
          if (player) {
            const g = f.isPlayer ? 1 : audio.spatialGain(p.x, p.y, player.x, player.y);
            if (g > 0.15) audio.playPickup(p.kind);
          }
          break;
        }
      }
    }
  }
}

// Spawn Bouncy Physical Dropped ARC Weapon on Carrier Death (with Ring-Out Void Rescue!)
export function spawnDroppedArcWeapon(victim, isRingOut, remainingAmmo, world) {
  const { droppedWeapons, pickups, vfx, onArcEvent } = world;
  if (!droppedWeapons) return;

  // Enforce strict 1-of-1: clear any stale dropped ARC before spawning
  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    if (droppedWeapons[i].weaponId === ARC_RELIC.WEAPON_ID) {
      droppedWeapons.splice(i, 1);
    }
  }

  // Also ensure the ARC Shrine Pad stays deactivated while the dropped weapon is on the map
  for (let i = 0; i < pickups.length; i++) {
    if (pickups[i].kind === 'weapon' && pickups[i].weaponId === ARC_RELIC.WEAPON_ID) {
      pickups[i].active = false;
      pickups[i].lockedByUnique = true;
      pickups[i].timer = COMBAT.PICKUP_RESPAWN_SEC;
    }
  }

  const wSpec = WEAPONS[ARC_RELIC.WEAPON_ID];
  const dropAmmo = Math.min(wSpec.maxAmmo, Math.max(ARC_RELIC.DROP_MIN_AMMO, remainingAmmo || 0));

  // If carrier died by Ring-Out (fell off outer pit or below floor), rescue ARC to Top-Center Arena Sky dropping onto 3F/5F Center!
  const outOfSafeBounds =
    isRingOut || victim.y > ARENA.FLOOR_Y + 40 || victim.x < 245 || victim.x > ARENA.WIDTH - 245;

  const spawnX = outOfSafeBounds ? ARC_RELIC.SHRINE_X : victim.x;
  const spawnY = outOfSafeBounds ? 440 : victim.y - 14;
  const initVx = outOfSafeBounds ? 0 : (Math.random() - 0.5) * 210;
  const initVy = outOfSafeBounds ? 60 : -440;

  droppedWeapons.push({
    weaponId: ARC_RELIC.WEAPON_ID,
    ammo: dropAmmo,
    x: spawnX,
    y: spawnY,
    vx: initVx,
    vy: initVy,
    onGround: false,
    bounces: 0,
    graceTimer: ARC_RELIC.PICKUP_GRACE_SEC,
    phase: 0,
    sparkTimer: 0,
  });

  // Dramatic Electric Discharge Burst at Drop/Respawn Site!
  vfx.spawnHitSparks(spawnX, spawnY, -Math.PI * 0.5, '#00e5ff', 22);
  vfx.spawnLightningArc(spawnX, Math.max(70, spawnY - 130), spawnX, spawnY);
  vfx.shockwaves.push({
    x: spawnX,
    y: spawnY,
    r: 10,
    maxR: 135,
    color: '#00e5ff',
    lineWidth: 6,
    life: 0.28,
    maxLife: 0.28,
  });

  if (onArcEvent) {
    onArcEvent(outOfSafeBounds ? 'return_center' : 'drop', victim, spawnX, spawnY);
  }
}

// Update Bouncy Physical Dropped Weapons (Gravity, Elastic Platform Bounce, Void Auto-Rescue, Lightning Sparks & Fighter Pickup)
export function updateDroppedWeapons(droppedWeapons, fighters, dt, world) {
  if (!droppedWeapons || droppedWeapons.length === 0) return;
  const { vfx, audio, player, onArcEvent } = world;

  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    const dw = droppedWeapons[i];
    dw.phase += dt * 5.2;
    if (dw.graceTimer > 0) dw.graceTimer -= dt;

    // Periodic ambient lightning crackle & sparks so dropped ARC stands out across the whole arena!
    dw.sparkTimer -= dt;
    if (dw.sparkTimer <= 0) {
      dw.sparkTimer = 0.14 + Math.random() * 0.12;
      vfx.spawnHitSparks(dw.x, dw.y - 12, -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4, '#00e5ff', 4);
      if (Math.random() < 0.45) {
        const ang = Math.random() * Math.PI * 2;
        vfx.spawnLightningArc(dw.x, dw.y - 14, dw.x + Math.cos(ang) * 42, dw.y - 14 + Math.sin(ang) * 32);
      }
    }

    // Physics integration & bouncy landing on arena platforms
    if (!dw.onGround) {
      const prevY = dw.y;
      dw.vy = Math.min(PHYSICS.MAX_FALL_SPEED * 0.8, dw.vy + PHYSICS.GRAVITY * 0.82 * dt);
      dw.vx *= Math.max(0, 1 - 1.1 * dt);
      dw.x += dw.vx * dt;
      dw.y += dw.vy * dt;

      // Keep horizontally inside main arena decks so a bounce never slides into outer void pits!
      if (dw.x < 255) {
        dw.x = 255;
        dw.vx = Math.abs(dw.vx) * 0.65;
      } else if (dw.x > ARENA.WIDTH - 255) {
        dw.x = ARENA.WIDTH - 255;
        dw.vx = -Math.abs(dw.vx) * 0.65;
      }

      if (dw.vy >= 0) {
        for (let p = 0; p < PLATFORMS.length; p++) {
          const pl = PLATFORMS[p];
          if (dw.x >= pl.x + 10 && dw.x <= pl.x + pl.w - 10 && prevY <= pl.y + 14 && dw.y >= pl.y) {
            dw.y = pl.y;
            if (dw.vy > 150 && dw.bounces < 3) {
              dw.vy = -dw.vy * 0.48; // Bouncy metallic weapon rebound!
              dw.vx *= 0.72;
              dw.bounces++;
              vfx.spawnHitSparks(dw.x, pl.y, -Math.PI * 0.5, '#00e5ff', 7);
            } else {
              dw.vy = 0;
              dw.vx = 0;
              dw.onGround = true;
            }
            break;
          }
        }
      }

      // Safety Rescue: if dropped weapon ever falls below Floor 1 into void, teleport to Top-Center Shrine Axis!
      if (dw.y > ARENA.FLOOR_Y + 90) {
        dw.x = ARC_RELIC.SHRINE_X;
        dw.y = 440;
        dw.vx = 0;
        dw.vy = 50;
        dw.bounces = 0;
        dw.onGround = false;
        vfx.spawnLightningArc(dw.x, 120, dw.x, dw.y);
        if (onArcEvent) onArcEvent('return_center', null, dw.x, dw.y);
      }
    }

    // Check Fighter Pickup Collision
    if (dw.graceTimer <= 0) {
      for (let j = 0; j < fighters.length; j++) {
        const f = fighters[j];
        if (!f.alive) continue;
        if (Math.abs(f.x - dw.x) < 42 && Math.abs(f.y - (dw.y - 22)) < 48) {
          const wSpec = WEAPONS[dw.weaponId];
          f.unlocked[dw.weaponId] = true;
          f.ammo[dw.weaponId] = Math.min(wSpec.maxAmmo, dw.ammo);
          f.weaponId = dw.weaponId; // Auto-equip contested ARC immediately!
          f.burstQueue = 0;

          vfx.spawnHitSparks(dw.x, dw.y - 20, -Math.PI * 0.5, '#00e5ff', 18);
          vfx.spawnLightningArc(dw.x, Math.max(80, dw.y - 120), f.x, f.y - 10);
          if (player) {
            const g = f.isPlayer ? 1 : audio.spatialGain(dw.x, dw.y, player.x, player.y);
            if (g > 0.1) audio.playPickup('weapon');
          }
          if (onArcEvent) onArcEvent('pickup', f, dw.x, dw.y);

          droppedWeapons.splice(i, 1);
          break;
        }
      }
    }
  }
}

// Safe bounded O(1) angle difference [-PI, PI] (eliminates while-loop hang on NaN/Infinity!)
function normalizeAngleDiff(targetAngle, currentAngle) {
  if (!Number.isFinite(targetAngle) || !Number.isFinite(currentAngle)) return 0;
  const raw = (targetAngle - currentAngle) % (Math.PI * 2);
  if (raw > Math.PI) return raw - Math.PI * 2;
  if (raw < -Math.PI) return raw + Math.PI * 2;
  return raw;
}

function sanitizeFighterState(fighter, fighters) {
  if (!Number.isFinite(fighter.x) || !Number.isFinite(fighter.y)) {
    fighter.spawn(fighters);
  }
  if (!Number.isFinite(fighter.vx)) fighter.vx = 0;
  if (!Number.isFinite(fighter.vy)) fighter.vy = 0;
  if (!Number.isFinite(fighter.aimAngle)) fighter.aimAngle = 0;
  if (!Number.isFinite(fighter.fuel)) fighter.fuel = PHYSICS.MAX_FUEL;
}

// Segment-vs-AABB Line-of-Sight check against arena platforms so aim-assist only locks onto unobstructed enemies!
export function hasClearLineOfSight(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 16) return true;

  const steps = Math.max(4, Math.ceil(dist / 24));
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;

    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      // Check against platform body (solid decks + thick platform girders block direct line of fire)
      if (px >= pl.x && px <= pl.x + pl.w && py >= pl.y && py <= pl.y + pl.h) {
        return false;
      }
    }
  }
  return true;
}

// Player Close-to-Mid Range Auto-Aim (Aim Assist)
// - Auto-detects nearest enemy within range that has clear Line of Sight
// - Multi-Rocket (Bazooka, weaponId === 2) preserves manual aim priority so ground Rocket Jumps are never hijacked!
function applyPlayerAimAssist(player, rawAimAngle, usingTouchAim, fighters) {
  player.lockOnTargetId = null;

  const wSpec = WEAPONS[player.weaponId];
  // Rocket Launcher keeps manual aim priority!
  if (AIM_ASSIST.ROCKET_MANUAL_PRIORITY && wSpec && wSpec.type === 'rocket') {
    return rawAimAngle;
  }

  const originX = player.x;
  const originY = player.y - 6;
  const maxRange =
    wSpec && wSpec.type === 'lightning'
      ? Math.min(AIM_ASSIST.MAX_RANGE, wSpec.range)
      : AIM_ASSIST.MAX_RANGE;
  const maxCone = usingTouchAim ? AIM_ASSIST.TOUCH_MAX_CONE_RAD : AIM_ASSIST.MOUSE_MAX_CONE_RAD;

  let bestEnemy = null;
  let bestDist = maxRange;

  // Pass 1: Nearest unobstructed enemy within directional cone (or 360° ultra-close 190px self-defense bubble on touch!)
  for (let i = 0; i < fighters.length; i++) {
    const enemy = fighters[i];
    if (!enemy.alive || enemy.id === player.id) continue;

    const ex = enemy.x;
    const ey = enemy.y - 6;
    const dist = Math.hypot(ex - originX, ey - originY);
    if (dist > maxRange || dist < 4) continue;

    const angleToEnemy = Math.atan2(ey - originY, ex - originX);
    const angleDiff = Math.abs(normalizeAngleDiff(angleToEnemy, rawAimAngle));
    const inCloseTouchBubble = usingTouchAim && dist < 210;

    if (angleDiff <= maxCone || inCloseTouchBubble) {
      if (dist < bestDist && hasClearLineOfSight(originX, originY, ex, ey)) {
        bestDist = dist;
        bestEnemy = enemy;
      }
    }
  }

  if (!bestEnemy) {
    return rawAimAngle;
  }

  player.lockOnTargetId = bestEnemy.id;

  // Subtle velocity lead for projectile weapons so close-mid shots connect crisply
  const projSpeed = wSpec && wSpec.speed ? wSpec.speed : 0;
  const leadT = projSpeed > 0 ? Math.min(0.16, (bestDist / projSpeed) * 0.45) : 0;
  const targetX = bestEnemy.x + bestEnemy.vx * leadT;
  const targetY = bestEnemy.y - 6 + bestEnemy.vy * leadT * 0.35;

  return Math.atan2(targetY - originY, targetX - originX);
}

// Core Fighter Movement, Booster / Retro-Thrust, Zero-Fall-Damage Landing & Weapon Firing
export function updateFighterPhysics(fighter, ctrl, dt, world) {
  const { vfx, audio, camera, player, onKill, projectiles, fighters } = world;
  if (!Number.isFinite(dt) || dt <= 0) return;

  sanitizeFighterState(fighter, fighters);

  if (!fighter.alive) {
    fighter.lockOnTargetId = null;
    fighter.respawnTimer -= dt;
    if (fighter.respawnTimer <= 0) {
      fighter.spawn(fighters);
      vfx.spawnHitSparks(fighter.x, fighter.y, -Math.PI * 0.5, fighter.color, 16);
    }
    return;
  }

  // Record timestamped position history (last ~0.65s) so Bots track fast/boosting targets with 0.25~0.4s human delay!
  const nowSec = world.matchTime || performance.now() * 0.001;
  fighter.posHistory.push({ t: nowSec, x: fighter.x, y: fighter.y });
  while (fighter.posHistory.length > 2 && nowSec - fighter.posHistory[0].t > 0.65) {
    fighter.posHistory.shift();
  }

  // Cooldowns
  if (fighter.fireCooldown > 0) fighter.fireCooldown -= dt;
  if (fighter.boostDashCooldown > 0) fighter.boostDashCooldown -= dt;
  if (fighter.highJumpCooldown > 0) fighter.highJumpCooldown -= dt;
  if (fighter.hitFlashTimer > 0) fighter.hitFlashTimer -= dt;
  if (fighter.dropThroughTimer > 0) fighter.dropThroughTimer -= dt;
  if (fighter.lastHitTimer > 0) {
    fighter.lastHitTimer -= dt;
    if (fighter.lastHitTimer <= 0) {
      fighter.lastAttackerId = null;
      fighter.lastAttackWeapon = null;
    }
  }

  // Aim & Facing (Player gets smart LOS close/mid-range Aim Assist except on Rocket Launcher!)
  let nextAim = Number.isFinite(ctrl.aimAngle) ? ctrl.aimAngle : fighter.aimAngle;
  if (fighter.isPlayer) {
    nextAim = applyPlayerAimAssist(fighter, nextAim, Boolean(ctrl.usingTouchAim), fighters);
  }
  if (Number.isFinite(nextAim)) {
    fighter.aimAngle = nextAim;
  }
  fighter.facing = Math.cos(fighter.aimAngle) >= 0 ? 1 : -1;

  // Horizontal Acceleration (scaled for bots by selected difficulty preset)
  const diffCfg = world.difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];
  const speedCap = fighter.isPlayer
    ? PHYSICS.MAX_RUN_SPEED
    : PHYSICS.MAX_RUN_SPEED * (diffCfg.moveSpeedMult || 1.0);
  const accel = fighter.onGround ? PHYSICS.MOVE_ACCEL : PHYSICS.AIR_ACCEL;
  if (Math.abs(ctrl.moveX) > 0.08) {
    const desiredVx = ctrl.moveX * speedCap;
    // Preserve high knockback / dash speeds when moving in same direction
    if (Math.sign(desiredVx) !== Math.sign(fighter.vx) || Math.abs(fighter.vx) < Math.abs(desiredVx)) {
      fighter.vx += ctrl.moveX * accel * dt;
      if (Math.abs(fighter.vx) > speedCap && fighter.onGround) {
        fighter.vx = Math.sign(fighter.vx) * Math.max(speedCap, Math.abs(fighter.vx) * 0.92);
      }
    }
  } else if (fighter.onGround) {
    fighter.vx *= Math.max(0, 1 - PHYSICS.GROUND_FRICTION * dt);
    if (Math.abs(fighter.vx) < 8) fighter.vx = 0;
  } else {
    fighter.vx *= Math.max(0, 1 - PHYSICS.AIR_DRAG * dt);
  }

  // Drop through semi-solid platforms
  if (ctrl.dropDown && fighter.onGround && fighter.currentPlatform && !fighter.currentPlatform.solid) {
    fighter.dropThroughTimer = 0.22;
    fighter.onGround = false;
    fighter.y += 6;
  }

  // Standard Jump
  if (ctrl.jumpPressed && fighter.onGround) {
    fighter.vy = PHYSICS.JUMP_VEL;
    fighter.onGround = false;
    vfx.spawnHitSparks(fighter.x, fighter.y + fighter.h * 0.5, -Math.PI * 0.5, '#cbd5e1', 5);
  }

  // High Jump (Escapes straight up 2~3 tiers!)
  if (
    ctrl.highJumpPressed &&
    fighter.highJumpCooldown <= 0 &&
    fighter.fuel >= PHYSICS.HIGH_JUMP_FUEL_COST
  ) {
    fighter.vy = PHYSICS.HIGH_JUMP_VEL;
    fighter.onGround = false;
    fighter.fuel -= PHYSICS.HIGH_JUMP_FUEL_COST;
    fighter.highJumpCooldown = PHYSICS.HIGH_JUMP_COOLDOWN;

    vfx.spawnBoosterFlame(fighter.x, fighter.y + fighter.h * 0.5, 0, 1, false);
    const gain = fighter.isPlayer ? 1 : audio.spatialGain(fighter.x, fighter.y, player.x, player.y);
    audio.playBooster(false, gain);
    if (fighter.isPlayer) camera.addShake(5.5);
  }

  // Directional Dash OR Retro-Thrust Braking!
  fighter.isRetroThrusting = false;
  const isFallingFast = !fighter.onGround && fighter.vy > 260;

  if (ctrl.boostHeld && isFallingFast && fighter.fuel > 1) {
    // RETRO-THRUST LANDING BRAKE (Critical Fall-Death Counter!)
    fighter.isRetroThrusting = true;
    fighter.vy -= PHYSICS.RETRO_UP_ACCEL * dt;
    // Slight horizontal steering assist during retro burn
    fighter.vx += ctrl.moveX * 900 * dt;
    fighter.fuel = Math.max(0, fighter.fuel - PHYSICS.RETRO_FUEL_PER_SEC * dt);

    vfx.spawnBoosterFlame(fighter.x, fighter.y + fighter.h * 0.48, -ctrl.moveX * 0.25, 1, true);
    const gain = fighter.isPlayer ? 1 : audio.spatialGain(fighter.x, fighter.y, player.x, player.y);
    audio.playBooster(true, gain);
  } else if (
    ctrl.boostPressed &&
    fighter.boostDashCooldown <= 0 &&
    fighter.fuel >= PHYSICS.BOOST_DASH_COST
  ) {
    // Forward / Directional Combat Booster Dash (or instant upward emergency save kick!)
    fighter.fuel -= PHYSICS.BOOST_DASH_COST;
    fighter.boostDashCooldown = PHYSICS.BOOST_DASH_COOLDOWN;

    let dirX = Math.abs(ctrl.moveX) > 0.15 ? Math.sign(ctrl.moveX) : fighter.facing;
    let dirY = -0.18;
    if (!fighter.onGround && fighter.vy > 180) {
      // Mid-air boost tap also cuts downward momentum immediately
      fighter.vy = Math.min(fighter.vy * 0.25, -220);
      dirY = -0.65;
    } else {
      fighter.vy = Math.min(fighter.vy, -190);
    }

    fighter.vx = dirX * PHYSICS.BOOST_DASH_IMPULSE;
    fighter.onGround = false;

    vfx.spawnBoosterFlame(fighter.x, fighter.y, -dirX, -dirY, false);
    const gain = fighter.isPlayer ? 1 : audio.spatialGain(fighter.x, fighter.y, player.x, player.y);
    audio.playBooster(false, gain);
    if (fighter.isPlayer) camera.addShake(4.5);
  }

  // Fuel Regeneration when not actively retro-burning
  if (!fighter.isRetroThrusting && fighter.boostDashCooldown <= 0.05) {
    const regen = fighter.onGround ? PHYSICS.FUEL_REGEN_GROUND : PHYSICS.FUEL_REGEN_AIR;
    fighter.fuel = Math.min(PHYSICS.MAX_FUEL, fighter.fuel + regen * dt);
  }

  // Gravity
  fighter.vy = Math.min(PHYSICS.MAX_FALL_SPEED, fighter.vy + PHYSICS.GRAVITY * dt);

  // Fast Descent Speed-Line & Landing Zone Indicator (Visual cool factor only — ZERO fall damage!)
  if (!fighter.onGround && fighter.vy >= PHYSICS.WARN_FALL_SPEED) {
    fighter.fallWarningActive = true;
    fighter.fallDangerRatio = Math.min(
      1.0,
      (fighter.vy - PHYSICS.WARN_FALL_SPEED) / (PHYSICS.LETHAL_FALL_SPEED - PHYSICS.WARN_FALL_SPEED)
    );
    fighter.predictedImpactY = fighter.computeGroundImpactY();
  } else {
    fighter.fallWarningActive = false;
    fighter.fallDangerRatio = 0;
    fighter.predictedImpactY = null;
  }

  // Integrate Position & Resolve Platform Landing (Zero Fall Damage!)
  const prevFootY = fighter.y + fighter.h * 0.5;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;

  // Arena Side Walls (high walls keep horizontal range inside 60..2740, while Floor 1 gaps at <240 and >2560 allow ring-outs!)
  if (fighter.x < 45) {
    fighter.x = 45;
    fighter.vx = Math.abs(fighter.vx) * 0.4;
  } else if (fighter.x > ARENA.WIDTH - 45) {
    fighter.x = ARENA.WIDTH - 45;
    fighter.vx = -Math.abs(fighter.vx) * 0.4;
  }

  if (fighter.y < 80) {
    fighter.y = 80;
    if (fighter.vy < 0) fighter.vy = 0;
  }

  // Platform One-Way / Solid Top Landing Check
  const newFootY = fighter.y + fighter.h * 0.5;
  fighter.onGround = false;
  fighter.currentPlatform = null;

  if (fighter.vy >= 0) {
    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      if (!pl.solid && fighter.dropThroughTimer > 0) continue;

      const withinX = fighter.x + fighter.w * 0.42 >= pl.x && fighter.x - fighter.w * 0.42 <= pl.x + pl.w;
      if (withinX && prevFootY <= pl.y + Math.max(12, pl.h * 0.5) && newFootY >= pl.y) {
        const impactSpeed = fighter.vy;
        fighter.y = pl.y - fighter.h * 0.5;
        fighter.vy = 0;
        fighter.onGround = true;
        fighter.currentPlatform = pl;
        fighter.ai.fallDecisionMade = false;

        // Zero Fall Damage! High-speed drops trigger a satisfying Heavy Mech Touchdown Shockwave instead!
        if (impactSpeed >= PHYSICS.WARN_FALL_SPEED) {
          const isSuperDrop = impactSpeed >= PHYSICS.LETHAL_FALL_SPEED;
          vfx.spawnHitSparks(fighter.x, pl.y, -Math.PI * 0.5, isSuperDrop ? '#00e5ff' : '#cbd5e1', isSuperDrop ? 16 : 9);
          vfx.shockwaves.push({
            x: fighter.x,
            y: pl.y,
            r: 8,
            maxR: isSuperDrop ? 105 : 65,
            color: '#00e5ff',
            lineWidth: isSuperDrop ? 5 : 3.5,
            life: 0.2,
            maxLife: 0.2,
          });
          if (fighter.isPlayer) {
            camera.addShake(isSuperDrop ? 6.5 : 3.5);
          }
        }
        break;
      }
    }
  }

  // Ring-Out Void Pit Death (Knocked off the outer edges of Floor 1)
  if (fighter.y > ARENA.VOID_LIMIT_Y) {
    vfx.spawnExplosion(fighter.x, ARENA.VOID_LIMIT_Y - 40, 180, '#ff2a54', false);
    const gain = fighter.isPlayer ? 1 : audio.spatialGain(fighter.x, fighter.y, player.x, player.y);
    audio.playFallDeathCrash(gain);
    if (fighter.isPlayer) camera.addShake(20);
    killFighter(fighter, fighter.lastAttackerId, 'RING OUT', world);
    return;
  }

  // Handle Multi-Rocket queued burst shots
  if (fighter.burstQueue > 0) {
    fighter.burstTimer -= dt;
    if (fighter.burstTimer <= 0) {
      fighter.burstQueue--;
      fighter.burstTimer = 0.095;
      spawnWeaponShot(fighter, WEAPONS[2], world, true);
    }
  }

  // Primary Weapon Trigger
  if (ctrl.firing && fighter.fireCooldown <= 0 && fighter.burstQueue <= 0) {
    const usedId = fighter.weaponId;
    const wSpec = WEAPONS[usedId];
    if (!wSpec.infinite && fighter.ammo[usedId] <= 0) {
      if (wSpec.uniqueRelic) fighter.unlocked[usedId] = false;
      fighter.cycleWeapon(-1);
    } else {
      const rateMult = fighter.isPlayer ? 1.0 : diffCfg.fireRateMult || 1.0;
      fighter.fireCooldown = wSpec.fireInterval * rateMult;
      if (!wSpec.infinite) {
        fighter.ammo[usedId]--;
      }

      if (wSpec.type === 'rocket') {
        // Multi-Rocket fires 3-round rapid volley!
        spawnWeaponShot(fighter, wSpec, world, false);
        fighter.burstQueue = (wSpec.burstCount || 3) - 1;
        fighter.burstTimer = 0.095;
      } else {
        spawnWeaponShot(fighter, wSpec, world, false);
      }

      // Auto fallback if out of ammo (relinquish 1-of-1 Unique ARC lock so Shrine can respawn!)
      if (!wSpec.infinite && fighter.ammo[usedId] <= 0) {
        if (wSpec.uniqueRelic) {
          fighter.unlocked[usedId] = false;
          if (world.onArcEvent) world.onArcEvent('depleted', fighter, fighter.x, fighter.y);
        }
        fighter.cycleWeapon(-1);
      }
    }
  }
}

function spawnWeaponShot(shooter, wSpec, world, isBurstFollowup) {
  const { projectiles, fighters, vfx, audio, camera, player } = world;
  const diffCfg = world.difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];

  // Bots apply a humanized ±10° (or preset fireSpreadDeg) random angular error on every shot!
  const botErrorMaxRad = shooter.isPlayer
    ? 0
    : ((diffCfg.fireSpreadDeg ?? 10.5) * Math.PI) / 180;
  const botShotError = shooter.isPlayer
    ? 0
    : (Math.random() * 2 - 1) * botErrorMaxRad;

  const baseShotAngle = shooter.aimAngle + botShotError;
  const muzzleDist = 28;
  const mx = shooter.x + Math.cos(shooter.aimAngle) * muzzleDist;
  const my = shooter.y - 6 + Math.sin(shooter.aimAngle) * muzzleDist;

  // Recoil impulse (shooting downward gives slight air hang / boost)
  const recoilFactor = isBurstFollowup ? 0.55 : 1.0;
  shooter.vx -= Math.cos(baseShotAngle) * wSpec.recoil * recoilFactor;
  shooter.vy -= Math.sin(baseShotAngle) * wSpec.recoil * 0.72 * recoilFactor;

  // Sound & Camera Shake
  const gain = shooter.isPlayer ? 1 : audio.spatialGain(mx, my, player.x, player.y);
  audio.playWeaponFire(wSpec.id, gain);
  if (shooter.isPlayer) {
    camera.addShake(wSpec.shake * recoilFactor);
  }

  // Muzzle Flash & Ejected Shell Casing
  vfx.spawnMuzzleFlash(mx, my, baseShotAngle, wSpec.color, wSpec.id === 1 ? 1.45 : 1.0);
  if (wSpec.shellCasing) {
    vfx.spawnShellCasing(shooter.x - shooter.facing * 6, shooter.y - 10, shooter.facing, wSpec.id === 1);
  }

  if (wSpec.type === 'lightning') {
    // Instant Arc Lightning Beam (uses baseShotAngle so bots also suffer ±10° dispersion and can't auto-snap!)
    fireArcLightning(shooter, mx, my, baseShotAngle, wSpec, world);
    return;
  }

  const count = wSpec.pellets || 1;
  for (let i = 0; i < count; i++) {
    const spreadOffset = (Math.random() - 0.5) * wSpec.spread;
    const angle = baseShotAngle + spreadOffset;
    const speedJitter = wSpec.type === 'shotgun' ? 0.88 + Math.random() * 0.24 : 1.0;
    const spd = wSpec.speed * speedJitter;

    projectiles.push({
      ownerId: shooter.id,
      weaponId: wSpec.id,
      type: wSpec.type,
      x: mx,
      y: my,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      angle,
      speed: spd,
      damage: wSpec.damage,
      knockback: wSpec.knockback,
      splashRadius: wSpec.splashRadius || 0,
      turnRate: wSpec.turnRate || 0,
      hitStop: wSpec.hitStop || 0,
      shake: wSpec.shake || 0,
      color: wSpec.color,
      life: wSpec.life || (wSpec.type === 'nova' ? 3.8 : 2.2),
    });
  }
}

function fireArcLightning(shooter, mx, my, shotAngle, wSpec, world) {
  const { fighters, vfx } = world;
  const maxRange = wSpec.range;
  const dirX = Math.cos(shotAngle);
  const dirY = Math.sin(shotAngle);
  // Player enjoys generous arc lock cone; Bots must actually intersect their dispersed ray!
  const minDot = shooter.isPlayer ? 0.86 : 0.985;

  let hitTarget = null;
  let bestScore = Infinity;

  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (!f.alive || f.id === shooter.id) continue;
    const dx = f.x - mx;
    const dy = f.y - my;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRange || dist < 1) continue;
    const dot = (dx * dirX + dy * dirY) / dist;
    if (dot > minDot) {
      const perp = Math.abs(dx * -dirY + dy * dirX);
      const score = dist + perp * 2.2;
      if (score < bestScore) {
        bestScore = score;
        hitTarget = f;
      }
    }
  }

  let endX = mx + dirX * maxRange;
  let endY = my + dirY * maxRange;

  // Clip against solid platforms if no closer fighter
  for (let step = 40; step <= maxRange; step += 32) {
    const tx = mx + dirX * step;
    const ty = my + dirY * step;
    if (hitTarget && step >= Math.hypot(hitTarget.x - mx, hitTarget.y - my)) {
      endX = hitTarget.x;
      endY = hitTarget.y - 4;
      break;
    }
    let blocked = false;
    for (let j = 0; j < PLATFORMS.length; j++) {
      const pl = PLATFORMS[j];
      if (pl.solid && tx >= pl.x && tx <= pl.x + pl.w && ty >= pl.y && ty <= pl.y + pl.h) {
        endX = tx;
        endY = ty;
        hitTarget = null;
        blocked = true;
        break;
      }
    }
    if (blocked) break;
  }

  if (hitTarget) {
    endX = hitTarget.x;
    endY = hitTarget.y - 4;
    hitTarget.vx += dirX * wSpec.knockback;
    hitTarget.vy += dirY * wSpec.knockback * 0.5 - 35;
    vfx.spawnHitSparks(endX, endY, shooter.aimAngle + Math.PI, '#00e5ff', 5);
    applyDamage(hitTarget, wSpec.damage, shooter.id, wSpec.code, world);
  } else {
    vfx.spawnHitSparks(endX, endY, shooter.aimAngle + Math.PI, '#00e5ff', 2);
  }

  vfx.spawnLightningArc(mx, my, endX, endY);
}

export function updateProjectiles(projectiles, fighters, dt, world) {
  const { vfx, audio, camera, player } = world;

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.life <= 0) {
      if (p.splashRadius > 0) {
        explodeProjectile(p, fighters, world);
      }
      projectiles.splice(i, 1);
      continue;
    }

    // Homing Nova tracking nearest living enemy!
    if (p.type === 'nova') {
      let nearest = null;
      let nearestDist = 1150;
      for (let j = 0; j < fighters.length; j++) {
        const f = fighters[j];
        if (!f.alive || f.id === p.ownerId) continue;
        const d = Math.hypot(f.x - p.x, f.y - p.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = f;
        }
      }
      if (nearest) {
        const targetAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        const diff = normalizeAngleDiff(targetAngle, p.angle);
        const maxTurn = p.turnRate * dt;
        p.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
        p.vx = Math.cos(p.angle) * p.speed;
        p.vy = Math.sin(p.angle) * p.speed;
      }
    }

    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx) || !Number.isFinite(p.vy)) {
      projectiles.splice(i, 1);
      continue;
    }

    // Trail particles for Rocket & Homing Nova
    if (p.type === 'rocket' || p.type === 'nova') {
      if (Math.random() < 0.75) {
        vfx.particles.push({
          x: p.x - Math.cos(p.angle) * 10,
          y: p.y - Math.sin(p.angle) * 10,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45,
          size: p.type === 'nova' ? 7 : 5,
          color: p.type === 'nova' ? '#ffd43b' : '#ff7b25',
          gravity: -40,
          drag: 3,
          life: 0.18,
          maxLife: 0.18,
          shape: 'circle',
        });
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Arena Bounds check
    if (p.x < 20 || p.x > ARENA.WIDTH - 20 || p.y < 30 || p.y > ARENA.VOID_LIMIT_Y) {
      if (p.splashRadius > 0) explodeProjectile(p, fighters, world);
      projectiles.splice(i, 1);
      continue;
    }

    // Platform Collision (Explosives collide with all platform tops/solids so players can Rocket Jump on any floor!)
    let hitPlat = false;
    for (let j = 0; j < PLATFORMS.length; j++) {
      const pl = PLATFORMS[j];
      if (p.x >= pl.x && p.x <= pl.x + pl.w && p.y >= pl.y && p.y <= pl.y + pl.h) {
        if (pl.solid || p.splashRadius > 0 || p.vy > 0) {
          hitPlat = true;
          break;
        }
      }
    }

    if (hitPlat) {
      if (p.splashRadius > 0) {
        explodeProjectile(p, fighters, world);
      } else {
        vfx.spawnHitSparks(p.x, p.y, p.angle + Math.PI, p.color, 5);
      }
      projectiles.splice(i, 1);
      continue;
    }

    // Fighter Direct Hit Check
    let hitEnemy = null;
    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      if (!f.alive || f.id === p.ownerId) continue;
      if (Math.abs(p.x - f.x) <= f.w * 0.62 && Math.abs(p.y - f.y) <= f.h * 0.58) {
        hitEnemy = f;
        break;
      }
    }

    if (hitEnemy) {
      if (p.splashRadius > 0) {
        // Direct hit bonus + Splash explosion + Mandatory Hit Stop (0.03~0.05s)
        world.triggerHitStop(p.hitStop);
        explodeProjectile(p, fighters, world, hitEnemy);
      } else {
        const dirX = Math.cos(p.angle);
        const dirY = Math.sin(p.angle);
        hitEnemy.vx += dirX * p.knockback;
        hitEnemy.vy += dirY * p.knockback * 0.55 - 65;
        vfx.spawnHitSparks(p.x, p.y, p.angle + Math.PI, p.color, p.type === 'shotgun' ? 7 : 5);

        if (p.hitStop > 0 && (p.ownerId === player.id || hitEnemy.isPlayer)) {
          world.triggerHitStop(p.hitStop);
        }
        applyDamage(hitEnemy, p.damage, p.ownerId, WEAPONS[p.weaponId].code, world);
      }
      projectiles.splice(i, 1);
    }
  }
}

function explodeProjectile(p, fighters, world, directHitTarget = null) {
  const { vfx, audio, camera, player } = world;
  const isNova = p.type === 'nova';
  vfx.spawnExplosion(p.x, p.y, p.splashRadius, p.color, isNova);

  const gain = audio.spatialGain(p.x, p.y, player.x, player.y);
  audio.playExplosion(isNova ? 1.55 : 1.0, Math.max(p.ownerId === player.id ? 0.65 : 0, gain));
  camera.addShake(p.shake * Math.max(p.ownerId === player.id ? 0.75 : 0, gain));

  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (!f.alive) continue;
    const dx = f.x - p.x;
    const dy = f.y - 6 - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > p.splashRadius) continue;

    const falloff = directHitTarget && f.id === directHitTarget.id ? 1.0 : Math.max(0.22, 1 - dist / p.splashRadius);
    const nx = dist > 1 ? dx / dist : 0;
    const ny = dist > 1 ? dy / dist : -1;

    // Rocket Jump Friendly Self-Damage Reduction (Quake 3 style!)
    const isSelf = f.id === p.ownerId;
    const kbForce = p.knockback * falloff * (isSelf ? 1.18 : 1.0);
    f.vx += nx * kbForce;
    f.vy += ny * kbForce - (isSelf ? 140 : 90);
    f.onGround = false;

    const rawDmg = Math.round(p.damage * falloff * (isSelf ? 0.32 : 1.0));
    if (rawDmg > 0) {
      applyDamage(f, rawDmg, isSelf ? f.lastAttackerId : p.ownerId, WEAPONS[p.weaponId].code, world);
    }
  }
}

export function applyDamage(victim, amount, attackerId, weaponLabel, world) {
  if (!victim.alive || amount <= 0) return;

  // Scale incoming bot damage against the human player according to selected difficulty!
  const diffCfg = world.difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];
  let finalAmount = amount;
  if (victim.isPlayer && attackerId !== null && attackerId !== undefined && attackerId !== victim.id) {
    finalAmount = Math.max(1, Math.round(amount * (diffCfg.botDamageToPlayerMult || 1.0)));
  }

  victim.hitFlashTimer = 0.095;
  if (attackerId !== null && attackerId !== undefined && attackerId !== victim.id) {
    victim.lastAttackerId = attackerId;
    victim.lastAttackWeapon = weaponLabel;
    victim.lastHitTimer = 4.5; // Credit ring-out / fall kills within 4.5s!
  }

  // Quake 3 Armor Absorption (66% absorbed by armor, 34% goes to HP)
  let absorbed = 0;
  if (victim.armor > 0) {
    absorbed = Math.min(victim.armor, Math.ceil(finalAmount * COMBAT.ARMOR_ABSORB_RATIO));
    victim.armor -= absorbed;
  }
  const hpDmg = Math.max(1, finalAmount - absorbed);
  victim.hp -= hpDmg;

  if (attackerId === world.player.id && !victim.isPlayer) {
    world.audio.playHitConfirm(victim.hp <= 0);
    world.vfx.spawnFloatingText(
      victim.x + (Math.random() - 0.5) * 18,
      victim.y - 34,
      `-${finalAmount}`,
      victim.hp <= 0 ? '#ff2a54' : '#ffd43b',
      victim.hp <= 0 ? 19 : 14
    );
  }

  if (victim.hp <= 0) {
    world.vfx.spawnExplosion(victim.x, victim.y, 115, victim.color, false);
    killFighter(victim, attackerId, weaponLabel, world);
  }
}

export function killFighter(victim, killerId, methodLabel, world) {
  if (!victim.alive) return;

  // Check if victim was carrying the 1-of-1 Unique ARC Lightning BEFORE marking dead!
  const wasCarryingArc = Boolean(
    victim.unlocked[ARC_RELIC.WEAPON_ID] && victim.ammo[ARC_RELIC.WEAPON_ID] > 0
  );
  const arcRemainingAmmo = victim.ammo[ARC_RELIC.WEAPON_ID];
  victim.unlocked[ARC_RELIC.WEAPON_ID] = false;
  victim.ammo[ARC_RELIC.WEAPON_ID] = 0;

  victim.alive = false;
  victim.hp = 0;
  victim.respawnTimer = COMBAT.FIGHTER_RESPAWN_SEC;
  victim.deaths++;
  victim.streak = 0;

  // Shatter gladiator exo-suit armor fragments in all directions!
  if (world.vfx && world.vfx.spawnArmorShatter) {
    const shatterY = Math.min(victim.y, ARENA.VOID_LIMIT_Y - 50);
    world.vfx.spawnArmorShatter(victim.x, shatterY, victim.color, victim.visor);
  }

  let killer = null;
  if (killerId !== null && killerId !== undefined && killerId !== victim.id) {
    killer = world.fighters.find((f) => f.id === killerId) || null;
  }

  const isRingOut = Boolean(methodLabel && methodLabel.includes('RING'));
  if (killer) {
    killer.frags++;
    killer.streak++;
    if (isRingOut) {
      killer.ringOutKills++;
    }
  } else {
    victim.frags = Math.max(0, victim.frags - 1);
  }

  world.onKill(killer, victim, methodLabel);

  // Drop the glowing contested ARC Lightning on death (or auto-rescue to Top-Center if Ring-Out!)
  if (wasCarryingArc) {
    spawnDroppedArcWeapon(victim, isRingOut, arcRemainingAmmo, world);
  }
}

// ============================================================================
// Quake 3 Style Free-For-All (FFA) Bot AI (Difficulty-Scaled + High-Priority ARC Scramble!)
// ============================================================================
export function computeBotControl(
  bot,
  fighters,
  pickups,
  dt,
  difficulty = DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY],
  droppedWeapons = []
) {
  const diffCfg = difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];
  const ctrl = {
    moveX: 0,
    jumpPressed: false,
    highJumpPressed: false,
    boostPressed: false,
    boostHeld: false,
    dropDown: false,
    firing: false,
    aimAngle: bot.aimAngle,
  };

  if (!bot.alive) return ctrl;

  bot.ai.thinkTimer -= dt;
  bot.ai.strafeTimer -= dt;

  if (bot.ai.strafeTimer <= 0) {
    bot.ai.strafeDir = Math.random() > 0.5 ? 1 : -1;
    bot.ai.strafeTimer = 0.75 + Math.random() * 1.25;
    bot.ai.triggerResting = Math.random() < (diffCfg.burstRestChance || 0);
  }

  // 1. Find nearest living opponent (Bots slightly prioritize hunting the ARC Carrier Bounty too!)
  let bestEnemy = null;
  let bestEnemyDist = Infinity;
  let bestEnemyScore = Infinity;
  for (let i = 0; i < fighters.length; i++) {
    const other = fighters[i];
    if (!other.alive || other.id === bot.id) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);
    // Hunting bonus against whoever holds the glowing ARC Lightning!
    const bountyWeight = other.hasArc() ? d * 0.72 : d;
    if (bountyWeight < bestEnemyScore) {
      bestEnemyScore = bountyWeight;
      bestEnemyDist = d;
      bestEnemy = other;
    }
  }

  // 2. Evaluate Pickup Desire + HIGH-PRIORITY CONTESTED ARC SCRAMBLE!
  let desiredPickup = null;
  let chasingContestedArc = false;
  const needsHealth = bot.hp < 95;
  const criticalHealth = bot.hp < 55;
  const onlyBasicGun = bot.weaponId === 0 && Math.random() < (diffCfg.highJumpGreed || 0.7);

  // Check if a Dropped ARC is lying on the arena floor right now!
  if (!bot.hasArc() && !criticalHealth && droppedWeapons && droppedWeapons.length > 0) {
    for (let i = 0; i < droppedWeapons.length; i++) {
      const dw = droppedWeapons[i];
      if (dw.weaponId === ARC_RELIC.WEAPON_ID) {
        const distToArc = Math.hypot(dw.x - bot.x, dw.y - bot.y);
        // Nearby bots within 1350px drop everything to scramble for the fallen ARC!
        if (distToArc < 1350) {
          desiredPickup = dw;
          chasingContestedArc = true;
          break;
        }
      }
    }
  }

  if (!chasingContestedArc && (needsHealth || onlyBasicGun || bestEnemyDist > 760 || !bot.hasArc())) {
    let bestPadScore = Infinity;
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      if (!p.active) continue;

      const isUniqueArcPad = p.kind === 'weapon' && p.weaponId === ARC_RELIC.WEAPON_ID;
      if (!isUniqueArcPad) {
        if (needsHealth && p.kind !== 'health' && p.kind !== 'armor') continue;
        if (!needsHealth && !onlyBasicGun && bestEnemyDist <= 760) continue;
        if (!needsHealth && onlyBasicGun && p.kind !== 'weapon') continue;
      } else if (criticalHealth) {
        continue;
      }

      const d = Math.hypot(p.x - bot.x, p.y - bot.y);
      const tierBonus = isUniqueArcPad
        ? ARC_RELIC.BOT_UTILITY_BONUS
        : p.kind === 'weapon'
        ? p.weaponId * 110 * (diffCfg.highJumpGreed || 0.7)
        : 0;
      const score = d - tierBonus;
      if (score < bestPadScore) {
        bestPadScore = score;
        desiredPickup = p;
        if (isUniqueArcPad && d < 1150) chasingContestedArc = true;
      }
    }
  }

  // 3. Movement & Vertical Navigation (Aggressive leaps/boosts when scrambling for Dropped ARC!)
  if (desiredPickup && (chasingContestedArc || needsHealth || onlyBasicGun || bestEnemyDist > 680)) {
    const dx = desiredPickup.x - bot.x;
    const dy = desiredPickup.y - 26 - bot.y;
    ctrl.moveX = Math.abs(dx) > 16 ? Math.sign(dx) : 0;

    const highJumpChance = chasingContestedArc ? 0.28 : 0.08 * (diffCfg.highJumpGreed || 0.7);
    if (
      dy < -160 &&
      bot.highJumpCooldown <= 0 &&
      bot.fuel >= PHYSICS.HIGH_JUMP_FUEL_COST &&
      Math.random() < highJumpChance
    ) {
      ctrl.highJumpPressed = true;
    } else if (dy < -50 && bot.onGround) {
      ctrl.jumpPressed = true;
    } else if (dy > 130 && bot.onGround) {
      ctrl.dropDown = true;
    }

    // Bots even pop booster dash horizontally to beat rivals to a dropped ARC!
    if (
      chasingContestedArc &&
      Math.abs(dx) > 190 &&
      Math.abs(dy) < 120 &&
      bot.boostDashCooldown <= 0 &&
      bot.fuel > 55 &&
      Math.random() < 0.06
    ) {
      ctrl.boostPressed = true;
    }
  } else if (bestEnemy) {
    const dx = bestEnemy.x - bot.x;
    const dy = bestEnemy.y - bot.y;
    const preferredRange = bot.weaponId === 1 ? 180 : bot.weaponId === 3 ? 340 : 440;

    if (Math.abs(dx) > preferredRange + 80) {
      ctrl.moveX = Math.sign(dx);
    } else if (Math.abs(dx) < preferredRange - 90) {
      ctrl.moveX = -Math.sign(dx);
    } else {
      ctrl.moveX = bot.ai.strafeDir;
    }

    if (
      dy < -210 &&
      bot.highJumpCooldown <= 0 &&
      bot.fuel >= 45 &&
      Math.random() < 0.035 * (diffCfg.highJumpGreed || 0.7)
    ) {
      ctrl.highJumpPressed = true;
    } else if (dy < -75 && bot.onGround && Math.random() < 0.1) {
      ctrl.jumpPressed = true;
    } else if (dy > 180 && bot.onGround && Math.random() < 0.06) {
      ctrl.dropDown = true;
    }

    // Combat tactical dash (rare on Easy, sharp on Hard/Nightmare)
    if (
      bestEnemyDist < 480 &&
      bot.boostDashCooldown <= 0 &&
      bot.fuel > 68 &&
      Math.random() < 0.018 * (diffCfg.highJumpGreed || 0.6)
    ) {
      ctrl.boostPressed = true;
    }
  }

  // Edge Ring-Out Avoidance on Floor 1 outer pits!
  if (bot.x < 270) {
    ctrl.moveX = 1;
    if (!bot.onGround && bot.boostDashCooldown <= 0 && bot.fuel >= PHYSICS.BOOST_DASH_COST) {
      ctrl.boostPressed = true;
    }
  } else if (bot.x > ARENA.WIDTH - 270) {
    ctrl.moveX = -1;
    if (!bot.onGround && bot.boostDashCooldown <= 0 && bot.fuel >= PHYSICS.BOOST_DASH_COST) {
      ctrl.boostPressed = true;
    }
  }

  // 4. Optional Mid-Air Hover Control (Fall damage is disabled, so bots keep fuel for combat jumps/dashes!)
  if (!bot.onGround && bot.vy > PHYSICS.LETHAL_FALL_SPEED && bestEnemy && bestEnemyDist < 420 && bot.fuel > 65) {
    // Brief tactical air-brake only when hovering to shoot an enemy mid-air
    if (bot.y < bestEnemy.y - 40 && Math.random() < 0.25) {
      ctrl.boostHeld = true;
    }
  }

  // 5. Humanized Bot Aiming (NO predictive aimbot! 0.25~0.4s delayed position tracking + booster evasion lag!)
  const maxSight = diffCfg.sightRange || 900;
  if (bestEnemy && bestEnemyDist < maxSight) {
    const wSpec = WEAPONS[bot.weaponId];

    // Sample where the target WAS 0.25~0.40s ago (when target moves fast or boosts, bot aim trails behind!)
    const baseLag = diffCfg.aimLagSec ?? 0.33; // 0.25s ~ 0.40s
    const targetSpeed = Math.hypot(bestEnemy.vx, bestEnemy.vy);
    // Fast movement or active booster adds extra human reaction delay up to 0.40s+
    const boostExtraLag = targetSpeed > 460 || bestEnemy.isRetroThrusting ? 0.07 : 0;
    const effectiveLag = Math.max(0.25, Math.min(0.44, baseLag + boostExtraLag));

    let laggedX = bestEnemy.x;
    let laggedY = bestEnemy.y;
    const hist = bestEnemy.posHistory;
    if (hist && hist.length > 0) {
      const latestT = hist[hist.length - 1].t;
      const desiredT = latestT - effectiveLag;
      let sample = hist[0];
      for (let h = hist.length - 1; h >= 0; h--) {
        if (hist[h].t <= desiredT) {
          sample = hist[h];
          break;
        }
      }
      laggedX = sample.x;
      laggedY = sample.y;
    }

    // Smoothly interpolate bot's perceived target point so target switches don't snap instantaneously
    if (bot.ai.trackedTargetId !== bestEnemy.id || !Number.isFinite(bot.ai.perceivedX)) {
      bot.ai.trackedTargetId = bestEnemy.id;
      bot.ai.perceivedX = laggedX;
      bot.ai.perceivedY = laggedY;
    } else {
      const trackAlpha = Math.min(1, dt / Math.max(0.12, effectiveLag * 0.65));
      bot.ai.perceivedX += (laggedX - bot.ai.perceivedX) * trackAlpha;
      bot.ai.perceivedY += (laggedY - bot.ai.perceivedY) * trackAlpha;
    }

    // Subtle human hand sway (no predictive velocity lead!)
    const handSway = 0.06 * Math.sin(performance.now() * 0.0042 + bot.id * 1.7);
    const desiredAngle = Math.atan2(bot.ai.perceivedY - 6 - (bot.y - 6), bot.ai.perceivedX - bot.x) + handSway;

    // Smooth barrel rotation capped by human turn speed
    const diff = normalizeAngleDiff(desiredAngle, bot.aimAngle);
    ctrl.aimAngle = bot.aimAngle + diff * Math.min(1, dt * (diffCfg.turnSpeed || 5.8));

    const inEffectiveRange =
      wSpec.type === 'lightning' ? bestEnemyDist <= wSpec.range : bestEnemyDist <= maxSight;
    const safeSplash = (wSpec.splashRadius || 0) === 0 || bestEnemyDist > 115;
    const alignedEnough = Math.abs(diff) < 0.52;
    const hasSight = hasClearLineOfSight(bot.x, bot.y - 6, bot.ai.perceivedX, bot.ai.perceivedY - 6);

    if (inEffectiveRange && safeSplash && alignedEnough && hasSight && !bot.ai.triggerResting) {
      ctrl.firing = true;
    }
  } else if (Math.abs(ctrl.moveX) > 0.1) {
    ctrl.aimAngle = ctrl.moveX > 0 ? 0 : Math.PI;
  }

  return ctrl;
}
