// Fighter Entities (Player +Bots), Retro-Thrust Fall Survival, Pickups (15s respawn), and 5 Weapons Projectile System

import {
  ARENA,
  CONQUEST_CONFIG,
  PHYSICS,
  COMBAT,
  AIM_ASSIST,
  GIMMICK_CONFIG,
  ARC_RELIC,
  HYPER_RELIC,
  WEAPONS,
  PLATFORMS,
  PICKUP_PADS,
  SPAWN_POINTS,
  SECTOR_DEFS,
  STEALTH_ZONES,
  NEON_SPIKES,
  DIFFICULTY_PRESETS,
  DEFAULT_DIFFICULTY,
  getActiveMapId,
} from './config.js';

export class Fighter {
  constructor({
    id,
    name,
    isPlayer = false,
    team = null,
    color = '#00e5ff',
    visor = '#ffffff',
    skill = 0.8,
  }) {
    this.id = id;
    this.name = name;
    this.isPlayer = isPlayer;
    this.team = team; // 'blue' | 'red' | null (FFA)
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

    // 30-Second Golden Aegis Invincibility Buff
    this.invincibleTimer = 0;
    this.invincibleMax = COMBAT.INVINCIBLE_DURATION_SEC;
    this.immuneTextCooldown = 0;

    // Stealth Field (은신 구역) & Neon Spike (0.4s 가시 피격 무적) States
    this.inStealthZone = false;
    this.stealthRevealTimer = 0; // Firing or taking damage reveals for 1.5s!
    this.spikeInvulnTimer = 0;   // 0.4s i-frame after touching Neon Spikes!

    // Weapon inventory (0..5 including HYPER-CANON)
    this.unlocked = WEAPONS.map((_, idx) => idx === 0);
    this.ammo = WEAPONS.map((w) => (w.infinite ? 999 : 0));
    this.weaponId = 0;
    this.fireCooldown = 0;
    this.burstQueue = 0;
    this.burstTimer = 0;

    this.aimAngle = 0;
    this.facing = 1;
    this.lockOnTargetId = null;
    this.posHistory = [];

    // Movement & Retro-Thrust States
    this.boostDashCooldown = 0;
    this.highJumpCooldown = 0;
    this.isRetroThrusting = false;
    this.fallWarningActive = false;
    this.fallDangerRatio = 0;
    this.predictedImpactY = null;

    // Hit Flash & Attribution for Knockback Ring-out / Spike Kills
    this.hitFlashTimer = 0;
    this.lastAttackerId = null;
    this.lastAttackWeapon = null;
    this.lastHitTimer = 0;

    // Match & Conquest Stats
    this.frags = 0;
    this.deaths = 0;
    this.ringOutKills = 0;
    this.spikeKills = 0;
    this.captures = 0;
    this.teamKills = 0;
    this.streak = 0;

    // Bot AI Memory (including Stealth Last-Known Search & 1~2 Shot Suppression!)
    this.ai = {
      thinkTimer: 0,
      targetEnemyId: null,
      goalPickupIndex: -1,
      goalSectorId: null,
      strafeDir: 1,
      strafeTimer: 0,
      triggerResting: false,
      trackedTargetId: null,
      perceivedX: null,
      perceivedY: null,
      fallDecisionMade: false,
      lastVisibleEnemyId: null,
      lastKnownX: null,
      lastKnownY: null,
      searchTimer: 0,
      suppressShotsLeft: 0,
      suppressCooldown: 0,
    };
  }

  isTeammate(other) {
    return Boolean(this.team && other && this.team === other.team && this.id !== other.id);
  }

  isEnemy(other) {
    return Boolean(other && this.id !== other.id && (!this.team || this.team !== other.team));
  }

  // Active Stealth: Inside a Stealth Curtain AND neither fired nor took damage in the last 1.5s!
  isStealthed() {
    return Boolean(this.alive && this.inStealthZone && this.stealthRevealTimer <= 0);
  }

  // Enemies cannot see or target a stealthed fighter; self and same-team allies still see them semi-transparently!
  isVisibleTo(viewer) {
    if (!this.alive) return false;
    if (!viewer || viewer.id === this.id || this.isTeammate(viewer)) return true;
    return !this.isStealthed();
  }

  revealStealth(duration = GIMMICK_CONFIG.STEALTH_REVEAL_SEC) {
    this.stealthRevealTimer = Math.max(this.stealthRevealTimer, duration);
  }

