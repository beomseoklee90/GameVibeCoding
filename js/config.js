// Game Balance, Physics Constants, Weapon Specs (including BFG-class HYPER-CANON),
// Multi-Map Definitions (Map 1: 5F Coliseum Spire, Map 2: Trinity Crossroads), and AI Difficulty Presets

export const ARENA = {
  WIDTH: 2800,
  HEIGHT: 2600,
  FLOOR_Y: 2440,
  VOID_LIMIT_Y: 2780, // Ring-out boundary
  FRAG_LIMIT: 15,
};

export const PHYSICS = {
  GRAVITY: 1480,
  MOVE_ACCEL: 3200,
  AIR_ACCEL: 2100,
  MAX_RUN_SPEED: 430,
  GROUND_FRICTION: 11.5,
  AIR_DRAG: 1.35,

  JUMP_VEL: -760,
  HIGH_JUMP_VEL: -1480,
  HIGH_JUMP_FUEL_COST: 28,
  HIGH_JUMP_COOLDOWN: 1.35,

  // Booster & Retro-thrust landing
  MAX_FUEL: 100,
  FUEL_REGEN_GROUND: 52,
  FUEL_REGEN_AIR: 24,
  BOOST_DASH_IMPULSE: 820,
  BOOST_DASH_COST: 30,
  BOOST_DASH_COOLDOWN: 0.28,
  // Continuous retro-thrust burn when holding boost while falling
  RETRO_UP_ACCEL: 3400,
  RETRO_FUEL_PER_SEC: 48,

  // Visual High-Speed Descent Thresholds (px/s downward vy)
  WARN_FALL_SPEED: 920,
  LETHAL_FALL_SPEED: 1220,
  MAX_FALL_SPEED: 1850,
};

export const COMBAT = {
  MAX_HP: 200,
  MAX_ARMOR: 100,
  SPAWN_HP: 200,
  SPAWN_ARMOR: 100,
  ARMOR_ABSORB_RATIO: 0.66, // Armor absorbs 66% of incoming hit until depleted
  PICKUP_RESPAWN_SEC: 15.0,
  FIGHTER_RESPAWN_SEC: 2.4,
  INVINCIBLE_DURATION_SEC: 30.0, // 30s Golden Aegis Invincibility Buff (Map 2 Right Tunnel)
  INVINCIBLE_RESPAWN_SEC: 38.0,  // Cooldown before Invincible Core re-materializes
};

export const AIM_ASSIST = {
  MAX_RANGE: 580,               // Close-to-mid combat auto-aim range
  TOUCH_MAX_CONE_RAD: 1.15,     // ~66° half-cone when pushing mobile aim stick
  MOUSE_MAX_CONE_RAD: 0.62,     // ~35° half-cone around PC mouse cursor ray
  ROCKET_MANUAL_PRIORITY: true, // Multi-Rocket (id=2) keeps manual aim priority so ground Rocket Jumps work seamlessly
};

