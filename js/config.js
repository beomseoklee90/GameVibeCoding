// Game Balance, Physics Constants, Weapon Specs, and 5-Floor Vertical Arena Definition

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

  // Fall Damage Thresholds (px/s downward vy)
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
};

export const AIM_ASSIST = {
  MAX_RANGE: 580,             // Close-to-mid combat auto-aim range
  TOUCH_MAX_CONE_RAD: 1.15,   // ~66° half-cone when pushing mobile aim stick
  MOUSE_MAX_CONE_RAD: 0.62,   // ~35° half-cone around PC mouse cursor ray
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
    knockback: 145, // huge cumulative knockback close-up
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
    knockback: 640, // Strong splash knockback + rocket jump!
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
];

export const ARC_RELIC = {
  WEAPON_ID: 3,
  SHRINE_X: 1400, // Center 3F CORE HUB shrine
  SHRINE_Y: 1500,
  DROP_MIN_AMMO: 85, // Guaranteed juicy charge when picked up off a slain carrier!
  PICKUP_GRACE_SEC: 0.32,
  BOT_UTILITY_BONUS: 1250, // High Bot AI scramble priority when ARC is dropped on the ground!
};

// 5-Floor Vertical VR Arena Platforms
// Floor 1 (Ground: y=2440) -> Floor 2 (y=2020) -> Floor 3 (y=1560) -> Floor 4 (y=1080) -> Floor 5 Apex (y=600)
// Includes outer ring-out gaps on Floor 1 edges (x < 220 and x > 2580 open to void!)
export const PLATFORMS = [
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

// Glowing Pickup Pads (15s Respawn Rule; ARC has a SINGLE 1-of-1 Unique Shrine on 3F CORE HUB!)
export const PICKUP_PADS = [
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

  // Floor 3 Pads (Center 3F CORE HUB hosts the ONLY ARC LIGHTNING Shrine in the entire arena!)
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

export const SPAWN_POINTS = [
  { x: 440, y: 2360 },
  { x: 2360, y: 2360 },
  { x: 380, y: 1960 },
  { x: 2420, y: 1960 },
  { x: 620, y: 1480 },
  { x: 2180, y: 1480 },
  { x: 980, y: 960 },
  { x: 1820, y: 960 },
];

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
    aimLagSec: 0.4,          // 0.40s delayed tracking behind fast/boosting targets
    fireSpreadDeg: 14.0,     // ±14° random angular error per shot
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
    aimLagSec: 0.33,         // ~0.33s tracking delay (within 0.25~0.4s spec)
    fireSpreadDeg: 10.5,     // ±10.5° random shot error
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
    aimLagSec: 0.27,         // ~0.27s tracking delay
    fireSpreadDeg: 9.0,      // ±9° random shot error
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
    aimLagSec: 0.25,         // 0.25s human-limit tracking delay (no 100% aimbot!)
    fireSpreadDeg: 7.5,      // ±7.5° random shot error
    turnSpeed: 9.2,
    fireRateMult: 0.96,
    burstRestChance: 0.04,
    botDamageToPlayerMult: 1.15,
    moveSpeedMult: 1.05,
    sightRange: 1080,
    highJumpGreed: 1.0,
  },
};