  spawn(fighters = [], sectors = []) {
    // Build candidate spawn points: team base spawns + any uncontested Fortified Sectors owned by our team!
    let candidates = SPAWN_POINTS;
    if (this.team) {
      const teamBasePts = SPAWN_POINTS.filter((pt) => !pt.team || pt.team === this.team);
      const ownedSectorPts = [];
      for (let i = 0; i < sectors.length; i++) {
        const s = sectors[i];
        const enemyInside = this.team === 'blue' ? s.redCount > 0 : s.blueCount > 0;
        if (s.owner === this.team && !enemyInside && !s.contested) {
          ownedSectorPts.push({ x: s.x, y: s.y - 72, team: this.team, isOutpost: true });
        }
      }
      candidates = [...teamBasePts, ...ownedSectorPts];
      if (candidates.length === 0) candidates = SPAWN_POINTS;
    }

    // Pick candidate with safe distance from living enemies (with slight randomness among safe outposts)
    let bestPt = candidates[Math.floor(Math.random() * candidates.length)];
    let bestScore = -Infinity;

    for (const pt of candidates) {
      let minEnemyDist = Infinity;
      for (const f of fighters) {
        if (f.alive && this.isEnemy(f)) {
          const d = Math.hypot(f.x - pt.x, f.y - pt.y);
          if (d < minEnemyDist) minEnemyDist = d;
        }
      }
      const clampedSafe = Math.min(1200, minEnemyDist);
      const forwardBonus = pt.isOutpost ? 260 + Math.random() * 240 : Math.random() * 180;
      const score = clampedSafe + forwardBonus;
      if (score > bestScore) {
        bestScore = score;
        bestPt = pt;
      }
    }

    this.x = bestPt.x + (Math.random() - 0.5) * 48;
    this.y = bestPt.y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.hp = COMBAT.SPAWN_HP;
    this.armor = COMBAT.SPAWN_ARMOR;
    this.fuel = PHYSICS.MAX_FUEL;
    this.alive = true;
    this.invincibleTimer = 0;
    this.immuneTextCooldown = 0;
    this.inStealthZone = false;
    this.stealthRevealTimer = 0;
    this.spikeInvulnTimer = 0;
    this.unlocked = WEAPONS.map((_, idx) => idx === 0);
    this.ammo = WEAPONS.map((w) => (w.infinite ? 999 : 0));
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
    this.ai.lastVisibleEnemyId = null;
    this.ai.searchTimer = 0;
    this.ai.suppressShotsLeft = 0;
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

  hasWeapon(weaponId) {
    return Boolean(this.alive && this.unlocked[weaponId] && this.ammo[weaponId] > 0);
  }

  hasArc() {
    return this.hasWeapon(ARC_RELIC.WEAPON_ID);
  }

  hasHyper() {
    return this.hasWeapon(HYPER_RELIC.WEAPON_ID);
  }

  isInvincible() {
    return Boolean(this.alive && this.invincibleTimer > 0);
  }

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

export function isFighterInStealthZone(fighter) {
  if (!fighter || !fighter.alive) return false;
  const footY = fighter.y + fighter.h * 0.5;
  for (let i = 0; i < STEALTH_ZONES.length; i++) {
    const sz = STEALTH_ZONES[i];
    if (
      fighter.x >= sz.x + 8 &&
      fighter.x <= sz.x + sz.w - 8 &&
      footY <= sz.y + 18 &&
      fighter.y >= sz.y - sz.h
    ) {
      return true;
    }
  }
  return false;
}

// ============================================================================
// BATTLEFIELD-STYLE TEAM CONQUEST SECTORS (10.0s Stay-to-Capture, Leave = 0.0s Reset!)
// ============================================================================
export function createSectors() {
  return SECTOR_DEFS.map((def) => ({
    ...def,
    owner: def.initialOwner || null, // 'blue' | 'red' | null
    capturingTeam: null,             // 'blue' | 'red' | null
    progress: 0,                     // 0.0 .. 10.0 seconds
    contested: false,
    blueCount: 0,
    redCount: 0,
    blueHoldSec: 0,                  // Cumulative hold time tie-breaker stat
    redHoldSec: 0,
    fortifyAnim: def.initialOwner ? 1 : 0,
    healTickTimer: 0,
  }));
}

export function isFighterInSector(fighter, sector) {
  if (!fighter || !fighter.alive || !sector) return false;
  const footY = fighter.y + fighter.h * 0.5;
  return (
    Math.abs(fighter.x - sector.x) <= sector.halfW &&
    footY <= sector.y + 22 &&
    fighter.y >= sector.y - sector.height
  );
}

export function updateSectors(sectors, fighters, dt, world) {
  if (!sectors || sectors.length === 0) return;
  const { vfx, audio, player, onArcEvent } = world;
  const capTarget = CONQUEST_CONFIG.CAPTURE_TIME_SEC;

  for (let i = 0; i < sectors.length; i++) {
    const s = sectors[i];
    if (s.owner === 'blue') s.blueHoldSec += dt;
    else if (s.owner === 'red') s.redHoldSec += dt;

    if (s.fortifyAnim > 0 && s.fortifyAnim < 1) {
      s.fortifyAnim = Math.min(1, s.fortifyAnim + dt * 2.5);
    }

    const blueInside = [];
    const redInside = [];
    let playerInThisSector = false;

    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      if (!f.alive || !f.team) continue;
      if (isFighterInSector(f, s)) {
        if (f.team === 'blue') blueInside.push(f);
        else if (f.team === 'red') redInside.push(f);
        if (f.isPlayer) playerInThisSector = true;
      }
    }

    s.blueCount = blueInside.length;
    s.redCount = redInside.length;

    // MANDATORY RULE: If the team currently capturing vacates the territory (0 people left), reset progress back to 0.0s!
    if (s.capturingTeam === 'blue' && s.blueCount === 0) {
      s.progress = 0;
      s.capturingTeam = null;
    } else if (s.capturingTeam === 'red' && s.redCount === 0) {
      s.progress = 0;
      s.capturingTeam = null;
    }

    if (s.blueCount > 0 && s.redCount > 0) {
      // Both teams inside the outpost -> CONTESTED firefight! Clear enemies out to finish capture!
      s.contested = true;
    } else if (s.blueCount > 0 && s.redCount === 0) {
      s.contested = false;
      if (s.owner !== 'blue') {
        if (s.capturingTeam !== 'blue') {
          s.capturingTeam = 'blue';
          s.progress = 0;
        }
        s.progress = Math.min(capTarget, s.progress + dt);
        if (playerInThisSector && audio && audio.playCaptureTick) {
          audio.playCaptureTick(s.progress / capTarget);
        }
        if (s.progress >= capTarget) {
          const prevOwner = s.owner;
          s.owner = 'blue';
          s.progress = 0;
          s.capturingTeam = null;
          s.fortifyAnim = 0.05;
          blueInside.forEach((bf) => {
            bf.captures = (bf.captures || 0) + 1;
          });
          if (vfx) {
            vfx.shockwaves.push({
              x: s.x,
              y: s.y - 30,
              r: 16,
              maxR: s.halfW * 0.95,
              color: '#00e5ff',
              lineWidth: 9,
              life: 0.36,
              maxLife: 0.36,
            });
            vfx.spawnHitSparks(s.x, s.y - 40, -Math.PI * 0.5, '#00e5ff', 24);
          }
          if (audio && audio.playSectorCapture) audio.playSectorCapture(true);
          if (onArcEvent) {
            onArcEvent('sector_captured', blueInside[0], s.x, s.y, {
              sector: s,
              team: 'blue',
              prevOwner,
              playerInvolved: playerInThisSector,
            });
          }
        }
      } else {
        // Fortified Allied Outpost -> Supply & Heal Garrisoned Blue Troops!
        s.progress = 0;
        s.capturingTeam = null;
        for (let k = 0; k < blueInside.length; k++) {
          const bf = blueInside[k];
          bf.hp = Math.min(COMBAT.MAX_HP, bf.hp + CONQUEST_CONFIG.GARRISON_HEAL_HP_PER_SEC * dt);
          bf.armor = Math.min(COMBAT.MAX_ARMOR, bf.armor + CONQUEST_CONFIG.GARRISON_HEAL_ARMOR_PER_SEC * dt);
        }
      }
    } else if (s.redCount > 0 && s.blueCount === 0) {
      s.contested = false;
      if (s.owner !== 'red') {
        if (s.capturingTeam !== 'red') {
          s.capturingTeam = 'red';
          s.progress = 0;
        }
        s.progress = Math.min(capTarget, s.progress + dt);
        if (s.progress >= capTarget) {
          const prevOwner = s.owner;
          s.owner = 'red';
          s.progress = 0;
          s.capturingTeam = null;
          s.fortifyAnim = 0.05;
          redInside.forEach((rf) => {
            rf.captures = (rf.captures || 0) + 1;
          });
          if (vfx) {
            vfx.shockwaves.push({
              x: s.x,
              y: s.y - 30,
              r: 16,
              maxR: s.halfW * 0.95,
              color: '#ff2a54',
              lineWidth: 9,
              life: 0.36,
              maxLife: 0.36,
            });
            vfx.spawnHitSparks(s.x, s.y - 40, -Math.PI * 0.5, '#ff2a54', 24);
          }
          if (audio && audio.playSectorCapture) audio.playSectorCapture(false);
          if (onArcEvent) {
            onArcEvent('sector_captured', redInside[0], s.x, s.y, {
              sector: s,
              team: 'red',
              prevOwner,
              playerInvolved: false,
            });
          }
        }
      } else {
        // Fortified Red Outpost -> Supply & Heal Garrisoned Red Troops!
        s.progress = 0;
        s.capturingTeam = null;
        for (let k = 0; k < redInside.length; k++) {
          const rf = redInside[k];
          rf.hp = Math.min(COMBAT.MAX_HP, rf.hp + CONQUEST_CONFIG.GARRISON_HEAL_HP_PER_SEC * dt);
          rf.armor = Math.min(COMBAT.MAX_ARMOR, rf.armor + CONQUEST_CONFIG.GARRISON_HEAL_ARMOR_PER_SEC * dt);
        }
      }
    } else {
      // Zone completely empty -> reset capture timer to 0.0s!
      s.contested = false;
      s.progress = 0;
      s.capturingTeam = null;
    }
  }
}

// Check if a 1-of-1 Unique Weapon (ARC id=3 or HYPER-CANON id=5) currently exists anywhere in the arena
export function isUniqueWeaponActiveInWorld(weaponId, fighters, droppedWeapons = []) {
  for (let i = 0; i < fighters.length; i++) {
    if (fighters[i].hasWeapon(weaponId)) return true;
  }
  for (let i = 0; i < droppedWeapons.length; i++) {
    if (droppedWeapons[i].weaponId === weaponId) return true;
  }
  return false;
}

export function isArcActiveInWorld(fighters, droppedWeapons = []) {
  return isUniqueWeaponActiveInWorld(ARC_RELIC.WEAPON_ID, fighters, droppedWeapons);
}

export function isHyperActiveInWorld(fighters, droppedWeapons = []) {
  return isUniqueWeaponActiveInWorld(HYPER_RELIC.WEAPON_ID, fighters, droppedWeapons);
}

export function createPickups() {
  return PICKUP_PADS.map((pad, index) => ({
    index,
    ...pad,
    active: true,
    lockedByUnique: false,
    timer: 0,
    maxTimer: pad.respawnSec || COMBAT.PICKUP_RESPAWN_SEC,
    phase: Math.random() * Math.PI * 2,
  }));
}

export function updatePickups(pickups, fighters, droppedWeapons, dt, vfx, audio, player, onArcEvent) {
  for (let i = 0; i < pickups.length; i++) {
    const p = pickups[i];
    p.phase += dt * 3.4;

    // 1-of-1 UNIQUE WEAPON RULE (Applies to both ARC id=3 and Map 2's HYPER-CANON id=5!):
    // While ANY fighter holds the weapon or a dropped copy is on the ground, freeze its spawn pad!
    const isUniqueWeaponPad = p.kind === 'weapon' && WEAPONS[p.weaponId] && WEAPONS[p.weaponId].uniqueRelic;
    if (isUniqueWeaponPad) {
      const alreadyOut = isUniqueWeaponActiveInWorld(p.weaponId, fighters, droppedWeapons);
      if (alreadyOut) {
        p.active = false;
        p.lockedByUnique = true;
        p.timer = p.respawnSec || COMBAT.PICKUP_RESPAWN_SEC;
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
        const sparkCol =
          p.kind === 'invincible'
            ? '#ffd43b'
            : p.kind === 'weapon' && p.weaponId === HYPER_RELIC.WEAPON_ID
            ? '#ff1e56'
            : '#00e5ff';
        vfx.spawnHitSparks(p.x, p.y - 22, -Math.PI * 0.5, sparkCol, 12);
        if (onArcEvent) {
          if (p.kind === 'weapon' && p.weaponId === ARC_RELIC.WEAPON_ID) {
            onArcEvent('spawn', null, p.x, p.y);
          } else if (p.kind === 'weapon' && p.weaponId === HYPER_RELIC.WEAPON_ID) {
            onArcEvent('hyper_spawn', null, p.x, p.y);
          } else if (p.kind === 'invincible') {
            onArcEvent('invincible_spawn', null, p.x, p.y);
          }
        }
      }
      continue;
    }

    // Check collision with alive fighters
    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      if (!f.alive) continue;
      if (Math.abs(f.x - p.x) < 36 && Math.abs(f.y - (p.y - 26)) < 44) {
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
        } else if (p.kind === 'invincible') {
          // 30-SECOND GOLDEN AEGIS INVINCIBILITY BUFF CORE (Map 2 Right Tunnel!)
          const dur = p.duration || COMBAT.INVINCIBLE_DURATION_SEC;
          f.invincibleTimer = dur;
          f.invincibleMax = dur;
          consumed = true;
          vfx.shockwaves.push({
            x: f.x,
            y: f.y,
            r: 14,
            maxR: 155,
            color: '#ffd43b',
            lineWidth: 8,
            life: 0.3,
            maxLife: 0.3,
          });
          vfx.spawnHitSparks(f.x, f.y - 10, -Math.PI * 0.5, '#ffd43b', 22);
          if (onArcEvent) onArcEvent('invincible_pickup', f, p.x, p.y);
        } else if (p.kind === 'weapon') {
          const wSpec = WEAPONS[p.weaponId];
          // Double-guard 1-of-1 uniqueness at exact moment of pickup
          if (wSpec.uniqueRelic && isUniqueWeaponActiveInWorld(p.weaponId, fighters, droppedWeapons)) {
            p.active = false;
            p.lockedByUnique = true;
            p.timer = p.respawnSec || COMBAT.PICKUP_RESPAWN_SEC;
            break;
          }

          if (!f.unlocked[p.weaponId] || f.ammo[p.weaponId] < wSpec.maxAmmo) {
            const wasNew = !f.unlocked[p.weaponId];
            f.unlocked[p.weaponId] = true;
            f.ammo[p.weaponId] = Math.min(wSpec.maxAmmo, f.ammo[p.weaponId] + wSpec.pickupAmmo);
            if (
              wSpec.uniqueRelic ||
              (wasNew && p.weaponId > f.weaponId) ||
              (!f.isPlayer && p.weaponId > f.weaponId)
            ) {
              f.weaponId = p.weaponId;
              f.burstQueue = 0;
            }
            consumed = true;
            if (p.weaponId === HYPER_RELIC.WEAPON_ID) {
              vfx.spawnLightningArc(p.x, p.y - 95, f.x, f.y, '#ff1e56');
              if (onArcEvent) onArcEvent('hyper_pickup', f, p.x, p.y);
            } else if (p.weaponId === ARC_RELIC.WEAPON_ID) {
              vfx.spawnLightningArc(p.x, p.y - 90, f.x, f.y, '#00e5ff');
              if (onArcEvent) onArcEvent('pickup', f, p.x, p.y);
            } else if (f.isPlayer) {
              vfx.spawnFloatingText(f.x, f.y - 44, `${wSpec.code} READY!`, wSpec.color, 17);
            }
          }
        }

        if (consumed) {
          p.active = false;
          p.maxTimer = p.respawnSec || COMBAT.PICKUP_RESPAWN_SEC;
          p.timer = p.maxTimer;
          if (isUniqueWeaponPad) p.lockedByUnique = true;

          const burstColor =
            p.kind === 'invincible'
              ? '#ffd43b'
              : p.weaponId === HYPER_RELIC.WEAPON_ID
              ? '#ff1e56'
              : p.weaponId === ARC_RELIC.WEAPON_ID
              ? '#00e5ff'
              : '#ffd43b';
          vfx.spawnHitSparks(p.x, p.y - 24, -Math.PI * 0.5, burstColor, 14);
          if (player) {
            const g = f.isPlayer ? 1 : audio.spatialGain(p.x, p.y, player.x, player.y);
            if (g > 0.12) audio.playPickup(p.kind === 'invincible' ? 'invincible' : p.kind);
          }
          break;
        }
      }
    }
  }
}