export const WEAPONS = [
  {
    id: 0,
    key: '1',
    code: 'PULSE',
    name: '펄스 기관총',
    color: '#e8f1ff',
    fireInterval: 0.088,
    damage: 17,
    speed: 1450,
    spread: 0.048,
    pellets: 1,
    knockback: 130,
    recoil: 45,
    hitStop: 0,
    shake: 2.2,
    infinite: true,
    pickupAmmo: 0,
    maxAmmo: 999,
    shellCasing: true,
    type: 'bullet',
  },
  {
    id: 1,
    key: '2',
    code: 'SCATTER',
    name: '산탄 블래스터',
    color: '#ff9d1c',
    fireInterval: 0.62,
    damage: 19, // x8 pellets = 152 burst
    speed: 1320,
    spread: 0.24,
    pellets: 8,
    life: 0.44,
    knockback: 145,
    recoil: 310,
    hitStop: 0.038,
    shake: 9.5,
    infinite: false,
    pickupAmmo: 16,
    maxAmmo: 36,
    shellCasing: true,
    type: 'shotgun',
  },
  {
    id: 2,
    key: '3',
    code: 'ROCKET',
    name: '멀티 로켓',
    color: '#ff3b5c',
    fireInterval: 0.78,
    damage: 58, // x3 volley burst
    splashRadius: 155,
    speed: 980,
    spread: 0.085,
    burstCount: 3,
    knockback: 640,
    recoil: 260,
    hitStop: 0.044,
    shake: 14.0,
    infinite: false,
    pickupAmmo: 12,
    maxAmmo: 30,
    shellCasing: false,
    type: 'rocket',
  },
  {
    id: 3,
    key: '4',
    code: 'ARC',
    name: '아크 라이트닝',
    color: '#00e5ff',
    fireInterval: 0.055,
    damage: 15,
    range: 575,
    knockback: 100,
    recoil: 20,
    hitStop: 0,
    shake: 3.2,
    infinite: false,
    uniqueRelic: true, // Map-wide 1-of-1 Unique contested weapon!
    pickupAmmo: 140,
    maxAmmo: 220,
    shellCasing: false,
    type: 'lightning',
  },
  {
    id: 4,
    key: '5',
    code: 'NOVA',
    name: '호밍 노바',
    color: '#ffd43b',
    fireInterval: 1.15,
    damage: 135,
    splashRadius: 230,
    speed: 680,
    turnRate: 4.2,
    knockback: 880,
    recoil: 350,
    hitStop: 0.05,
    shake: 20.0,
    infinite: false,
    pickupAmmo: 5,
    maxAmmo: 12,
    shellCasing: false,
    type: 'nova',
  },
  {
    id: 5,
    key: '6',
    code: 'HYPER',
    name: '하이퍼 캐논',
    color: '#ff1e56',
    fireInterval: 1.25,
    damage: 340, // BFG-class lethal critical burst — pierces & shatters 30s Invincibility!
    splashRadius: 265,
    speed: 820,
    spread: 0,
    knockback: 980,
    recoil: 410,
    hitStop: 0.065,
    shake: 25.0,
    infinite: false,
    uniqueRelic: true,         // 1-of-1 Unique Ultimate Weapon in Map 2 Left Tunnel!
    piercesInvincible: true,   // Spear vs Shield counter: ignores & shatters 30s Invincible Barrier!
    map2Exclusive: true,
    pickupAmmo: 4,
    maxAmmo: 6,
    shellCasing: false,
    type: 'hyper',
  },
];

export const ARC_RELIC = {
  WEAPON_ID: 3,
  SHRINE_X: 1400,
  SHRINE_Y: 1500,
  DROP_MIN_AMMO: 85,
  PICKUP_GRACE_SEC: 0.32,
  BOT_UTILITY_BONUS: 1250,
};

export const HYPER_RELIC = {
  WEAPON_ID: 5,
  SHRINE_X: 280,             // Left Crimson Tunnel End Pedestal
  SHRINE_Y: 2440,
  DROP_MIN_AMMO: 3,
  PICKUP_GRACE_SEC: 0.32,
  BOT_BASE_BONUS: 1550,
  BOT_COUNTER_INVINCIBLE_BONUS: 5200, // MAX priority when any rival activates 30s Invincibility!
};

// ============================================================================
// MAP 01: COLISEUM SPIRE (Original 5-Floor Vertical VR Arena)
// ============================================================================
const MAP1_PLATFORMS = [
  // Floor 1: Main Coliseum Deck (with side ring-out pits!)
  { x: 240, y: 2440, w: 940, h: 48, tier: 1, solid: true, label: '1F WEST DECK' },
  { x: 1280, y: 2380, w: 240, h: 36, tier: 1, solid: false, label: '1F BRIDGE' },
  { x: 1620, y: 2440, w: 940, h: 48, tier: 1, solid: true, label: '1F EAST DECK' },

  // Floor 2: Tactical Low-Mid Galleries (y ~ 2000)
  { x: 140, y: 2040, w: 500, h: 28, tier: 2, solid: false, label: '2F FLANK L' },
  { x: 850, y: 1980, w: 430, h: 28, tier: 2, solid: false, label: '2F INNER L' },
  { x: 1520, y: 1980, w: 430, h: 28, tier: 2, solid: false, label: '2F INNER R' },
  { x: 2160, y: 2040, w: 500, h: 28, tier: 2, solid: false, label: '2F FLANK R' },

  // Floor 3: Mid-Air Combat Rings (y ~ 1540)
  { x: 360, y: 1560, w: 540, h: 28, tier: 3, solid: false, label: '3F NORTH-W' },
  { x: 1120, y: 1500, w: 560, h: 32, tier: 3, solid: true, label: '3F CORE HUB' },
  { x: 1900, y: 1560, w: 540, h: 28, tier: 3, solid: false, label: '3F NORTH-E' },

  // Floor 4: High-Altitude Sniper Spires (y ~ 1060)
  { x: 200, y: 1100, w: 440, h: 26, tier: 4, solid: false, label: '4F SKY L' },
  { x: 780, y: 1040, w: 420, h: 26, tier: 4, solid: false, label: '4F MID L' },
  { x: 1600, y: 1040, w: 420, h: 26, tier: 4, solid: false, label: '4F MID R' },
  { x: 2160, y: 1100, w: 440, h: 26, tier: 4, solid: false, label: '4F SKY R' },

  // Floor 5: Apex Nova Crown (y ~ 580)
  { x: 600, y: 660, w: 340, h: 24, tier: 5, solid: false, label: '5F WING L' },
  { x: 1150, y: 560, w: 500, h: 30, tier: 5, solid: false, label: '5F APEX CROWN' },
  { x: 1860, y: 660, w: 340, h: 24, tier: 5, solid: false, label: '5F WING R' },
];

const MAP1_PICKUPS = [
  // Floor 1 Pads
  { x: 520, y: 2440, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 2280, y: 2440, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 960, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },
  { x: 1840, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },
  { x: 1400, y: 2380, kind: 'armor', amount: 75, label: '+75 ARMOR' },

  // Floor 2 Pads
  { x: 390, y: 2040, kind: 'armor', amount: 60, label: '+60 ARMOR' },
  { x: 1065, y: 1980, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 1735, y: 1980, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 2410, y: 2040, kind: 'armor', amount: 60, label: '+60 ARMOR' },

  // Floor 3 Pads (Center 3F CORE HUB hosts the ONLY ARC LIGHTNING Shrine)
  { x: 630, y: 1560, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 1400, y: 1500, kind: 'weapon', weaponId: 3, uniqueArc: true, label: '★ UNIQUE ARC' },
  { x: 2170, y: 1560, kind: 'health', amount: 100, label: '+100 HP' },

  // Floor 4 Pads
  { x: 420, y: 1100, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 990, y: 1040, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },
  { x: 1810, y: 1040, kind: 'health', amount: 120, label: 'MEGA HP' },
  { x: 2380, y: 1100, kind: 'weapon', weaponId: 2, label: 'ROCKET' },

  // Floor 5 Apex Pads
  { x: 770, y: 660, kind: 'armor', amount: 100, label: 'APEX ARMOR' },
  { x: 1400, y: 560, kind: 'weapon', weaponId: 4, label: 'HOMING NOVA' },
  { x: 2030, y: 660, kind: 'health', amount: 120, label: 'APEX HP' },
];

const MAP1_SPAWNS = [
  { x: 440, y: 2360 },
  { x: 2360, y: 2360 },
  { x: 380, y: 1960 },
  { x: 2420, y: 1960 },
  { x: 620, y: 1480 },
  { x: 2180, y: 1480 },
  { x: 980, y: 960 },
  { x: 1820, y: 960 },
];