// Spawn Bouncy Physical Dropped Unique Weapon (ARC or Map 2 HYPER-CANON) on Carrier Death!
// - Ring-Out Rescue Rule:
//   * HYPER-CANON (weaponId=5) respawns back in place at the Left Crimson Tunnel Pedestal (x=280, y=2412)!
//   * ARC Lightning (weaponId=3) respawns at Top-Center Arena Sky (x=1400, y=440)!
export function spawnDroppedUniqueWeapon(weaponId, victim, isRingOut, remainingAmmo, world) {
  const { droppedWeapons, pickups, vfx, onArcEvent } = world;
  if (!droppedWeapons) return;

  const isHyper = weaponId === HYPER_RELIC.WEAPON_ID;
  const relicCfg = isHyper ? HYPER_RELIC : ARC_RELIC;
  const themeColor = isHyper ? '#ff1e56' : '#00e5ff';

  // Enforce strict 1-of-1 per unique weaponId
  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    if (droppedWeapons[i].weaponId === weaponId) {
      droppedWeapons.splice(i, 1);
    }
  }

  // Ensure corresponding Shrine Pad stays deactivated while the dropped weapon is on the map
  for (let i = 0; i < pickups.length; i++) {
    if (pickups[i].kind === 'weapon' && pickups[i].weaponId === weaponId) {
      pickups[i].active = false;
      pickups[i].lockedByUnique = true;
      pickups[i].timer = COMBAT.PICKUP_RESPAWN_SEC;
    }
  }

  const wSpec = WEAPONS[weaponId];
  const dropAmmo = Math.min(wSpec.maxAmmo, Math.max(relicCfg.DROP_MIN_AMMO, remainingAmmo || 0));

  const safeEdgeX = getActiveMapId() === 'trinity' ? 182 : 245;
  const outOfSafeBounds =
    isRingOut || victim.y > ARENA.FLOOR_Y + 40 || victim.x < safeEdgeX || victim.x > ARENA.WIDTH - safeEdgeX;

  let spawnX = victim.x;
  let spawnY = victim.y - 14;
  let initVx = (Math.random() - 0.5) * 200;
  let initVy = -420;

  if (outOfSafeBounds) {
    if (isHyper) {
      // HYPER-CANON Ring-Out Rescue -> Respawns directly back at Left Crimson Tunnel Pedestal!
      spawnX = HYPER_RELIC.SHRINE_X;
      spawnY = HYPER_RELIC.SHRINE_Y - 28;
      initVx = 0;
      initVy = -140;
    } else {
      // ARC Ring-Out Rescue -> Top-Center Sky dropping onto 3F/5F Center!
      spawnX = ARC_RELIC.SHRINE_X;
      spawnY = 440;
      initVx = 0;
      initVy = 60;
    }
  } else if (getActiveMapId() === 'trinity' && victim.y > 2246 && (victim.x < 1080 || victim.x > 1720)) {
    // Inside tight Left/Right tunnel: lower pop velocity so weapon doesn't clip through the tunnel ceiling!
    initVy = -250;
  }

  droppedWeapons.push({
    weaponId,
    ammo: dropAmmo,
    x: spawnX,
    y: spawnY,
    vx: initVx,
    vy: initVy,
    onGround: false,
    bounces: 0,
    graceTimer: relicCfg.PICKUP_GRACE_SEC,
    phase: 0,
    sparkTimer: 0,
  });

  vfx.spawnHitSparks(spawnX, spawnY, -Math.PI * 0.5, themeColor, 22);
  vfx.spawnLightningArc(spawnX, Math.max(70, spawnY - 120), spawnX, spawnY, themeColor);
  vfx.shockwaves.push({
    x: spawnX,
    y: spawnY,
    r: 10,
    maxR: 140,
    color: themeColor,
    lineWidth: 6,
    life: 0.28,
    maxLife: 0.28,
  });

  if (onArcEvent) {
    if (isHyper) {
      onArcEvent(outOfSafeBounds ? 'hyper_return_left' : 'hyper_drop', victim, spawnX, spawnY);
    } else {
      onArcEvent(outOfSafeBounds ? 'return_center' : 'drop', victim, spawnX, spawnY);
    }
  }
}

export function spawnDroppedArcWeapon(victim, isRingOut, remainingAmmo, world) {
  return spawnDroppedUniqueWeapon(ARC_RELIC.WEAPON_ID, victim, isRingOut, remainingAmmo, world);
}