// ============================================================================
// MAP 02: TRINITY CROSSROADS // 삼거리 공방전 (Symmetric 3-Way Counter-Gimmick Map)
// - Center Spawn Bay (x: 1080..1720): Narrow ground corridor entry, OPEN SKY CHIMNEY straight above
//   so fighters can HI-JUMP / Boost vertically to escape spawn-camping onto 2F~5F!
// - Left Crimson Tunnel (x: 180..1080, ceiling y=2220): Tight corridor ending at 1-of-1 HYPER-CANON!
//   (Outer pit x < 180 allows Ring-Out; if HYPER-CANON carrier rings out, respawns at Left Pedestal x=280!)
// - Right Gold/Cyan Tunnel (x: 1720..2620, ceiling y=2220): Tight corridor ending at 30s INVINCIBLE CORE!
// ============================================================================
const MAP2_PLATFORMS = [
  // 1F Left Crimson Weapon Tunnel Floor + Hard Tunnel Ceiling (height 220px tight corridor!)
  { x: 180, y: 2440, w: 880, h: 48, tier: 1, solid: true, theme: 'crimson', label: '1F WEST HYPER TUNNEL' },
  { x: 180, y: 2210, w: 910, h: 36, tier: 2, solid: true, blockBottom: true, theme: 'crimson', label: '2F WEST TUNNEL ROOF' },

  // 1F Center Spawn Corridor (OPEN CEILING between x=1090..1710 so HI-JUMP escapes straight up!)
  { x: 1060, y: 2440, w: 680, h: 48, tier: 1, solid: true, theme: 'cyan', label: '1F CENTER SPAWN JUNCTION' },

  // 1F Right Gold/Cyan Aegis Tunnel Floor + Hard Tunnel Ceiling (height 220px tight corridor!)
  { x: 1740, y: 2440, w: 880, h: 48, tier: 1, solid: true, theme: 'gold', label: '1F EAST AEGIS TUNNEL' },
  { x: 1710, y: 2210, w: 910, h: 36, tier: 2, solid: true, blockBottom: true, theme: 'gold', label: '2F EAST TUNNEL ROOF' },

  // 2.5F Escape Step-Platforms flanking the Open Central Chimney (easy vertical breakout from Center!)
  { x: 1210, y: 1960, w: 380, h: 26, tier: 2, solid: false, label: '2F CHIMNEY ESCAPE PAD' },
  { x: 560, y: 1860, w: 460, h: 28, tier: 2, solid: false, theme: 'crimson', label: '2F WEST OVERLOOK' },
  { x: 1780, y: 1860, w: 460, h: 28, tier: 2, solid: false, theme: 'gold', label: '2F EAST OVERLOOK' },

  // 3F Trinity Aerial Hub & Flank Bridges (y ~ 1500)
  { x: 260, y: 1520, w: 480, h: 28, tier: 3, solid: false, theme: 'crimson', label: '3F CRIMSON BALCONY' },
  { x: 1120, y: 1500, w: 560, h: 32, tier: 3, solid: true, label: '3F TRINITY CORE HUB' },
  { x: 2060, y: 1520, w: 480, h: 28, tier: 3, solid: false, theme: 'gold', label: '3F AEGIS BALCONY' },

  // 4F High Tactical Catwalks (y ~ 1060)
  { x: 640, y: 1080, w: 460, h: 26, tier: 4, solid: false, label: '4F UPPER WEST' },
  { x: 1700, y: 1080, w: 460, h: 26, tier: 4, solid: false, label: '4F UPPER EAST' },

  // 5F Apex Crown Overlook (y ~ 620)
  { x: 1140, y: 620, w: 520, h: 30, tier: 5, solid: false, label: '5F TRINITY APEX' },
];

const MAP2_PICKUPS = [
  // ★ LEFT CRIMSON TUNNEL END: 1-of-1 Ultimate Shield-Piercing HYPER-CANON!
  {
    x: HYPER_RELIC.SHRINE_X,
    y: HYPER_RELIC.SHRINE_Y,
    kind: 'weapon',
    weaponId: 5,
    uniqueHyper: true,
    label: '★ HYPER-CANON',
  },
  // Mid-left tunnel support pack
  { x: 760, y: 2440, kind: 'armor', amount: 65, label: '+65 ARMOR' },

  // ★ RIGHT GOLD/CYAN TUNNEL END: 30-Second Invincible Buff Core!
  {
    x: 2520,
    y: 2440,
    kind: 'invincible',
    duration: COMBAT.INVINCIBLE_DURATION_SEC,
    respawnSec: COMBAT.INVINCIBLE_RESPAWN_SEC,
    label: '★ 30s INVINCIBLE CORE',
  },
  // Mid-right tunnel support pack
  { x: 2040, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },

  // Center Escape Chimney & Tunnel Roof Pickups
  { x: 1400, y: 1960, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 520, y: 2210, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 2280, y: 2210, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 790, y: 1860, kind: 'health', amount: 90, label: '+90 HP' },
  { x: 2010, y: 1860, kind: 'armor', amount: 80, label: '+80 ARMOR' },

  // 3F Aerial Hub (1-of-1 ARC Lightning + Sustain)
  { x: 500, y: 1520, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 1400, y: 1500, kind: 'weapon', weaponId: 3, uniqueArc: true, label: '★ UNIQUE ARC' },
  { x: 2300, y: 1520, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },

  // 4F & 5F High-Altitude Power Pads
  { x: 870, y: 1080, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 1930, y: 1080, kind: 'health', amount: 120, label: 'MEGA HP' },
  { x: 1400, y: 620, kind: 'weapon', weaponId: 4, label: 'HOMING NOVA' },
];

// Center Spawn Junction + Chimney Escape Spawns (keeps spawns centered for 3-way clash while preventing roof-trap!)
const MAP2_SPAWNS = [
  { x: 1240, y: 2360 },
  { x: 1400, y: 2360 },
  { x: 1560, y: 2360 },
  { x: 1320, y: 1890 },
  { x: 1480, y: 1890 },
  { x: 1240, y: 1420 },
  { x: 1560, y: 1420 },
];

export const MAPS = {
  coliseum: {
    id: 'coliseum',
    num: '01',
    shortLabel: 'MAP 01: 콜로세움',
    title: 'COLISEUM SPIRE',
    krTitle: '5층 수직 콜로세움',
    desc: '표준 5층 오픈 아레나 · 중앙 3F 유니크 ARC 쟁탈전 & 최상층 호밍 노바',
    badgeColor: '#00e5ff',
    platforms: MAP1_PLATFORMS,
    pickups: MAP1_PICKUPS,
    spawns: MAP1_SPAWNS,
    zones: null,
  },
  trinity: {
    id: 'trinity',
    num: '02',
    shortLabel: 'MAP 02: 삼거리 공방',
    title: 'TRINITY CROSSROADS',
    krTitle: '삼거리 공방전 (창 vs 방패)',
    desc: '중앙 개방형 탈출 통로 · 좌측 붉은 터널 [결전무기 HYPER-CANON] vs 우측 황금 터널 [30초 무적 코어]',
    badgeColor: '#ff2a54',
    platforms: MAP2_PLATFORMS,
    pickups: MAP2_PICKUPS,
    spawns: MAP2_SPAWNS,
    zones: {
      leftTunnel: { x: 180, y: 2246, w: 880, h: 194, color: '#ff1e56', label: '◀ HYPER-CANON ZONE [SHIELD BREAKER]' },
      centerBay: { x: 1090, y: 1960, w: 620, h: 480, color: '#00e5ff', label: '▲ OPEN SKY ESCAPE CHIMNEY ▲' },
      rightTunnel: { x: 1740, y: 2246, w: 880, h: 194, color: '#ffd43b', label: '30s INVINCIBLE CORE ZONE ▶' },
    },
  },
};

export const MAP_ORDER = ['coliseum', 'trinity'];
export const DEFAULT_MAP_ID = 'coliseum';