// Update Bouncy Physical Dropped Unique Weapons (ARC & HYPER-CANON)
export function updateDroppedWeapons(droppedWeapons, fighters, dt, world) {
  if (!droppedWeapons || droppedWeapons.length === 0) return;
  const { vfx, audio, player, onArcEvent } = world;
  const minSafeX = getActiveMapId() === 'trinity' ? 195 : 255;

  for (let i = droppedWeapons.length - 1; i >= 0; i--) {
    const dw = droppedWeapons[i];
    const isHyper = dw.weaponId === HYPER_RELIC.WEAPON_ID;
    const themeColor = isHyper ? '#ff1e56' : '#00e5ff';

    dw.phase += dt * 5.2;
    if (dw.graceTimer > 0) dw.graceTimer -= dt;

    // Periodic ambient lightning crackle & sparks
    dw.sparkTimer -= dt;
    if (dw.sparkTimer <= 0) {
      dw.sparkTimer = 0.14 + Math.random() * 0.12;
      vfx.spawnHitSparks(dw.x, dw.y - 12, -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4, themeColor, 4);
      if (Math.random() < 0.45) {
        const ang = Math.random() * Math.PI * 2;
        vfx.spawnLightningArc(dw.x, dw.y - 14, dw.x + Math.cos(ang) * 42, dw.y - 14 + Math.sin(ang) * 32, themeColor);
      }
    }

    if (!dw.onGround) {
      const prevY = dw.y;
      dw.vy = Math.min(PHYSICS.MAX_FALL_SPEED * 0.8, dw.vy + PHYSICS.GRAVITY * 0.82 * dt);
      dw.vx *= Math.max(0, 1 - 1.1 * dt);
      dw.x += dw.vx * dt;
      dw.y += dw.vy * dt;

      // Keep horizontally inside main arena / tunnel decks so a bounce never slides into outer void pits!
      if (dw.x < minSafeX) {
        dw.x = minSafeX;
        dw.vx = Math.abs(dw.vx) * 0.65;
      } else if (dw.x > ARENA.WIDTH - minSafeX) {
        dw.x = ARENA.WIDTH - minSafeX;
        dw.vx = -Math.abs(dw.vx) * 0.65;
      }

      // Prevent bouncing upward through solid tunnel ceilings!
      if (dw.vy < 0) {
        for (let p = 0; p < PLATFORMS.length; p++) {
          const pl = PLATFORMS[p];
          if (pl.blockBottom && dw.x >= pl.x && dw.x <= pl.x + pl.w && prevY >= pl.y + pl.h && dw.y <= pl.y + pl.h + 18) {
            dw.y = pl.y + pl.h + 18;
            dw.vy = Math.abs(dw.vy) * 0.35;
            break;
          }
        }
      }

      if (dw.vy >= 0) {
        for (let p = 0; p < PLATFORMS.length; p++) {
          const pl = PLATFORMS[p];
          if (dw.x >= pl.x + 10 && dw.x <= pl.x + pl.w - 10 && prevY <= pl.y + 14 && dw.y >= pl.y) {
            dw.y = pl.y;
            if (dw.vy > 150 && dw.bounces < 3) {
              dw.vy = -dw.vy * 0.48;
              dw.vx *= 0.72;
              dw.bounces++;
              vfx.spawnHitSparks(dw.x, pl.y, -Math.PI * 0.5, themeColor, 7);
            } else {
              dw.vy = 0;
              dw.vx = 0;
              dw.onGround = true;
            }
            break;
          }
        }
      }

      // Safety Rescue if dropped weapon ever falls below Floor 1 into void
      if (dw.y > ARENA.FLOOR_Y + 90) {
        if (isHyper) {
          dw.x = HYPER_RELIC.SHRINE_X;
          dw.y = HYPER_RELIC.SHRINE_Y - 24;
          dw.vx = 0;
          dw.vy = 40;
          dw.bounces = 0;
          dw.onGround = false;
          vfx.spawnLightningArc(dw.x, dw.y - 120, dw.x, dw.y, '#ff1e56');
          if (onArcEvent) onArcEvent('hyper_return_left', null, dw.x, dw.y);
        } else {
          dw.x = ARC_RELIC.SHRINE_X;
          dw.y = 440;
          dw.vx = 0;
          dw.vy = 50;
          dw.bounces = 0;
          dw.onGround = false;
          vfx.spawnLightningArc(dw.x, 120, dw.x, dw.y, '#00e5ff');
          if (onArcEvent) onArcEvent('return_center', null, dw.x, dw.y);
        }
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
          f.weaponId = dw.weaponId; // Auto-equip contested unique weapon immediately!
          f.burstQueue = 0;

          vfx.spawnHitSparks(dw.x, dw.y - 20, -Math.PI * 0.5, themeColor, 18);
          vfx.spawnLightningArc(dw.x, Math.max(80, dw.y - 120), f.x, f.y - 10, themeColor);
          if (player) {
            const g = f.isPlayer ? 1 : audio.spatialGain(dw.x, dw.y, player.x, player.y);
            if (g > 0.1) audio.playPickup('weapon');
          }
          if (onArcEvent) {
            onArcEvent(isHyper ? 'hyper_pickup' : 'pickup', f, dw.x, dw.y);
          }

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

// Exact Liang-Barsky / Slab Segment-vs-AABB intersection so even thin 28px platforms reliably block Aim Assist LOS!
function segmentIntersectsRect(x1, y1, x2, y2, rx, ry, rw, rh) {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;

  const clip = (p, q) => {
    if (Math.abs(p) < 1e-8) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  if (!clip(-dx, x1 - rx)) return false;
  if (!clip(dx, rx + rw - x1)) return false;
  if (!clip(-dy, y1 - ry)) return false;
  if (!clip(dy, ry + rh - y1)) return false;
  return t0 <= t1;
}

// Segment-vs-AABB Line-of-Sight check against arena platforms so aim-assist only locks onto unobstructed enemies!
export function hasClearLineOfSight(x1, y1, x2, y2) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  if (dist < 16) return true;

  for (let i = 0; i < PLATFORMS.length; i++) {
    const pl = PLATFORMS[i];
    if (segmentIntersectsRect(x1, y1, x2, y2, pl.x, pl.y, pl.w, pl.h)) {
      return false;
    }
  }
  return true;
}

// Player Close-to-Mid Range Auto-Aim (Aim Assist)
// - Strictly respects the player's actual aimed direction cone (never yanks horizontal or downward jump shots up to upper floors!)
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
  let bestScore = Infinity;

  // Nearest unobstructed VISIBLE enemy strictly inside the player's directional aim cone
  for (let i = 0; i < fighters.length; i++) {
    const enemy = fighters[i];
    if (!enemy.alive || !player.isEnemy(enemy) || !enemy.isVisibleTo(player)) continue;

    const ex = enemy.x;
    const ey = enemy.y - 6;
    const dist = Math.hypot(ex - originX, ey - originY);
    if (dist > maxRange || dist < 4) continue;

    const angleToEnemy = Math.atan2(ey - originY, ex - originX);
    const angleDiff = Math.abs(normalizeAngleDiff(angleToEnemy, rawAimAngle));

    if (angleDiff <= maxCone && hasClearLineOfSight(originX, originY, ex, ey)) {
      // Weight angular alignment strongly so enemies directly on your aim line always win over enemies above/below!
      const score = dist + angleDiff * 420;
      if (score < bestScore) {
        bestScore = score;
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
  const leadT = projSpeed > 0 ? Math.min(0.14, ( Math.hypot(bestEnemy.x - originX, bestEnemy.y - 6 - originY) / projSpeed) * 0.4) : 0;
  const targetX = bestEnemy.x + bestEnemy.vx * leadT;
  const targetY = bestEnemy.y - 6 + bestEnemy.vy * leadT * 0.35;

  return Math.atan2(targetY - originY, targetX - originX);
}

// Check Wall / Ceiling / Ledge Neon Spike Traps:
// - Deals fixed 18 damage (15~20 range), applies light knockback away from spike teeth, and grants 0.4s spike i-frames!
// - Preserves lastAttackerId so enemy rocket/shotgun knockback into spikes awards a full kill (`SPIKED!`)!
export function checkNeonSpikeCollision(fighter, world) {
  if (!fighter.alive || fighter.spikeInvulnTimer > 0 || NEON_SPIKES.length === 0) return false;

  const halfW = fighter.w * 0.44;
  const halfH = fighter.h * 0.48;
  const fLeft = fighter.x - halfW;
  const fRight = fighter.x + halfW;
  const fTop = fighter.y - halfH;
  const fBot = fighter.y + halfH;

  for (let i = 0; i < NEON_SPIKES.length; i++) {
    const sp = NEON_SPIKES[i];
    if (fRight >= sp.x && fLeft <= sp.x + sp.w && fBot >= sp.y && fTop <= sp.y + sp.h) {
      fighter.spikeInvulnTimer = GIMMICK_CONFIG.SPIKE_INVULN_SEC;

      // Directional bounce away from spike teeth + spark angle
      let sparkAngle = -Math.PI * 0.5;
      const kb = GIMMICK_CONFIG.SPIKE_KNOCKBACK_SPEED;
      const lift = GIMMICK_CONFIG.SPIKE_UP_LIFT;

      if (sp.dir === 'right') {
        fighter.x = Math.max(fighter.x, sp.x + sp.w + halfW + 2);
        fighter.vx = kb;
        fighter.vy = Math.min(fighter.vy, -lift);
        fighter.onGround = false;
        sparkAngle = 0;
      } else if (sp.dir === 'left') {
        fighter.x = Math.min(fighter.x, sp.x - halfW - 2);
        fighter.vx = -kb;
        fighter.vy = Math.min(fighter.vy, -lift);
        fighter.onGround = false;
        sparkAngle = Math.PI;
      } else if (sp.dir === 'down') {
        fighter.y = Math.max(fighter.y, sp.y + sp.h + halfH + 2);
        fighter.vy = Math.max(260, kb * 0.72);
        fighter.onGround = false;
        sparkAngle = Math.PI * 0.5;
      } else {
        fighter.y = Math.min(fighter.y, sp.y - halfH - 2);
        fighter.vy = -kb * 0.85;
        fighter.onGround = false;
        sparkAngle = -Math.PI * 0.5;
      }

      // Visual & Audio Feedback: Electric sparks + jagged arc + sharp buzzing zap SFX!
      const { vfx, audio, camera, player } = world;
      if (vfx) {
        vfx.spawnHitSparks(fighter.x, fighter.y, sparkAngle, '#ff6b1a', 14);
        vfx.spawnHitSparks(fighter.x, fighter.y, sparkAngle, '#ffd43b', 6);
        if (vfx.spawnLightningArc) {
          const sx = sp.x + sp.w * 0.5;
          const sy = sp.y + sp.h * 0.5;
          vfx.spawnLightningArc(sx, sy, fighter.x, fighter.y, '#ff5722');
        }
        vfx.spawnFloatingText(
          fighter.x,
          fighter.y - 38,
          `⚡ -${GIMMICK_CONFIG.SPIKE_DAMAGE}`,
          '#ff7b25',
          15
        );
      }
      if (audio && audio.playSpikeZap && player) {
        const gain = fighter.isPlayer ? 1 : audio.spatialGain(fighter.x, fighter.y, player.x, player.y);
        audio.playSpikeZap(gain);
      }
      if (camera && fighter.isPlayer) {
        camera.addShake(8.5);
      }

      // Attribute spike hit to whichever enemy knocked this fighter within lastHitTimer!
      const knockbackAttackerId =
        fighter.lastHitTimer > 0 && fighter.lastAttackerId !== null ? fighter.lastAttackerId : null;
      applyDamage(fighter, GIMMICK_CONFIG.SPIKE_DAMAGE, knockbackAttackerId, 'SPIKED!', world, {
        isSpikeHazard: true,
      });
      return true;
    }
  }

  return false;
}

// Core Fighter Movement, Booster / Retro-Thrust, Zero-Fall-Damage Landing & Weapon Firing
export function updateFighterPhysics(fighter, ctrl, dt, world) {
  const { vfx, audio, camera, player, onKill, projectiles, fighters } = world;
  if (!Number.isFinite(dt) || dt <= 0) return;

  sanitizeFighterState(fighter, fighters);

  if (!fighter.alive) {
    fighter.lockOnTargetId = null;
    fighter.inStealthZone = false;
    fighter.respawnTimer -= dt;
    if (fighter.respawnTimer <= 0) {
      fighter.spawn(fighters, world.sectors || []);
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

  const wasStealthed = fighter.isStealthed();

  // Cooldowns, Stealth Reveal (1.5s), Spike i-frame (0.4s) & 30s Golden Aegis Invincibility Countdown
  if (fighter.fireCooldown > 0) fighter.fireCooldown -= dt;
  if (fighter.boostDashCooldown > 0) fighter.boostDashCooldown -= dt;
  if (fighter.highJumpCooldown > 0) fighter.highJumpCooldown -= dt;
  if (fighter.hitFlashTimer > 0) fighter.hitFlashTimer -= dt;
  if (fighter.dropThroughTimer > 0) fighter.dropThroughTimer -= dt;
  if (fighter.immuneTextCooldown > 0) fighter.immuneTextCooldown -= dt;
  if (fighter.stealthRevealTimer > 0) {
    fighter.stealthRevealTimer = Math.max(0, fighter.stealthRevealTimer - dt);
  }
  if (fighter.spikeInvulnTimer > 0) {
    fighter.spikeInvulnTimer = Math.max(0, fighter.spikeInvulnTimer - dt);
  }
  if (fighter.invincibleTimer > 0) {
    fighter.invincibleTimer = Math.max(0, fighter.invincibleTimer - dt);
  }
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

  // High Jump (Escapes straight up 2~3 tiers — especially through Map 2's Open Center Escape Chimney!)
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
    fighter.isRetroThrusting = true;
    fighter.vy -= PHYSICS.RETRO_UP_ACCEL * dt;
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
    fighter.fuel -= PHYSICS.BOOST_DASH_COST;
    fighter.boostDashCooldown = PHYSICS.BOOST_DASH_COOLDOWN;

    let dirX = Math.abs(ctrl.moveX) > 0.15 ? Math.sign(ctrl.moveX) : fighter.facing;
    let dirY = -0.18;
    if (!fighter.onGround && fighter.vy > 180) {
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

  // Fast Descent Speed-Line & Landing Zone Indicator (Visual cool factor — ZERO fall damage!)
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

  // Integrate Position & Resolve Tunnel Ceiling + Platform Top Landing
  const prevFootY = fighter.y + fighter.h * 0.5;
  const prevHeadY = fighter.y - fighter.h * 0.5;
  fighter.x += fighter.vx * dt;
  fighter.y += fighter.vy * dt;

  // Arena Outer Side Walls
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

  // Hard Tunnel Ceiling Collision (Map 2 Left Crimson & Right Aegis Tunnels block upward escape, while Center is OPEN!)
  if (fighter.vy < 0) {
    const newHeadY = fighter.y - fighter.h * 0.5;
    for (let i = 0; i < PLATFORMS.length; i++) {
      const pl = PLATFORMS[i];
      if (!pl.blockBottom) continue;
      const withinX = fighter.x + fighter.w * 0.36 >= pl.x && fighter.x - fighter.w * 0.36 <= pl.x + pl.w;
      const ceilingBottom = pl.y + pl.h;
      if (withinX && prevHeadY >= ceilingBottom - 16 && newHeadY <= ceilingBottom) {
        fighter.y = ceilingBottom + fighter.h * 0.5;
        fighter.vy = 25;
        vfx.spawnHitSparks(fighter.x, ceilingBottom, Math.PI * 0.5, '#94a3b8', 4);
        break;
      }
    }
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

  // Update Stealth Field Presence (Digital Reeds Curtain)
  fighter.inStealthZone = isFighterInStealthZone(fighter);
  const nowStealthed = fighter.isStealthed();
  if (fighter.isPlayer && wasStealthed !== nowStealthed && audio && audio.playStealthCloak) {
    audio.playStealthCloak(nowStealthed, 0.85);
  }

  // Wall / Ceiling / Ledge Neon Spike Trap Collision!
  checkNeonSpikeCollision(fighter, world);
  if (!fighter.alive) return;

  // Ring-Out Void Pit Death (Knocked off the outer edges of Floor 1 — ignores Invincibility!)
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
        spawnWeaponShot(fighter, wSpec, world, false);
        fighter.burstQueue = (wSpec.burstCount || 3) - 1;
        fighter.burstTimer = 0.095;
      } else {
        spawnWeaponShot(fighter, wSpec, world, false);
      }

      // Auto fallback if out of ammo (relinquish 1-of-1 Unique lock so Shrine can respawn!)
      if (!wSpec.infinite && fighter.ammo[usedId] <= 0) {
        if (wSpec.uniqueRelic) {
          fighter.unlocked[usedId] = false;
          if (world.onArcEvent) {
            const evt = usedId === HYPER_RELIC.WEAPON_ID ? 'hyper_depleted' : 'depleted';
            world.onArcEvent(evt, fighter, fighter.x, fighter.y);
          }
        }
        fighter.cycleWeapon(-1);
      }
    }
  }
}

function spawnWeaponShot(shooter, wSpec, world, isBurstFollowup) {
  const { projectiles, vfx, audio, camera, player } = world;
  const diffCfg = world.difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];

  // STEALTH REVEAL CONDITION: Firing any weapon exposes the shooter for 1.5s!
  shooter.revealStealth(GIMMICK_CONFIG.STEALTH_REVEAL_SEC);

  // Bots apply a humanized ±10° (or preset fireSpreadDeg) random angular error on every shot!
  const botErrorMaxRad = shooter.isPlayer
    ? 0
    : ((diffCfg.fireSpreadDeg ?? 10.5) * Math.PI) / 180;
  const botShotError = shooter.isPlayer
    ? 0
    : (Math.random() * 2 - 1) * botErrorMaxRad;

  const baseShotAngle = shooter.aimAngle + botShotError;
  const muzzleDist = wSpec.type === 'hyper' ? 34 : 28;
  const mx = shooter.x + Math.cos(shooter.aimAngle) * muzzleDist;
  const my = shooter.y - 6 + Math.sin(shooter.aimAngle) * muzzleDist;

  // Recoil impulse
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
  const flashScale = wSpec.type === 'hyper' ? 2.1 : wSpec.id === 1 ? 1.45 : 1.0;
  vfx.spawnMuzzleFlash(mx, my, baseShotAngle, wSpec.color, flashScale);
  if (wSpec.shellCasing) {
    vfx.spawnShellCasing(shooter.x - shooter.facing * 6, shooter.y - 10, shooter.facing, wSpec.id === 1);
  }

  if (wSpec.type === 'lightning') {
    fireArcLightning(shooter, mx, my, baseShotAngle, wSpec, world);
    return;
  }

  const count = wSpec.pellets || 1;
  for (let i = 0; i < count; i++) {
    const spreadOffset = (Math.random() - 0.5) * (wSpec.spread || 0);
    const angle = baseShotAngle + spreadOffset;
    const speedJitter = wSpec.type === 'shotgun' ? 0.88 + Math.random() * 0.24 : 1.0;
    const spd = wSpec.speed * speedJitter;

    projectiles.push({
      ownerId: shooter.id,
      weaponId: wSpec.id,
      type: wSpec.type,
      piercesInvincible: Boolean(wSpec.piercesInvincible),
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
      zapTimer: 0,
      life: wSpec.life || (wSpec.type === 'nova' || wSpec.type === 'hyper' ? 3.8 : 2.2),
    });
  }
}

function fireArcLightning(shooter, mx, my, shotAngle, wSpec, world) {
  const { fighters, vfx } = world;
  const maxRange = wSpec.range;
  const dirX = Math.cos(shotAngle);
  const dirY = Math.sin(shotAngle);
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
    applyDamage(hitTarget, wSpec.damage, shooter.id, wSpec.code, world, { piercesInvincible: false });
  } else {
    vfx.spawnHitSparks(endX, endY, shooter.aimAngle + Math.PI, '#00e5ff', 2);
  }

  vfx.spawnLightningArc(mx, my, endX, endY);
}

export function updateProjectiles(projectiles, fighters, dt, world) {
  const { vfx, player } = world;
  const sectors = world.sectors || [];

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

    const owner = fighters.find((f) => f.id === p.ownerId) || null;

    // Homing Nova tracking nearest living VISIBLE ENEMY (cannot auto-home onto stealthed enemies!)
    if (p.type === 'nova') {
      let nearest = null;
      let nearestDist = 1150;
      for (let j = 0; j < fighters.length; j++) {
        const f = fighters[j];
        if (!f.alive || (owner ? !owner.isEnemy(f) || !f.isVisibleTo(owner) : f.id === p.ownerId || f.isStealthed())) {
          continue;
        }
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

    // HYPER-CANON (BFG-Class Sphere): Emits shield-piercing crimson tendrils to nearby visible enemies in flight!
    if (p.type === 'hyper') {
      p.zapTimer = (p.zapTimer || 0) - dt;
      if (p.zapTimer <= 0) {
        p.zapTimer = 0.11;
        for (let j = 0; j < fighters.length; j++) {
          const f = fighters[j];
          if (!f.alive || (owner ? !owner.isEnemy(f) || !f.isVisibleTo(owner) : f.id === p.ownerId || f.isStealthed())) {
            continue;
          }
          const d = Math.hypot(f.x - p.x, f.y - p.y);
          if (d < 205 && hasClearLineOfSight(p.x, p.y, f.x, f.y - 6)) {
            vfx.spawnLightningArc(p.x, p.y, f.x, f.y - 6, '#ff1e56');
            applyDamage(f, 32, p.ownerId, 'HYPER', world, { piercesInvincible: true });
          }
        }
      }
    }

    if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.vx) || !Number.isFinite(p.vy)) {
      projectiles.splice(i, 1);
      continue;
    }

    // Trail particles for Rocket, Homing Nova, and HYPER-CANON
    if (p.type === 'rocket' || p.type === 'nova' || p.type === 'hyper') {
      if (Math.random() < 0.8) {
        vfx.particles.push({
          x: p.x - Math.cos(p.angle) * 10,
          y: p.y - Math.sin(p.angle) * 10,
          vx: (Math.random() - 0.5) * (p.type === 'hyper' ? 85 : 45),
          vy: (Math.random() - 0.5) * (p.type === 'hyper' ? 85 : 45),
          size: p.type === 'hyper' ? 12 : p.type === 'nova' ? 7 : 5,
          color: p.type === 'hyper' ? '#ff1e56' : p.type === 'nova' ? '#ffd43b' : '#ff7b25',
          gravity: -40,
          drag: 3,
          life: p.type === 'hyper' ? 0.24 : 0.18,
          maxLife: p.type === 'hyper' ? 0.24 : 0.18,
          shape: p.type === 'hyper' ? 'glow' : 'circle',
          additive: p.type === 'hyper',
        });
      }
    }

    const prevX = p.x;
    const prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Arena Bounds check
    if (p.x < 20 || p.x > ARENA.WIDTH - 20 || p.y < 30 || p.y > ARENA.VOID_LIMIT_Y) {
      if (p.splashRadius > 0) explodeProjectile(p, fighters, world);
      projectiles.splice(i, 1);
      continue;
    }

    // Fortified Outpost Tactical Energy Barricade Cover (blocks hostile bullets/shotgun pellets while letting owning team shoot out!)
    if ((p.type === 'bullet' || p.type === 'shotgun') && owner && owner.team && sectors.length > 0) {
      let blockedByBarricade = false;
      for (let sIdx = 0; sIdx < sectors.length; sIdx++) {
        const s = sectors[sIdx];
        if (!s.owner || s.owner === owner.team) continue;
        if (p.y >= s.y - 64 && p.y <= s.y + 4) {
          const leftWallX = s.x - s.halfW + 16;
          const rightWallX = s.x + s.halfW - 16;
          if (Math.abs(p.x - leftWallX) <= 12 || Math.abs(p.x - rightWallX) <= 12) {
            const shieldColor = s.owner === 'blue' ? '#00e5ff' : '#ff2a54';
            vfx.spawnHitSparks(p.x, p.y, p.angle + Math.PI, shieldColor, 6);
            blockedByBarricade = true;
            break;
          }
        }
      }
      if (blockedByBarricade) {
        projectiles.splice(i, 1);
        continue;
      }
    }

    // Symmetric Platform Collision:
    // - Solid decks/walls (`pl.solid === true`) block all projectiles.
    // - Semi-solid grating platforms (`pl.solid === false`) allow bullets & shotgun pellets to fire cleanly BOTH upward AND downward while jumping!
    // - Explosive warheads (`p.splashRadius > 0`) detonate on grating platforms ONLY when striking the top deck from above (`prevY <= pl.y + 10 && p.vy > 0`), preserving Rocket Jumps on upper tiers without self-detonating when jumping up through a deck!
    let hitPlat = false;
    for (let j = 0; j < PLATFORMS.length; j++) {
      const pl = PLATFORMS[j];
      if (p.x >= pl.x && p.x <= pl.x + pl.w && p.y >= pl.y && p.y <= pl.y + pl.h) {
        if (pl.solid) {
          hitPlat = true;
          break;
        }
        if (p.splashRadius > 0 && p.vy > 0 && prevY <= pl.y + 10) {
          hitPlat = true;
          break;
        }
      }
      // Also catch fast downward rockets that tunneled completely across a thin 28px platform in one frame
      if (
        p.splashRadius > 0 &&
        p.vy > 0 &&
        prevY <= pl.y &&
        p.y >= pl.y + pl.h &&
        prevX >= pl.x &&
        p.x <= pl.x + pl.w
      ) {
        p.y = pl.y;
        hitPlat = true;
        break;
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

    // Fighter Direct Hit Check (Hits Enemies, Stealthed Fighters on blind/suppress shots, AND Same-Team Allies!)
    const hitPadX = p.type === 'hyper' ? 18 : 0;
    const hitPadY = p.type === 'hyper' ? 14 : 0;
    let hitTarget = null;
    for (let j = 0; j < fighters.length; j++) {
      const f = fighters[j];
      if (!f.alive || f.id === p.ownerId) continue;
      if (Math.abs(p.x - f.x) <= f.w * 0.62 + hitPadX && Math.abs(p.y - f.y) <= f.h * 0.58 + hitPadY) {
        hitTarget = f;
        break;
      }
    }

    if (hitTarget) {
      if (p.splashRadius > 0) {
        world.triggerHitStop(p.hitStop);
        explodeProjectile(p, fighters, world, hitTarget);
      } else {
        const dirX = Math.cos(p.angle);
        const dirY = Math.sin(p.angle);
        if (!hitTarget.isInvincible() || p.piercesInvincible) {
          hitTarget.vx += dirX * p.knockback;
          hitTarget.vy += dirY * p.knockback * 0.55 - 65;
        }
        vfx.spawnHitSparks(p.x, p.y, p.angle + Math.PI, p.color, p.type === 'shotgun' ? 7 : 5);

        if (p.hitStop > 0 && (p.ownerId === player.id || hitTarget.isPlayer)) {
          world.triggerHitStop(p.hitStop);
        }
        applyDamage(hitTarget, p.damage, p.ownerId, WEAPONS[p.weaponId].code, world, {
          piercesInvincible: Boolean(p.piercesInvincible),
        });
      }
      projectiles.splice(i, 1);
    }
  }
}

function explodeProjectile(p, fighters, world, directHitTarget = null) {
  const { vfx, audio, camera, player } = world;
  const isNovaOrHyper = p.type === 'nova' || p.type === 'hyper';
  vfx.spawnExplosion(p.x, p.y, p.splashRadius, p.color, isNovaOrHyper);
  if (p.type === 'hyper') {
    vfx.shockwaves.push({
      x: p.x,
      y: p.y,
      r: 16,
      maxR: p.splashRadius * 1.18,
      color: '#ff1e56',
      lineWidth: 12,
      life: 0.34,
      maxLife: 0.34,
    });
  }

  const gain = audio.spatialGain(p.x, p.y, player.x, player.y);
  audio.playExplosion(p.type === 'hyper' ? 1.85 : isNovaOrHyper ? 1.55 : 1.0, Math.max(p.ownerId === player.id ? 0.7 : 0, gain));
  camera.addShake(p.shake * Math.max(p.ownerId === player.id ? 0.8 : 0, gain));

  for (let i = 0; i < fighters.length; i++) {
    const f = fighters[i];
    if (!f.alive) continue;
    const dx = f.x - p.x;
    const dy = f.y - 6 - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > p.splashRadius) continue;

    const falloff =
      directHitTarget && f.id === directHitTarget.id
        ? 1.0
        : Math.max(p.type === 'hyper' ? 0.45 : 0.22, 1 - dist / p.splashRadius);
    const nx = dist > 1 ? dx / dist : 0;
    const ny = dist > 1 ? dy / dist : -1;

    const isSelf = f.id === p.ownerId;
    if (!f.isInvincible() || p.piercesInvincible || isSelf) {
      const kbForce = p.knockback * falloff * (isSelf ? (p.type === 'hyper' ? 0.55 : 1.18) : 1.0);
      f.vx += nx * kbForce;
      f.vy += ny * kbForce - (isSelf ? 140 : 90);
      f.onGround = false;
    }

    const wSpec = WEAPONS[p.weaponId];
    const selfMult =
      wSpec && typeof wSpec.selfDamageMult === 'number'
        ? wSpec.selfDamageMult
        : p.type === 'hyper'
        ? 0.16
        : 0.32;
    const rawDmg = Math.round(p.damage * falloff * (isSelf ? selfMult : 1.0));
    if (rawDmg > 0) {
      applyDamage(f, rawDmg, isSelf ? f.lastAttackerId : p.ownerId, WEAPONS[p.weaponId].code, world, {
        // Don't break own shield from self-splash; pierce shields on all other targets!
        piercesInvincible: Boolean(p.piercesInvincible && !isSelf),
      });
    }
  }
}

export function applyDamage(victim, amount, attackerId, weaponLabel, world, options = {}) {
  if (!victim.alive || amount <= 0) return 0;

  const attacker =
    attackerId !== null && attackerId !== undefined && world.fighters
      ? world.fighters.find((f) => f.id === attackerId) || null
      : null;
  const isFriendlyFire = Boolean(attacker && attacker.isTeammate(victim));
  const piercesInvincible = Boolean(options.piercesInvincible || weaponLabel === 'HYPER');
  const isSpikeHazard = Boolean(options.isSpikeHazard);

  // ==========================================================================
  // SPEAR vs SHIELD COUNTER MECHANIC:
  // 1) 30s Invincible Barrier nullifies ALL normal weapons (PULSE, SCATTER, ROCKET, ARC, NOVA) & spikes to 0 damage!
  // 2) Left-Tunnel Ultimate HYPER-CANON pierces & shatters Invincibility with SHIELD BREAKER critical damage!
  // ==========================================================================
  if (victim.isInvincible()) {
    if (!piercesInvincible) {
      if (world.vfx && world.vfx.spawnShieldDeflect) {
        world.vfx.spawnShieldDeflect(victim.x, victim.y - 4);
      }
      if (world.audio && world.audio.playShieldDeflect && world.player) {
        const gain =
          victim.isPlayer || attackerId === world.player.id
            ? 1
            : world.audio.spatialGain(victim.x, victim.y, world.player.x, world.player.y);
        world.audio.playShieldDeflect(gain);
      }
      if (
        victim.immuneTextCooldown <= 0 &&
        world.vfx &&
        (victim.isPlayer || (world.player && attackerId === world.player.id))
      ) {
        victim.immuneTextCooldown = 0.24;
        world.vfx.spawnFloatingText(victim.x, victim.y - 44, '🛡️ IMMUNE (0)', '#ffd43b', 15);
      }
      return 0;
    }

    // HYPER-CANON PIERCES & SHATTERS THE GOLDEN AEGIS SHIELD!
    victim.invincibleTimer = 0;
    if (world.vfx && world.vfx.spawnShieldBreaker) {
      world.vfx.spawnShieldBreaker(victim.x, victim.y);
    }
    if (world.audio && world.audio.playShieldBreaker) {
      world.audio.playShieldBreaker(1.0);
    }
    if (world.triggerHitStop) {
      world.triggerHitStop(0.075);
    }
    if (world.camera) {
      world.camera.addShake(28);
    }
    if (world.vfx) {
      world.vfx.spawnFloatingText(victim.x, victim.y - 58, '💥 SHIELD BREAKER!', '#ff1e56', 22);
    }
    if (world.onArcEvent) {
      world.onArcEvent('shield_breaker', attacker, victim.x, victim.y, victim);
    }
  }

  // STEALTH REVEAL CONDITION: Taking any damage exposes the victim for 1.5 seconds!
  victim.revealStealth(GIMMICK_CONFIG.STEALTH_REVEAL_SEC);

  // Scale incoming bot weapon damage against the human player according to selected difficulty
  // (Neon Spike hazard always deals its exact fixed damage!)
  const diffCfg = world.difficulty || DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY];
  let finalAmount = amount;
  if (
    !isSpikeHazard &&
    !piercesInvincible &&
    victim.isPlayer &&
    attackerId !== null &&
    attackerId !== undefined &&
    attackerId !== victim.id
  ) {
    finalAmount = Math.max(1, Math.round(amount * (diffCfg.botDamageToPlayerMult || 1.0)));
  }

  victim.hitFlashTimer = 0.095;
  // IMPORTANT: Never store a Friendly-Fire attacker in lastAttackerId so allies NEVER hold a grudge or attribute revenge!
  if (attackerId !== null && attackerId !== undefined && attackerId !== victim.id && !isFriendlyFire) {
    victim.lastAttackerId = attackerId;
    victim.lastAttackWeapon = weaponLabel;
    victim.lastHitTimer = 4.5;
  }

  // Armor Absorption (Quake 3 default 66% absorbed by armor; ROCKET heavy warhead shreds 100% armor first!)
  const absorbRatio =
    typeof options.armorAbsorbRatio === 'number'
      ? options.armorAbsorbRatio
      : weaponLabel === 'ROCKET'
      ? WEAPONS[2].armorAbsorbRatio || 1.0
      : COMBAT.ARMOR_ABSORB_RATIO;
  let absorbed = 0;
  if (victim.armor > 0) {
    absorbed = Math.min(victim.armor, Math.ceil(finalAmount * absorbRatio));
    victim.armor -= absorbed;
  }
  const hpDmg = Math.max(0, finalAmount - absorbed);
  victim.hp -= hpDmg;

  if (world.player && attackerId === world.player.id && !victim.isPlayer && !isSpikeHazard) {
    if (world.audio) world.audio.playHitConfirm(victim.hp <= 0);
    if (world.vfx) {
      if (isFriendlyFire) {
        world.vfx.spawnFloatingText(
          victim.x + (Math.random() - 0.5) * 16,
          victim.y - 38,
          victim.hp <= 0 ? `⚠️ TEAMKILL! -${finalAmount}` : `⚠️ ALLY HIT -${finalAmount}`,
          '#ff9d1c',
          victim.hp <= 0 ? 18 : 14
        );
      } else {
        world.vfx.spawnFloatingText(
          victim.x + (Math.random() - 0.5) * 18,
          victim.y - 34,
          piercesInvincible ? `CRIT -${finalAmount}!` : `-${finalAmount}`,
          piercesInvincible || victim.hp <= 0 ? '#ff1e56' : '#ffd43b',
          piercesInvincible || victim.hp <= 0 ? 20 : 14
        );
      }
    }
  }

  if (victim.hp <= 0) {
    if (world.vfx) {
      world.vfx.spawnExplosion(victim.x, victim.y, piercesInvincible ? 165 : 115, victim.color, piercesInvincible);
      if (isSpikeHazard) {
        world.vfx.spawnFloatingText(victim.x, victim.y - 54, '⚡ SPIKED!', '#ff6b1a', 21);
      }
    }
    killFighter(victim, attackerId, weaponLabel, world);
  }

  return finalAmount;
}

export function killFighter(victim, killerId, methodLabel, world) {
  if (!victim.alive) return;

  // Check if victim was carrying 1-of-1 Unique Weapons (ARC id=3 and/or HYPER-CANON id=5) BEFORE marking dead!
  const wasCarryingArc = Boolean(
    victim.unlocked[ARC_RELIC.WEAPON_ID] && victim.ammo[ARC_RELIC.WEAPON_ID] > 0
  );
  const arcRemainingAmmo = victim.ammo[ARC_RELIC.WEAPON_ID];
  victim.unlocked[ARC_RELIC.WEAPON_ID] = false;
  victim.ammo[ARC_RELIC.WEAPON_ID] = 0;

  const wasCarryingHyper = Boolean(
    victim.unlocked[HYPER_RELIC.WEAPON_ID] && victim.ammo[HYPER_RELIC.WEAPON_ID] > 0
  );
  const hyperRemainingAmmo = victim.ammo[HYPER_RELIC.WEAPON_ID];
  victim.unlocked[HYPER_RELIC.WEAPON_ID] = false;
  victim.ammo[HYPER_RELIC.WEAPON_ID] = 0;

  victim.invincibleTimer = 0;
  victim.alive = false;
  victim.hp = 0;
  victim.respawnTimer = COMBAT.FIGHTER_RESPAWN_SEC;
  victim.deaths++;
  victim.streak = 0;

  if (world.vfx && world.vfx.spawnArmorShatter) {
    const shatterY = Math.min(victim.y, ARENA.VOID_LIMIT_Y - 50);
    world.vfx.spawnArmorShatter(victim.x, shatterY, victim.color, victim.visor);
  }

  let killer = null;
  if (killerId !== null && killerId !== undefined && killerId !== victim.id && world.fighters) {
    killer = world.fighters.find((f) => f.id === killerId) || null;
  }

  const isTeamKill = Boolean(killer && killer.isTeammate(victim));
  const isRingOut = Boolean(methodLabel && methodLabel.includes('RING'));
  const isSpikeKill = Boolean(methodLabel && methodLabel.includes('SPIKE'));
  if (killer) {
    if (isTeamKill) {
      killer.teamKills = (killer.teamKills || 0) + 1;
    } else {
      killer.frags++;
      killer.streak++;
      if (isRingOut) {
        killer.ringOutKills++;
      }
      if (isSpikeKill) {
        killer.spikeKills = (killer.spikeKills || 0) + 1;
      }
    }
  } else {
    victim.frags = Math.max(0, victim.frags - 1);
  }

  if (world.onKill) {
    world.onKill(killer, victim, methodLabel, isTeamKill);
  }

  // Drop unique weapons on death (Ring-Out rescues HYPER-CANON to Shrine Pedestal, ARC to Top-Center!)
  if (wasCarryingHyper) {
    spawnDroppedUniqueWeapon(HYPER_RELIC.WEAPON_ID, victim, isRingOut, hyperRemainingAmmo, world);
  }
  if (wasCarryingArc) {
    spawnDroppedUniqueWeapon(ARC_RELIC.WEAPON_ID, victim, isRingOut, arcRemainingAmmo, world);
  }
}

// Helper for Map 2 Tunnel Navigation: routes bots cleanly around the solid Left/Right Tunnel Roofs via Center Junction!
function resolveTunnelWaypoint(botX, botY, goalX, goalY) {
  if (getActiveMapId() !== 'trinity') {
    return { x: goalX, y: goalY };
  }
  const goalInLeftTunnel = goalY > 2242 && goalX < 1075;
  const goalInRightTunnel = goalY > 2242 && goalX > 1725;
  const botAboveTunnelRoof = botY < 2215;

  // If goal is deep inside a 1F tunnel, but bot is up on/above the tunnel roof, drop down through Center Junction first!
  if ((goalInLeftTunnel || goalInRightTunnel) && botAboveTunnelRoof) {
    if (botX < 1120 || botX > 1680) {
      return { x: 1400, y: botY };
    }
    return { x: 1400, y: 2410 };
  }

  // If bot is currently inside a 1F tunnel (under roof), and goal is high up or in the opposite tunnel while roof blocks jump:
  const botInLeftTunnel = botY > 2230 && botX < 1075;
  const botInRightTunnel = botY > 2230 && botX > 1725;
  if ((botInLeftTunnel || botInRightTunnel) && goalY < 2215) {
    return { x: 1380, y: 2410 };
  }

  return { x: goalX, y: goalY };
}

// ============================================================================
// Quake 3 FFA + 4v4 Battlefield Conquest Squad AI
// - STRICT NON-RETALIATION: Bots NEVER target same-team allies even after taking Friendly Fire or Teamkill!
// - Conquest Objective AI: Bots advance toward unowned/threatened outposts and HOLD inside the zone for the full 10.0s capture!
// - Spear-vs-Shield Counter AI: Max Priority HYPER-CANON rush when an enemy holds 30s Invincibility!
// ============================================================================
export function computeBotControl(
  bot,
  fighters,
  pickups,
  dt,
  difficulty = DIFFICULTY_PRESETS[DEFAULT_DIFFICULTY],
  droppedWeapons = [],
  sectors = []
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

  // Ensure bots holding HYPER-CANON keep it drawn to counter enemies!
  if (bot.hasHyper() && bot.weaponId !== HYPER_RELIC.WEAPON_ID) {
    bot.weaponId = HYPER_RELIC.WEAPON_ID;
  }

  bot.ai.thinkTimer -= dt;
  bot.ai.strafeTimer -= dt;
  if (bot.ai.searchTimer > 0) bot.ai.searchTimer = Math.max(0, bot.ai.searchTimer - dt);
  if (bot.ai.suppressCooldown > 0) bot.ai.suppressCooldown = Math.max(0, bot.ai.suppressCooldown - dt);

  if (bot.ai.strafeTimer <= 0) {
    bot.ai.strafeDir = Math.random() > 0.5 ? 1 : -1;
    bot.ai.strafeTimer = 0.75 + Math.random() * 1.25;
    bot.ai.triggerResting = Math.random() < (diffCfg.burstRestChance || 0);
  }

  // Check if the target we were JUST chasing vanished into a Stealth Field!
  if (bot.ai.lastVisibleEnemyId !== null) {
    const prevTarget = fighters.find((f) => f.id === bot.ai.lastVisibleEnemyId) || null;
    if (!prevTarget || !prevTarget.alive) {
      bot.ai.lastVisibleEnemyId = null;
      bot.ai.searchTimer = 0;
      bot.ai.suppressShotsLeft = 0;
    } else if (!prevTarget.isVisibleTo(bot)) {
      // Target slipped into Digital Reeds Stealth Curtain! Trigger 1~2 suppressive shots & area search!
      bot.ai.searchTimer = GIMMICK_CONFIG.BOT_SEARCH_DURATION_SEC;
      bot.ai.suppressShotsLeft =
        GIMMICK_CONFIG.BOT_SUPPRESS_SHOTS_MIN +
        Math.floor(
          Math.random() *
            (GIMMICK_CONFIG.BOT_SUPPRESS_SHOTS_MAX - GIMMICK_CONFIG.BOT_SUPPRESS_SHOTS_MIN + 1)
        );
      bot.ai.suppressCooldown = 0.08;
      bot.ai.lastVisibleEnemyId = null;
      bot.ai.trackedTargetId = null;
    }
  }

  // Detect if ANY VISIBLE ENEMY fighter currently holds the 30s Invincibility Buff!
  let rivalInvincibleEnemy = null;
  for (let i = 0; i < fighters.length; i++) {
    const other = fighters[i];
    if (other.alive && bot.isEnemy(other) && other.isVisibleTo(bot) && other.isInvincible()) {
      rivalInvincibleEnemy = other;
      break;
    }
  }

  // 1. Select Combat Target (STRICTLY VISIBLE ENEMIES ONLY — Stealthed enemies are completely hidden!)
  let bestEnemy = null;
  let bestEnemyDist = Infinity;
  let bestEnemyScore = Infinity;
  const botCanPierce = bot.hasHyper();

  for (let i = 0; i < fighters.length; i++) {
    const other = fighters[i];
    if (!other.alive || !bot.isEnemy(other) || !other.isVisibleTo(bot)) continue;
    const d = Math.hypot(other.x - bot.x, other.y - bot.y);

    let bountyWeight = d;
    if (other.isInvincible()) {
      bountyWeight = botCanPierce ? d * 0.35 - 450 : d * 3.2 + 950;
    } else if (other.hasHyper()) {
      bountyWeight = d * 0.65;
    } else if (other.hasArc()) {
      bountyWeight = d * 0.72;
    }

    if (bountyWeight < bestEnemyScore) {
      bestEnemyScore = bountyWeight;
      bestEnemyDist = d;
      bestEnemy = other;
    }
  }

  const maxSight = diffCfg.sightRange || 900;
  const isSearchingStealth = Boolean(
    bot.ai.searchTimer > 0 &&
      Number.isFinite(bot.ai.lastKnownX) &&
      Number.isFinite(bot.ai.lastKnownY) &&
      (!bestEnemy || bestEnemyDist > 220)
  );

  if (isSearchingStealth) {
    bot.ai.trackedTargetId = null;
  } else if (bestEnemy && bestEnemyDist < maxSight * 1.15) {
    bot.ai.lastVisibleEnemyId = bestEnemy.id;
    bot.ai.lastKnownX = bestEnemy.x;
    bot.ai.lastKnownY = bestEnemy.y;
    bot.ai.searchTimer = 0;
    bot.ai.suppressShotsLeft = 0;
  }

  // 1b. Conquest Outpost Objective Selection & 10-Second Capture Hold Check
  let activeCaptureSector = null;
  let goalSector = null;
  if (bot.team && sectors && sectors.length > 0) {
    for (let i = 0; i < sectors.length; i++) {
      const s = sectors[i];
      const enemyThreateningOwned =
        s.owner === bot.team && (s.contested || (s.capturingTeam && s.capturingTeam !== bot.team));
      if ((s.owner !== bot.team || enemyThreateningOwned) && isFighterInSector(bot, s)) {
        activeCaptureSector = s;
        break;
      }
    }

    if (!activeCaptureSector && !isSearchingStealth) {
      let bestSecScore = Infinity;
      for (let i = 0; i < sectors.length; i++) {
        const s = sectors[i];
        const enemyCapturingOwned =
          s.owner === bot.team && (s.contested || (s.capturingTeam && s.capturingTeam !== bot.team));
        if (s.owner === bot.team && !enemyCapturingOwned) continue;

        const d = Math.hypot(s.x - bot.x, s.y - 24 - bot.y);
        let priorityBonus = 0;
        if (s.capturingTeam === bot.team && s.progress > 0) {
          priorityBonus += 420 + s.progress * 60;
        }
        if (enemyCapturingOwned) {
          priorityBonus += 620;
        } else if (s.owner === null) {
          priorityBonus += 340;
        } else {
          priorityBonus += 220;
        }
        if ((i + bot.id) % 3 === 0) {
          priorityBonus += 260;
        }

        const score = d - priorityBonus;
        if (score < bestSecScore) {
          bestSecScore = score;
          goalSector = s;
        }
      }
    }
  }

  // 2. Evaluate Pickup Utility + MAX-PRIORITY HYPER-CANON COUNTER RUSH when an enemy is Invincible!
  let desiredPickup = null;
  let chasingContestedRelic = false;
  let chasingUltimateCounter = false;
  const needsHealth = bot.hp < 95 && !bot.isInvincible();
  const criticalHealth = bot.hp < 55 && !bot.isInvincible();
  const onlyBasicGun = bot.weaponId === 0 && Math.random() < (diffCfg.highJumpGreed || 0.7);
  const urgentHyperCounter = Boolean(rivalInvincibleEnemy && !bot.hasHyper());

  const lockedInCaptureZone = Boolean(activeCaptureSector && !criticalHealth && !urgentHyperCounter);

  // 2a. Check Dropped Unique Weapons
  if (!lockedInCaptureZone && !isSearchingStealth && droppedWeapons && droppedWeapons.length > 0) {
    let bestDrop = null;
    let bestDropScore = Infinity;
    for (let i = 0; i < droppedWeapons.length; i++) {
      const dw = droppedWeapons[i];
      const dist = Math.hypot(dw.x - bot.x, dw.y - bot.y);
      if (dw.weaponId === HYPER_RELIC.WEAPON_ID && !bot.hasHyper()) {
        const bonus = urgentHyperCounter
          ? HYPER_RELIC.BOT_COUNTER_INVINCIBLE_BONUS
          : HYPER_RELIC.BOT_BASE_BONUS;
        if (urgentHyperCounter || (!criticalHealth && dist < 1750)) {
          const score = dist - bonus;
          if (score < bestDropScore) {
            bestDropScore = score;
            bestDrop = dw;
          }
        }
      } else if (dw.weaponId === ARC_RELIC.WEAPON_ID && !bot.hasArc() && !criticalHealth && dist < 1350) {
        const score = dist - ARC_RELIC.BOT_UTILITY_BONUS;
        if (score < bestDropScore) {
          bestDropScore = score;
          bestDrop = dw;
        }
      }
    }

    if (bestDrop) {
      desiredPickup = bestDrop;
      chasingContestedRelic = true;
      if (bestDrop.weaponId === HYPER_RELIC.WEAPON_ID && urgentHyperCounter) {
        chasingUltimateCounter = true;
      }
    }
  }

  // 2b. Check Arena Spawn Pads
  if (
    !lockedInCaptureZone &&
    !isSearchingStealth &&
    !chasingUltimateCounter &&
    (!chasingContestedRelic || urgentHyperCounter) &&
    (urgentHyperCounter || needsHealth || onlyBasicGun || bestEnemyDist > 760 || !bot.hasArc() || !bot.hasHyper())
  ) {
    let bestPadScore = desiredPickup
      ? Math.hypot(desiredPickup.x - bot.x, desiredPickup.y - bot.y) - ARC_RELIC.BOT_UTILITY_BONUS
      : Infinity;

    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      if (!p.active) continue;

      const isHyperPad = p.kind === 'weapon' && p.weaponId === HYPER_RELIC.WEAPON_ID;
      const isInvinciblePad = p.kind === 'invincible';
      const isUniqueArcPad = p.kind === 'weapon' && p.weaponId === ARC_RELIC.WEAPON_ID;
      const isHighValueRelic = isHyperPad || isInvinciblePad || isUniqueArcPad;

      if (isHyperPad && bot.hasHyper()) continue;
      if (isInvinciblePad && bot.isInvincible()) continue;

      if (!isHighValueRelic) {
        if (urgentHyperCounter) continue;
        if (needsHealth && p.kind !== 'health' && p.kind !== 'armor') continue;
        if (!needsHealth && !onlyBasicGun && bestEnemyDist <= 760) continue;
        if (!needsHealth && onlyBasicGun && p.kind !== 'weapon') continue;
      } else if (criticalHealth && !(isHyperPad && urgentHyperCounter) && !isInvinciblePad) {
        continue;
      }

      const d = Math.hypot(p.x - bot.x, p.y - bot.y);
      if (bot.team && !urgentHyperCounter && d > 1350 && !needsHealth) continue;

      let tierBonus = 0;
      if (isHyperPad) {
        tierBonus = urgentHyperCounter
          ? HYPER_RELIC.BOT_COUNTER_INVINCIBLE_BONUS
          : HYPER_RELIC.BOT_BASE_BONUS;
      } else if (isInvinciblePad) {
        tierBonus = 1750;
      } else if (isUniqueArcPad) {
        tierBonus = ARC_RELIC.BOT_UTILITY_BONUS;
      } else if (p.kind === 'weapon') {
        tierBonus = p.weaponId * 110 * (diffCfg.highJumpGreed || 0.7);
      }

      const score = d - tierBonus;
      if (score < bestPadScore) {
        bestPadScore = score;
        desiredPickup = p;
        if (isHyperPad && urgentHyperCounter) {
          chasingUltimateCounter = true;
          chasingContestedRelic = true;
        } else if (isHighValueRelic && d < 1250) {
          chasingContestedRelic = true;
        }
      }
    }
  }

  // 3. Movement: Conquest 10s Zone Hold -> Stealth Last-Known Search -> Priority Pickup -> Conquest Advance -> Combat Strafe
  if (lockedInCaptureZone && activeCaptureSector) {
    const safeHalf = Math.max(40, activeCaptureSector.halfW - 48);
    const offsetFromCenter = bot.x - activeCaptureSector.x;
    if (offsetFromCenter < -safeHalf) {
      ctrl.moveX = 1;
    } else if (offsetFromCenter > safeHalf) {
      ctrl.moveX = -1;
    } else if (bestEnemy && bestEnemyDist < 680) {
      ctrl.moveX = bot.ai.strafeDir * 0.75;
      if (bot.onGround && Math.random() < 0.03) {
        ctrl.jumpPressed = true;
      }
    } else {
      ctrl.moveX = Math.abs(offsetFromCenter) > 28 ? -Math.sign(offsetFromCenter) * 0.5 : 0;
    }
  } else if (isSearchingStealth) {
    // Search around the last seen coordinates where the enemy vanished into stealth!
    const wp = resolveTunnelWaypoint(bot.x, bot.y, bot.ai.lastKnownX, bot.ai.lastKnownY);
    const dx = wp.x - bot.x;
    const dy = wp.y - bot.y;
    if (Math.abs(dx) > 125) {
      ctrl.moveX = Math.sign(dx);
    } else {
      // Sweep back and forth across the Stealth Reeds looking for the hidden target!
      ctrl.moveX = bot.ai.strafeDir * 0.85;
    }
    if (dy < -80 && bot.onGround && Math.random() < 0.08) {
      ctrl.jumpPressed = true;
    } else if (dy > 140 && bot.onGround && Math.random() < 0.06) {
      ctrl.dropDown = true;
    }
  } else if (
    desiredPickup &&
    (chasingUltimateCounter ||
      chasingContestedRelic ||
      needsHealth ||
      (onlyBasicGun && Math.hypot(desiredPickup.x - bot.x, desiredPickup.y - bot.y) < 750) ||
      (!goalSector && bestEnemyDist > 680))
  ) {
    const wp = resolveTunnelWaypoint(bot.x, bot.y, desiredPickup.x, desiredPickup.y);
    const dx = wp.x - bot.x;
    const dy = wp.y - 26 - bot.y;
    ctrl.moveX = Math.abs(dx) > 16 ? Math.sign(dx) : 0;

    const inCappedTunnel =
      getActiveMapId() === 'trinity' && bot.y > 2230 && (bot.x < 1075 || bot.x > 1725);
    const highJumpChance = chasingUltimateCounter
      ? 0.36
      : chasingContestedRelic
      ? 0.28
      : 0.09 * (diffCfg.highJumpGreed || 0.7);

    if (
      !inCappedTunnel &&
      dy < -160 &&
      bot.highJumpCooldown <= 0 &&
      bot.fuel >= PHYSICS.HIGH_JUMP_FUEL_COST &&
      Math.random() < highJumpChance
    ) {
      ctrl.highJumpPressed = true;
    } else if (!inCappedTunnel && dy < -50 && bot.onGround) {
      ctrl.jumpPressed = true;
    } else if (dy > 110 && bot.onGround) {
      ctrl.dropDown = true;
    }

    if (
      (chasingUltimateCounter || chasingContestedRelic) &&
      Math.abs(dx) > 175 &&
      Math.abs(dy) < 130 &&
      bot.boostDashCooldown <= 0 &&
      bot.fuel > (chasingUltimateCounter ? 35 : 55) &&
      Math.random() < (chasingUltimateCounter ? 0.16 : 0.06)
    ) {
      ctrl.boostPressed = true;
    }
  } else if (goalSector && (!bestEnemy || bestEnemyDist > 360)) {
    const dx = goalSector.x - bot.x;
    const dy = goalSector.y - 26 - bot.y;
    ctrl.moveX = Math.abs(dx) > 22 ? Math.sign(dx) : 0;

    if (
      dy < -170 &&
      bot.highJumpCooldown <= 0 &&
      bot.fuel >= PHYSICS.HIGH_JUMP_FUEL_COST &&
      Math.random() < 0.18
    ) {
      ctrl.highJumpPressed = true;
    } else if (dy < -52 && bot.onGround) {
      ctrl.jumpPressed = true;
    } else if (dy > 115 && bot.onGround) {
      ctrl.dropDown = true;
    }

    if (
      Math.abs(dx) > 260 &&
      Math.abs(dy) < 150 &&
      bot.boostDashCooldown <= 0 &&
      bot.fuel > 52 &&
      Math.random() < 0.06
    ) {
      ctrl.boostPressed = true;
    }
  } else if (bestEnemy) {
    const wp = resolveTunnelWaypoint(bot.x, bot.y, bestEnemy.x, bestEnemy.y);
    const dx = wp.x - bot.x;
    const dy = wp.y - bot.y;
    const enemyUnbreakableForBot = bestEnemy.isInvincible() && !botCanPierce;
    const preferredRange = enemyUnbreakableForBot
      ? 620
      : bot.weaponId === 1
      ? 180
      : bot.weaponId === 3
      ? 340
      : 440;

    if (Math.abs(dx) > preferredRange + 80) {
      ctrl.moveX = Math.sign(dx);
    } else if (Math.abs(dx) < preferredRange - 90) {
      ctrl.moveX = -Math.sign(dx);
    } else {
      ctrl.moveX = bot.ai.strafeDir;
    }

    const inCappedTunnel =
      getActiveMapId() === 'trinity' && bot.y > 2230 && (bot.x < 1075 || bot.x > 1725);

    if (
      !inCappedTunnel &&
      dy < -210 &&
      bot.highJumpCooldown <= 0 &&
      bot.fuel >= 45 &&
      Math.random() < 0.04 * (diffCfg.highJumpGreed || 0.7)
    ) {
      ctrl.highJumpPressed = true;
    } else if (!inCappedTunnel && dy < -75 && bot.onGround && Math.random() < 0.1) {
      ctrl.jumpPressed = true;
    } else if (dy > 180 && bot.onGround && Math.random() < 0.06) {
      ctrl.dropDown = true;
    }

    if (
      bestEnemyDist < 480 &&
      bot.boostDashCooldown <= 0 &&
      bot.fuel > 68 &&
      Math.random() < 0.018 * (diffCfg.highJumpGreed || 0.6)
    ) {
      ctrl.boostPressed = true;
    }
  }

  // Edge Ring-Out Avoidance on Floor 1 outer pits
  const activeMap = getActiveMapId();
  const safeLedgeX = activeMap === 'trinity' ? 198 : activeMap === 'conquest' ? 210 : 270;
  if (bot.x < safeLedgeX) {
    ctrl.moveX = 1;
    if (!bot.onGround && bot.boostDashCooldown <= 0 && bot.fuel >= PHYSICS.BOOST_DASH_COST) {
      ctrl.boostPressed = true;
    }
  } else if (bot.x > ARENA.WIDTH - safeLedgeX) {
    ctrl.moveX = -1;
    if (!bot.onGround && bot.boostDashCooldown <= 0 && bot.fuel >= PHYSICS.BOOST_DASH_COST) {
      ctrl.boostPressed = true;
    }
  }

  // 4. Optional Mid-Air Hover Control
  if (!bot.onGround && bot.vy > PHYSICS.LETHAL_FALL_SPEED && bestEnemy && bestEnemyDist < 420 && bot.fuel > 65) {
    if (bot.y < bestEnemy.y - 40 && Math.random() < 0.25) {
      ctrl.boostHeld = true;
    }
  }

  // 5. Humanized Bot Aiming & Stealth Last-Known Suppressive Fire (1~2 blind check shots!)
  if (isSearchingStealth) {
    // Aim toward the last seen Stealth Zone coordinates and fire 1~2 suppressive probing shots!
    const wSpec = WEAPONS[bot.weaponId];
    const searchSpreadX = Math.sin(performance.now() * 0.007 + bot.id) * 42;
    const targetX = bot.ai.lastKnownX + searchSpreadX;
    const targetY = bot.ai.lastKnownY - 6;
    const distToLast = Math.hypot(targetX - bot.x, targetY - (bot.y - 6));

    const desiredAngle = Math.atan2(targetY - (bot.y - 6), targetX - bot.x);
    const diff = normalizeAngleDiff(desiredAngle, bot.aimAngle);
    ctrl.aimAngle = bot.aimAngle + diff * Math.min(1, dt * (diffCfg.turnSpeed || 5.8));

    const safeSplash = (wSpec.splashRadius || 0) === 0 || distToLast > 125;
    const hasSight = hasClearLineOfSight(bot.x, bot.y - 6, targetX, targetY);
    if (
      bot.ai.suppressShotsLeft > 0 &&
      bot.ai.suppressCooldown <= 0 &&
      bot.fireCooldown <= 0 &&
      Math.abs(diff) < 0.45 &&
      distToLast < maxSight &&
      safeSplash &&
      hasSight
    ) {
      ctrl.firing = true;
      bot.ai.suppressShotsLeft--;
      bot.ai.suppressCooldown = 0.36;
    }
  } else if (bestEnemy && bestEnemyDist < maxSight) {
    const wSpec = WEAPONS[bot.weaponId];
    const baseLag = diffCfg.aimLagSec ?? 0.33;
    const targetSpeed = Math.hypot(bestEnemy.vx, bestEnemy.vy);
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

    if (bot.ai.trackedTargetId !== bestEnemy.id || !Number.isFinite(bot.ai.perceivedX)) {
      bot.ai.trackedTargetId = bestEnemy.id;
      bot.ai.perceivedX = laggedX;
      bot.ai.perceivedY = laggedY;
    } else {
      const trackAlpha = Math.min(1, dt / Math.max(0.12, effectiveLag * 0.65));
      bot.ai.perceivedX += (laggedX - bot.ai.perceivedX) * trackAlpha;
      bot.ai.perceivedY += (laggedY - bot.ai.perceivedY) * trackAlpha;
    }

    const handSway = 0.06 * Math.sin(performance.now() * 0.0042 + bot.id * 1.7);
    const desiredAngle = Math.atan2(bot.ai.perceivedY - 6 - (bot.y - 6), bot.ai.perceivedX - bot.x) + handSway;

    const diff = normalizeAngleDiff(desiredAngle, bot.aimAngle);
    ctrl.aimAngle = bot.aimAngle + diff * Math.min(1, dt * (diffCfg.turnSpeed || 5.8));

    const inEffectiveRange =
      wSpec.type === 'lightning' ? bestEnemyDist <= wSpec.range : bestEnemyDist <= maxSight;
    const safeSplash = (wSpec.splashRadius || 0) === 0 || bestEnemyDist > 115;
    const alignedEnough = Math.abs(diff) < 0.52;
    const hasSight = hasClearLineOfSight(bot.x, bot.y - 6, bot.ai.perceivedX, bot.ai.perceivedY - 6);
    const futilityHoldFire = bestEnemy.isInvincible() && !wSpec.piercesInvincible && chasingUltimateCounter;

    if (inEffectiveRange && safeSplash && alignedEnough && hasSight && !bot.ai.triggerResting && !futilityHoldFire) {
      ctrl.firing = true;
    }
  } else if (Math.abs(ctrl.moveX) > 0.1) {
    ctrl.aimAngle = ctrl.moveX > 0 ? 0 : Math.PI;
  }

  return ctrl;
}