// Live Active Arrays mutated in-place by setActiveMap() so all modules share the current map seamlessly!
export const PLATFORMS = [...MAP1_PLATFORMS];
export const PICKUP_PADS = [...MAP1_PICKUPS];
export const SPAWN_POINTS = [...MAP1_SPAWNS];

let currentMapId = DEFAULT_MAP_ID;

export function getActiveMapId() {
  return currentMapId;
}

export function getActiveMap() {
  return MAPS[currentMapId] || MAPS[DEFAULT_MAP_ID];
}

export function setActiveMap(mapId) {
  const next = MAPS[mapId] ? mapId : DEFAULT_MAP_ID;
  currentMapId = next;
  const spec = MAPS[next];

  PLATFORMS.length = 0;
  PLATFORMS.push(...spec.platforms);

  PICKUP_PADS.length = 0;
  PICKUP_PADS.push(...spec.pickups);

  SPAWN_POINTS.length = 0;
  SPAWN_POINTS.push(...spec.spawns);

  return spec;
}

export const BOT_ROSTER = [
  { name: 'VORTEX-9', color: '#ff3b5c', visor: '#ffd43b', skill: 0.86 },
  { name: 'AERO-K', color: '#ff9d1c', visor: '#00e5ff', skill: 0.78 },
  { name: 'TITAN-X', color: '#a3ff2e', visor: '#ff2a54', skill: 0.72 },
  { name: 'ZERO-G', color: '#ff52d9', visor: '#ffffff', skill: 0.82 },
];

export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: 'EASY',
    krLabel: '입문 (EASY)',
    badgeColor: '#16f48b',
    desc: '봇 조준 지연 0.40초 · 사격 오차 ±14° · 공격력 55% (편안하게 즐기는 도파민 학살 모드)',
    aimLagSec: 0.4,
    fireSpreadDeg: 14.0,
    turnSpeed: 4.4,
    fireRateMult: 2.0,
    burstRestChance: 0.45,
    botDamageToPlayerMult: 0.55,
    moveSpeedMult: 0.78,
    sightRange: 720,
    highJumpGreed: 0.35,
  },
  normal: {
    id: 'normal',
    label: 'NORMAL',
    krLabel: '표준 (NORMAL)',
    badgeColor: '#00e5ff',
    desc: '봇 조준 지연 0.33초 · 사격 오차 ±10.5° · 공격력 78% (부스터로 봇 탄막 회피 가능 · 추천)',
    aimLagSec: 0.33,
    fireSpreadDeg: 10.5,
    turnSpeed: 5.8,
    fireRateMult: 1.45,
    burstRestChance: 0.25,
    botDamageToPlayerMult: 0.78,
    moveSpeedMult: 0.9,
    sightRange: 860,
    highJumpGreed: 0.65,
  },
  hard: {
    id: 'hard',
    label: 'HARD',
    krLabel: '숙련 (HARD)',
    badgeColor: '#ff9d1c',
    desc: '봇 조준 지연 0.27초 · 사격 오차 ±9° · 적극적 고지대 점령 · 공격력 100%',
    aimLagSec: 0.27,
    fireSpreadDeg: 9.0,
    turnSpeed: 7.4,
    fireRateMult: 1.12,
    burstRestChance: 0.1,
    botDamageToPlayerMult: 1.0,
    moveSpeedMult: 1.0,
    sightRange: 960,
    highJumpGreed: 0.9,
  },
  nightmare: {
    id: 'nightmare',
    label: 'NIGHTMARE',
    krLabel: '악몽 (NIGHTMARE)',
    badgeColor: '#ff2a54',
    desc: '봇 조준 지연 0.25초 · 사격 오차 ±7.5° · 고속 추격전 · 공격력 115%',
    aimLagSec: 0.25,
    fireSpreadDeg: 7.5,
    turnSpeed: 9.2,
    fireRateMult: 0.96,
    burstRestChance: 0.04,
    botDamageToPlayerMult: 1.15,
    moveSpeedMult: 1.05,
    sightRange: 1080,
    highJumpGreed: 1.0,
  },
};
