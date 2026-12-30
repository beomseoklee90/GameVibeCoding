// Game Balance, Physics Constants, Weapon Specs, 4v4 Team Roster,
// and Multi-Map Definitions including Expanded 4400x3400 10-Minute TEAM CONQUEST (배틀필드식 진지 점령전)

export const ARENA = {
  WIDTH: 4400,
  HEIGHT: 3400,
  FLOOR_Y: 3180,
  VOID_LIMIT_Y: 3560, // Ring-out boundary
  FRAG_LIMIT: 15,
};

export const CONQUEST_CONFIG = {
  MATCH_DURATION_SEC: 600.0,    // 10분 (600초) 제한시간! 땅을 다 먹어도 끝나지 않고 10분 종료 시점 최종 진지 개수로 승패 판정!
  CAPTURE_TIME_SEC: 10.0,       // 진지에 1명 이상 10초 연속 머물면 점령 성공! (비우면 즉시 0초 초기화!)
  GARRISON_HEAL_HP_PER_SEC: 8,  // 구축된 아군 진지 안에 머물면 초당 체력/아머 보급
  GARRISON_HEAL_ARMOR_PER_SEC: 6,
};

export const PHYSICS = {
  GRAVITY: 1480,
  MOVE_ACCEL: 3200,
  AIR_ACCEL: 2100,
  MAX_RUN_SPEED: 435,
  GROUND_FRICTION: 11.5,
  AIR_DRAG: 1.35,

  JUMP_VEL: -760,
  HIGH_JUMP_VEL: -1520,
  HIGH_JUMP_FUEL_COST: 28,
  HIGH_JUMP_COOLDOWN: 1.32,

  // Booster & Retro-thrust landing
  MAX_FUEL: 100,
  FUEL_REGEN_GROUND: 54,
  FUEL_REGEN_AIR: 25,
  BOOST_DASH_IMPULSE: 840,
  BOOST_DASH_COST: 30,
  BOOST_DASH_COOLDOWN: 0.28,
  RETRO_UP_ACCEL: 3400,
  RETRO_FUEL_PER_SEC: 48,

  WARN_FALL_SPEED: 920,
  LETHAL_FALL_SPEED: 1220,
  MAX_FALL_SPEED: 1850,
};

export const COMBAT = {
  MAX_HP: 200,
  MAX_ARMOR: 100,
  SPAWN_HP: 200,
  SPAWN_ARMOR: 100,
  ARMOR_ABSORB_RATIO: 0.66,
  PICKUP_RESPAWN_SEC: 15.0,
  FIGHTER_RESPAWN_SEC: 2.6,
  INVINCIBLE_DURATION_SEC: 30.0,
  INVINCIBLE_RESPAWN_SEC: 38.0,
};

export const AIM_ASSIST = {
  MAX_RANGE: 480,
  TOUCH_MAX_CONE_RAD: 0.42, // ±24° tight directional cone (prevents upper-floor enemies from hijacking horizontal/downward jump shots!)
  MOUSE_MAX_CONE_RAD: 0.24, // ±13.7° subtle precision assist around cursor line
  ROCKET_MANUAL_PRIORITY: true,
};

export const GIMMICK_CONFIG = {
  // 1. Stealth Field (은신 구역 / 디지털 갈대밭)
  STEALTH_REVEAL_SEC: 1.5,          // 사격 또는 피격 시 1.5초간 모습 노출
  BOT_SEARCH_DURATION_SEC: 2.8,     // 추격 타겟이 은신 시 마지막 목격 위치 수색 시간
  BOT_SUPPRESS_SHOTS_MIN: 1,        // 마지막 목격 위치로 1~2회 견제 사격
  BOT_SUPPRESS_SHOTS_MAX: 2,

  // 2. Neon Spike (벽면/천장/측면 네온 가시 함정)
  SPIKE_DAMAGE: 18,                 // 가시 접촉 고정 데미지 (15~20 범위)
  SPIKE_INVULN_SEC: 0.4,            // 연속 즉사 방지용 0.4초 가시 피격 무적
  SPIKE_KNOCKBACK_SPEED: 480,       // 가시 반대 방향 반발 넉백 속도
  SPIKE_UP_LIFT: 210,               // 수평 가시 피격 시 살짝 띄워주는 보조 반동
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
    damage: 19,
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
    damage: 140,
    armorAbsorbRatio: 1.0,
    selfDamageMult: 0.14,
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
    uniqueRelic: true,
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
    damage: 290,
    selfDamageMult: 0.14,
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
    damage: 340,
    splashRadius: 265,
    speed: 820,
    spread: 0,
    knockback: 980,
    recoil: 410,
    hitStop: 0.065,
    shake: 25.0,
    infinite: false,
    uniqueRelic: true,
    piercesInvincible: true,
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
  SHRINE_X: 280,
  SHRINE_Y: 2440,
  DROP_MIN_AMMO: 3,
  PICKUP_GRACE_SEC: 0.32,
  BOT_BASE_BONUS: 1550,
  BOT_COUNTER_INVINCIBLE_BONUS: 5200,
};

// ============================================================================
// MAP 01: COLISEUM SPIRE (2800x2600 5-Floor FFA Vertical Arena)
// ============================================================================
const MAP1_PLATFORMS = [
  { x: 240, y: 2440, w: 940, h: 48, tier: 1, solid: true, label: '1F WEST DECK' },
  { x: 1280, y: 2380, w: 240, h: 36, tier: 1, solid: false, label: '1F BRIDGE' },
  { x: 1620, y: 2440, w: 940, h: 48, tier: 1, solid: true, label: '1F EAST DECK' },

  { x: 140, y: 2040, w: 500, h: 28, tier: 2, solid: false, label: '2F FLANK L' },
  { x: 850, y: 1980, w: 430, h: 28, tier: 2, solid: false, label: '2F INNER L' },
  { x: 1520, y: 1980, w: 430, h: 28, tier: 2, solid: false, label: '2F INNER R' },
  { x: 2160, y: 2040, w: 500, h: 28, tier: 2, solid: false, label: '2F FLANK R' },

  { x: 360, y: 1560, w: 540, h: 28, tier: 3, solid: false, label: '3F NORTH-W' },
  { x: 1120, y: 1500, w: 560, h: 32, tier: 3, solid: true, label: '3F CORE HUB' },
  { x: 1900, y: 1560, w: 540, h: 28, tier: 3, solid: false, label: '3F NORTH-E' },

  { x: 200, y: 1100, w: 440, h: 26, tier: 4, solid: false, label: '4F SKY L' },
  { x: 780, y: 1040, w: 420, h: 26, tier: 4, solid: false, label: '4F MID L' },
  { x: 1600, y: 1040, w: 420, h: 26, tier: 4, solid: false, label: '4F MID R' },
  { x: 2160, y: 1100, w: 440, h: 26, tier: 4, solid: false, label: '4F SKY R' },

  { x: 600, y: 660, w: 340, h: 24, tier: 5, solid: false, label: '5F WING L' },
  { x: 1150, y: 560, w: 500, h: 30, tier: 5, solid: false, label: '5F APEX CROWN' },
  { x: 1860, y: 660, w: 340, h: 24, tier: 5, solid: false, label: '5F WING R' },
];

const MAP1_PICKUPS = [
  { x: 520, y: 2440, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 2280, y: 2440, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 960, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },
  { x: 1840, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },
  { x: 1400, y: 2380, kind: 'armor', amount: 75, label: '+75 ARMOR' },

  { x: 390, y: 2040, kind: 'armor', amount: 60, label: '+60 ARMOR' },
  { x: 1065, y: 1980, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 1735, y: 1980, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 2410, y: 2040, kind: 'armor', amount: 60, label: '+60 ARMOR' },

  { x: 630, y: 1560, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 1400, y: 1500, kind: 'weapon', weaponId: 3, uniqueArc: true, label: '★ UNIQUE ARC' },
  { x: 2170, y: 1560, kind: 'health', amount: 100, label: '+100 HP' },

  { x: 420, y: 1100, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 990, y: 1040, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },
  { x: 1810, y: 1040, kind: 'health', amount: 120, label: 'MEGA HP' },
  { x: 2380, y: 1100, kind: 'weapon', weaponId: 2, label: 'ROCKET' },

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
// MAP 02: TRINITY CROSSROADS // 삼거리 공방전 (2800x2600 Spear-vs-Shield FFA)
// ============================================================================
const MAP2_PLATFORMS = [
  { x: 180, y: 2440, w: 880, h: 48, tier: 1, solid: true, theme: 'crimson', label: '1F WEST HYPER TUNNEL' },
  { x: 180, y: 2210, w: 910, h: 36, tier: 2, solid: true, blockBottom: true, theme: 'crimson', label: '2F WEST TUNNEL ROOF' },
  { x: 1060, y: 2440, w: 680, h: 48, tier: 1, solid: true, theme: 'cyan', label: '1F CENTER SPAWN JUNCTION' },
  { x: 1740, y: 2440, w: 880, h: 48, tier: 1, solid: true, theme: 'gold', label: '1F EAST AEGIS TUNNEL' },
  { x: 1710, y: 2210, w: 910, h: 36, tier: 2, solid: true, blockBottom: true, theme: 'gold', label: '2F EAST TUNNEL ROOF' },

  { x: 1210, y: 1960, w: 380, h: 26, tier: 2, solid: false, label: '2F CHIMNEY ESCAPE PAD' },
  { x: 560, y: 1860, w: 460, h: 28, tier: 2, solid: false, theme: 'crimson', label: '2F WEST OVERLOOK' },
  { x: 1780, y: 1860, w: 460, h: 28, tier: 2, solid: false, theme: 'gold', label: '2F EAST OVERLOOK' },

  { x: 260, y: 1520, w: 480, h: 28, tier: 3, solid: false, theme: 'crimson', label: '3F CRIMSON BALCONY' },
  { x: 1120, y: 1500, w: 560, h: 32, tier: 3, solid: true, label: '3F TRINITY CORE HUB' },
  { x: 2060, y: 1520, w: 480, h: 28, tier: 3, solid: false, theme: 'gold', label: '3F AEGIS BALCONY' },

  { x: 640, y: 1080, w: 460, h: 26, tier: 4, solid: false, label: '4F UPPER WEST' },
  { x: 1700, y: 1080, w: 460, h: 26, tier: 4, solid: false, label: '4F UPPER EAST' },

  { x: 1140, y: 620, w: 520, h: 30, tier: 5, solid: false, label: '5F TRINITY APEX' },
];

const MAP2_PICKUPS = [
  { x: 280, y: 2440, kind: 'weapon', weaponId: 5, uniqueHyper: true, label: '★ HYPER-CANON' },
  { x: 760, y: 2440, kind: 'armor', amount: 65, label: '+65 ARMOR' },
  {
    x: 2520,
    y: 2440,
    kind: 'invincible',
    duration: COMBAT.INVINCIBLE_DURATION_SEC,
    respawnSec: COMBAT.INVINCIBLE_RESPAWN_SEC,
    label: '★ 30s INVINCIBLE CORE',
  },
  { x: 2040, y: 2440, kind: 'health', amount: 85, label: '+85 HP' },

  { x: 1400, y: 1960, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 520, y: 2210, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 2280, y: 2210, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 790, y: 1860, kind: 'health', amount: 90, label: '+90 HP' },
  { x: 2010, y: 1860, kind: 'armor', amount: 80, label: '+80 ARMOR' },

  { x: 500, y: 1520, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 1400, y: 1500, kind: 'weapon', weaponId: 3, uniqueArc: true, label: '★ UNIQUE ARC' },
  { x: 2300, y: 1520, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },

  { x: 870, y: 1080, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 1930, y: 1080, kind: 'health', amount: 120, label: 'MEGA HP' },
  { x: 1400, y: 620, kind: 'weapon', weaponId: 4, label: 'HOMING NOVA' },
];

const MAP2_SPAWNS = [
  { x: 1240, y: 2360 },
  { x: 1400, y: 2360 },
  { x: 1560, y: 2360 },
  { x: 1320, y: 1890 },
  { x: 1480, y: 1890 },
  { x: 1240, y: 1420 },
  { x: 1560, y: 1420 },
];

// ============================================================================
// MAP 03 (DEFAULT SIGNATURE MODE): FRONTLINE CONQUEST // 대형 팀 진지 점령전
// - Expanded 4400 x 3400 Grand Vertical Battlefield (6 Vertical Elevation Tiers!)
// - 4 vs 4 Team Warfare (BLUE Allies vs RED Enemies) with Friendly Fire ON & Non-Retaliation!
// - 7 Buildable Fortified Outposts (ALPHA ~ GOLF):
//   Stay inside for 10.0s to capture & fortify; leave early and progress resets to 0.0s!
// - 10:00 Countdown Match: Never ends early even on full capture; team holding more Sectors at 00:00 wins!
// ============================================================================
const MAP3_PLATFORMS = [
  // 1F Grand Frontline Ground Decks (y = 3180, outer ring-out pits at x < 240 and x > 4160)
  { x: 240, y: 3180, w: 1180, h: 52, tier: 1, solid: true, theme: 'cyan', label: '1F BLUE WEST BASE [SECTOR A]' },
  { x: 1620, y: 3180, w: 1160, h: 52, tier: 1, solid: true, label: '1F CENTRAL TRENCH [SECTOR B]' },
  { x: 2980, y: 3180, w: 1180, h: 52, tier: 1, solid: true, theme: 'crimson', label: '1F RED EAST BASE [SECTOR C]' },

  // 1.5F Bridge Links over Tactical Gaps
  { x: 1360, y: 3040, w: 320, h: 30, tier: 1, solid: false, label: '1F WEST RAMP' },
  { x: 2720, y: 3040, w: 320, h: 30, tier: 1, solid: false, label: '1F EAST RAMP' },

  // 2F Flank Bunkers & Mid Connectors (y ~ 2660)
  { x: 300, y: 2660, w: 860, h: 32, tier: 2, solid: false, label: '2F WEST BUNKER [SECTOR D]' },
  { x: 1340, y: 2700, w: 660, h: 28, tier: 2, solid: false, label: '2F INNER WEST WALK' },
  { x: 2400, y: 2700, w: 660, h: 28, tier: 2, solid: false, label: '2F INNER EAST WALK' },
  { x: 3240, y: 2660, w: 860, h: 32, tier: 2, solid: false, label: '2F EAST BUNKER [SECTOR E]' },

  // 3F Grand Citadel & Wing Platforms (y ~ 2120)
  { x: 520, y: 2160, w: 720, h: 30, tier: 3, solid: false, label: '3F WEST BATTERY' },
  { x: 1640, y: 2100, w: 1120, h: 36, tier: 3, solid: true, theme: 'gold', label: '3F CENTRAL CITADEL [SECTOR F]' },
  { x: 3160, y: 2160, w: 720, h: 30, tier: 3, solid: false, label: '3F EAST BATTERY' },

  // 4F High-Altitude Assault Decks (y ~ 1560)
  { x: 260, y: 1600, w: 640, h: 28, tier: 4, solid: false, label: '4F SKY FLANK W' },
  { x: 1120, y: 1540, w: 760, h: 30, tier: 4, solid: false, label: '4F UPPER RIDGE W' },
  { x: 2520, y: 1540, w: 760, h: 30, tier: 4, solid: false, label: '4F UPPER RIDGE E' },
  { x: 3500, y: 1600, w: 640, h: 28, tier: 4, solid: false, label: '4F SKY FLANK E' },

  // 5F Stratosphere Approaches (y ~ 1040)
  { x: 760, y: 1060, w: 680, h: 26, tier: 5, solid: false, label: '5F STRATO WING W' },
  { x: 2960, y: 1060, w: 680, h: 26, tier: 5, solid: false, label: '5F STRATO WING E' },

  // 6F Orbital Sky Command Fortress (y = 580)
  { x: 1680, y: 580, w: 1040, h: 34, tier: 5, solid: false, theme: 'gold', label: '6F SKY COMMAND [SECTOR G]' },
];

// 7 Strategic Buildable Conquest Outposts (ALPHA ~ GOLF)
// initialOwner: 'blue' (1 home outpost), 'red' (1 home outpost), null (5 neutral contested territories)
const MAP3_SECTORS = [
  {
    id: 'A',
    code: 'ALPHA',
    name: 'WEST HQ',
    x: 780,
    y: 3180,
    halfW: 250,
    height: 190,
    initialOwner: 'blue',
  },
  {
    id: 'B',
    code: 'BRAVO',
    name: 'CENTRAL TRENCH',
    x: 2200,
    y: 3180,
    halfW: 270,
    height: 190,
    initialOwner: null,
  },
  {
    id: 'C',
    code: 'CHARLIE',
    name: 'EAST HQ',
    x: 3620,
    y: 3180,
    halfW: 250,
    height: 190,
    initialOwner: 'red',
  },
  {
    id: 'D',
    code: 'DELTA',
    name: 'WEST BUNKER',
    x: 730,
    y: 2660,
    halfW: 240,
    height: 185,
    initialOwner: null,
  },
  {
    id: 'E',
    code: 'ECHO',
    name: 'EAST BUNKER',
    x: 3670,
    y: 2660,
    halfW: 240,
    height: 185,
    initialOwner: null,
  },
  {
    id: 'F',
    code: 'FOXTROT',
    name: '3F CITADEL CORE',
    x: 2200,
    y: 2100,
    halfW: 290,
    height: 200,
    initialOwner: null,
  },
  {
    id: 'G',
    code: 'GOLF',
    name: '6F SKY COMMAND',
    x: 2200,
    y: 580,
    halfW: 280,
    height: 200,
    initialOwner: null,
  },
];

const MAP3_PICKUPS = [
  // 1F Pickups
  { x: 460, y: 3180, kind: 'weapon', weaponId: 1, label: 'SCATTER' },
  { x: 1120, y: 3180, kind: 'health', amount: 90, label: '+90 HP' },
  { x: 1880, y: 3180, kind: 'armor', amount: 80, label: '+80 ARMOR' },
  { x: 2520, y: 3180, kind: 'armor', amount: 80, label: '+80 ARMOR' },
  { x: 3280, y: 3180, kind: 'health', amount: 90, label: '+90 HP' },
  { x: 3940, y: 3180, kind: 'weapon', weaponId: 1, label: 'SCATTER' },

  // 2F Pickups
  { x: 520, y: 2660, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 1670, y: 2700, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 2730, y: 2700, kind: 'health', amount: 100, label: '+100 HP' },
  { x: 3880, y: 2660, kind: 'weapon', weaponId: 2, label: 'ROCKET' },

  // 3F Pickups (Unique ARC at Center Citadel + Flank Armor)
  { x: 880, y: 2160, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },
  { x: 2200, y: 2100, kind: 'weapon', weaponId: 3, uniqueArc: true, label: '★ UNIQUE ARC' },
  { x: 3520, y: 2160, kind: 'armor', amount: 100, label: 'MEGA ARMOR' },

  // 4F Pickups (Left HYPER-CANON & Right 30s Invincible Core for high-stakes flank warfare!)
  { x: 540, y: 1600, kind: 'weapon', weaponId: 5, uniqueHyper: true, label: '★ HYPER-CANON' },
  { x: 1500, y: 1540, kind: 'health', amount: 120, label: 'MEGA HP' },
  { x: 2900, y: 1540, kind: 'health', amount: 120, label: 'MEGA HP' },
  {
    x: 3860,
    y: 1600,
    kind: 'invincible',
    duration: COMBAT.INVINCIBLE_DURATION_SEC,
    respawnSec: COMBAT.INVINCIBLE_RESPAWN_SEC,
    label: '★ 30s INVINCIBLE CORE',
  },

  // 5F & 6F Sky Pickups
  { x: 1100, y: 1060, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 3300, y: 1060, kind: 'weapon', weaponId: 2, label: 'ROCKET' },
  { x: 2200, y: 580, kind: 'weapon', weaponId: 4, label: 'HOMING NOVA' },
];

const MAP3_SPAWNS = [
  // Blue West Spawns
  { x: 520, y: 3100, team: 'blue' },
  { x: 920, y: 3100, team: 'blue' },
  { x: 640, y: 2580, team: 'blue' },
  { x: 820, y: 2080, team: 'blue' },
  // Red East Spawns
  { x: 3880, y: 3100, team: 'red' },
  { x: 3480, y: 3100, team: 'red' },
  { x: 3760, y: 2580, team: 'red' },
  { x: 3580, y: 2080, team: 'red' },
];

// ============================================================================
// STEALTH FIELDS (디지털 갈대밭 / 은신 커튼) & NEON SPIKE TRAPS (벽면/천장/측면 가시 함정)
// ============================================================================
const MAP3_STEALTH_ZONES = [
  { x: 1090, y: 3180, w: 270, h: 96, label: '1F WEST REEDS' },
  { x: 1680, y: 3180, w: 250, h: 96, label: '1F BRAVO VEIL W' },
  { x: 2470, y: 3180, w: 250, h: 96, label: '1F BRAVO VEIL E' },
  { x: 3040, y: 3180, w: 270, h: 96, label: '1F EAST REEDS' },
  { x: 1460, y: 2700, w: 320, h: 94, label: '2F WALK VEIL W' },
  { x: 2620, y: 2700, w: 320, h: 94, label: '2F WALK VEIL E' },
  { x: 1700, y: 2100, w: 260, h: 96, label: '3F CITADEL VEIL W' },
  { x: 2440, y: 2100, w: 260, h: 96, label: '3F CITADEL VEIL E' },
  { x: 1320, y: 1540, w: 310, h: 94, label: '4F RIDGE VEIL W' },
  { x: 2770, y: 1540, w: 310, h: 94, label: '4F RIDGE VEIL E' },
  { x: 1780, y: 580, w: 250, h: 94, label: '6F SKY VEIL' },
];

const MAP3_SPIKES = [
  // Outer Containment Wall Spikes (knockback slams victims into electric wall teeth!)
  { x: 40, y: 2860, w: 28, h: 220, dir: 'right', label: 'WEST WALL SPIKES 1F' },
  { x: 4332, y: 2860, w: 28, h: 220, dir: 'left', label: 'EAST WALL SPIKES 1F' },
  { x: 40, y: 2340, w: 28, h: 210, dir: 'right', label: 'WEST WALL SPIKES 2F' },
  { x: 4332, y: 2340, w: 28, h: 210, dir: 'left', label: 'EAST WALL SPIKES 2F' },
  // Platform Side & Under-Ceiling Tactical Spikes
  { x: 1594, y: 3182, w: 26, h: 48, dir: 'left', label: '1F TRENCH EDGE SPIKE L' },
  { x: 2780, y: 3182, w: 26, h: 48, dir: 'right', label: '1F TRENCH EDGE SPIKE R' },
  { x: 1960, y: 2136, w: 480, h: 26, dir: 'down', label: '3F CITADEL CEILING SPIKES' },
  { x: 1614, y: 2100, w: 26, h: 36, dir: 'left', label: '3F CITADEL FLANK SPIKE L' },
  { x: 2760, y: 2100, w: 26, h: 36, dir: 'right', label: '3F CITADEL FLANK SPIKE R' },
  { x: 2020, y: 614, w: 360, h: 24, dir: 'down', label: '6F SKY CEILING SPIKES' },
];

const MAP2_STEALTH_ZONES = [
  { x: 540, y: 2440, w: 260, h: 94, label: '1F CRIMSON TUNNEL VEIL' },
  { x: 2000, y: 2440, w: 260, h: 94, label: '1F AEGIS TUNNEL VEIL' },
  { x: 650, y: 1860, w: 270, h: 92, label: '2F WEST OVERLOOK VEIL' },
  { x: 1880, y: 1860, w: 270, h: 92, label: '2F EAST OVERLOOK VEIL' },
  { x: 1180, y: 1500, w: 220, h: 94, label: '3F CORE VEIL' },
  { x: 740, y: 1080, w: 250, h: 92, label: '4F SKY VEIL W' },
  { x: 1810, y: 1080, w: 250, h: 92, label: '4F SKY VEIL E' },
];

const MAP2_SPIKES = [
  // Left & Right Tunnel Ceiling Spikes (punishes reckless jumps inside narrow tunnels!)
  { x: 430, y: 2246, w: 240, h: 24, dir: 'down', label: 'WEST TUNNEL CEILING SPIKES' },
  { x: 2130, y: 2246, w: 240, h: 24, dir: 'down', label: 'EAST TUNNEL CEILING SPIKES' },
  // Outer Wall & 3F Core Spikes
  { x: 40, y: 1620, w: 26, h: 210, dir: 'right', label: 'WEST WALL SPIKES' },
  { x: 2734, y: 1620, w: 26, h: 210, dir: 'left', label: 'EAST WALL SPIKES' },
  { x: 1260, y: 1532, w: 280, h: 24, dir: 'down', label: '3F CORE CEILING SPIKES' },
  { x: 1094, y: 1500, w: 26, h: 34, dir: 'left', label: '3F CORE SIDE SPIKE L' },
  { x: 1680, y: 1500, w: 26, h: 34, dir: 'right', label: '3F CORE SIDE SPIKE R' },
];

const MAP1_STEALTH_ZONES = [
  { x: 660, y: 2440, w: 260, h: 94, label: '1F WEST REEDS' },
  { x: 1880, y: 2440, w: 260, h: 94, label: '1F EAST REEDS' },
  { x: 920, y: 1980, w: 260, h: 92, label: '2F INNER VEIL L' },
  { x: 1620, y: 1980, w: 260, h: 92, label: '2F INNER VEIL R' },
  { x: 460, y: 1560, w: 270, h: 92, label: '3F FLANK VEIL W' },
  { x: 2070, y: 1560, w: 270, h: 92, label: '3F FLANK VEIL E' },
  { x: 1270, y: 560, w: 260, h: 92, label: '5F CROWN VEIL' },
];

const MAP1_SPIKES = [
  { x: 40, y: 1740, w: 26, h: 220, dir: 'right', label: 'WEST WALL SPIKES' },
  { x: 2734, y: 1740, w: 26, h: 220, dir: 'left', label: 'EAST WALL SPIKES' },
  { x: 1180, y: 2442, w: 24, h: 44, dir: 'right', label: '1F PIT EDGE SPIKE L' },
  { x: 1596, y: 2442, w: 24, h: 44, dir: 'left', label: '1F PIT EDGE SPIKE R' },
  { x: 1250, y: 1532, w: 300, h: 24, dir: 'down', label: '3F CORE CEILING SPIKES' },
  { x: 1094, y: 1500, w: 26, h: 34, dir: 'left', label: '3F CORE SIDE SPIKE L' },
  { x: 1680, y: 1500, w: 26, h: 34, dir: 'right', label: '3F CORE SIDE SPIKE R' },
];

export const MAPS = {
  conquest: {
    id: 'conquest',
    num: '01',
    mode: 'conquest',
    width: 4400,
    height: 3400,
    floorY: 3180,
    voidLimitY: 3560,
    arcShrineX: 2200,
    arcShrineY: 2100,
    hyperShrineX: 540,
    hyperShrineY: 1600,
    shortLabel: 'MODE: 팀 땅따먹기',
    title: 'FRONTLINE CONQUEST',
    krTitle: '대형 팀 진지 점령전 (10분 · 4v4)',
    desc: '4400x3400 확장 전장 · 7거점 10초 점령 · 은신 커튼 & 네온 가시 함정 · 10분 종료 시 최다 영토 팀 승리',
    badgeColor: '#00e5ff',
    platforms: MAP3_PLATFORMS,
    pickups: MAP3_PICKUPS,
    spawns: MAP3_SPAWNS,
    sectors: MAP3_SECTORS,
    stealthZones: MAP3_STEALTH_ZONES,
    spikes: MAP3_SPIKES,
  },
  trinity: {
    id: 'trinity',
    num: '02',
    mode: 'ffa',
    width: 2800,
    height: 2600,
    floorY: 2440,
    voidLimitY: 2780,
    arcShrineX: 1400,
    arcShrineY: 1500,
    hyperShrineX: 280,
    hyperShrineY: 2440,
    shortLabel: 'MAP 02: 삼거리 FFA',
    title: 'TRINITY CROSSROADS',
    krTitle: '삼거리 공방전 (개인전 · 창 vs 방패)',
    desc: '중앙 개방형 탈출 통로 · 은신 커튼 & 천장 가시 함정 · ◀좌측 [HYPER-CANON] vs 우측 [30초 무적 코어]▶',
    badgeColor: '#ff2a54',
    platforms: MAP2_PLATFORMS,
    pickups: MAP2_PICKUPS,
    spawns: MAP2_SPAWNS,
    sectors: [],
    stealthZones: MAP2_STEALTH_ZONES,
    spikes: MAP2_SPIKES,
  },
  coliseum: {
    id: 'coliseum',
    num: '03',
    mode: 'ffa',
    width: 2800,
    height: 2600,
    floorY: 2440,
    voidLimitY: 2780,
    arcShrineX: 1400,
    arcShrineY: 1500,
    hyperShrineX: 280,
    hyperShrineY: 2440,
    shortLabel: 'MAP 03: 콜로세움 FFA',
    title: 'COLISEUM SPIRE',
    krTitle: '5층 수직 콜로세움 (개인전)',
    desc: '표준 5층 오픈 아레나 · 은신 갈대밭 & 외벽 가시 함정 · 중앙 3F 유니크 ARC 쟁탈전',
    badgeColor: '#ffd43b',
    platforms: MAP1_PLATFORMS,
    pickups: MAP1_PICKUPS,
    spawns: MAP1_SPAWNS,
    sectors: [],
    stealthZones: MAP1_STEALTH_ZONES,
    spikes: MAP1_SPIKES,
  },
};

export const MAP_ORDER = ['conquest', 'trinity', 'coliseum'];
export const DEFAULT_MAP_ID = 'conquest';

// Live Active Arrays mutated in-place by setActiveMap()
export const PLATFORMS = [];
export const PICKUP_PADS = [];
export const SPAWN_POINTS = [];
export const SECTOR_DEFS = [];
export const STEALTH_ZONES = [];
export const NEON_SPIKES = [];

let currentMapId = DEFAULT_MAP_ID;

export function getActiveMapId() {
  return currentMapId;
}

export function getActiveMap() {
  return MAPS[currentMapId] || MAPS[DEFAULT_MAP_ID];
}

export function isConquestMode() {
  return getActiveMap().mode === 'conquest';
}

export function setActiveMap(mapId) {
  const next = MAPS[mapId] ? mapId : DEFAULT_MAP_ID;
  currentMapId = next;
  const spec = MAPS[next];

  ARENA.WIDTH = spec.width;
  ARENA.HEIGHT = spec.height;
  ARENA.FLOOR_Y = spec.floorY;
  ARENA.VOID_LIMIT_Y = spec.voidLimitY;

  ARC_RELIC.SHRINE_X = spec.arcShrineX;
  ARC_RELIC.SHRINE_Y = spec.arcShrineY;
  HYPER_RELIC.SHRINE_X = spec.hyperShrineX;
  HYPER_RELIC.SHRINE_Y = spec.hyperShrineY;

  PLATFORMS.length = 0;
  PLATFORMS.push(...spec.platforms);

  PICKUP_PADS.length = 0;
  PICKUP_PADS.push(...spec.pickups);

  SPAWN_POINTS.length = 0;
  SPAWN_POINTS.push(...spec.spawns);

  SECTOR_DEFS.length = 0;
  SECTOR_DEFS.push(...(spec.sectors || []));

  STEALTH_ZONES.length = 0;
  STEALTH_ZONES.push(...(spec.stealthZones || []));

  NEON_SPIKES.length = 0;
  NEON_SPIKES.push(...(spec.spikes || []));

  return spec;
}

// Initialize default map immediately on module load
setActiveMap(DEFAULT_MAP_ID);

// FFA Enemy Roster (4 bots)
export const BOT_ROSTER = [
  { name: 'VORTEX-9', color: '#ff3b5c', visor: '#ffd43b', skill: 0.86, team: 'red' },
  { name: 'AERO-K', color: '#ff9d1c', visor: '#00e5ff', skill: 0.78, team: 'red' },
  { name: 'TITAN-X', color: '#e11d48', visor: '#ffe066', skill: 0.74, team: 'red' },
  { name: 'ZERO-G', color: '#f97316', visor: '#ffffff', skill: 0.82, team: 'red' },
];

// Blue Team Allied Squad Bots for 4v4 Team Conquest (Player + 3 Blue Allies vs 4 Red Enemies!)
export const ALLY_BOT_ROSTER = [
  { name: 'AEGIS-1', color: '#0ea5e9', visor: '#a5f3fc', skill: 0.82, team: 'blue' },
  { name: 'FALCON-B', color: '#38bdf8', visor: '#16f48b', skill: 0.78, team: 'blue' },
  { name: 'COBALT-7', color: '#2563eb', visor: '#00e5ff', skill: 0.76, team: 'blue' },
];

export const DEFAULT_DIFFICULTY = 'normal';

export const DIFFICULTY_PRESETS = {
  easy: {
    id: 'easy',
    label: 'EASY',
    krLabel: '입문 (EASY)',
    badgeColor: '#16f48b',
    desc: '봇 조준 지연 0.40초 · 사격 오차 ±14° · 공격력 55% (편안하게 진지 점령 & 학살 가능)',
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
    desc: '봇 조준 지연 0.33초 · 사격 오차 ±10.5° · 공격력 78% (4v4 배틀필드 표준 밸런스 · 추천)',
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
    desc: '봇 조준 지연 0.27초 · 사격 오차 ±9° · 적극적 거점 공략 · 공격력 100%',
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
    desc: '봇 조준 지연 0.25초 · 사격 오차 ±7.5° · 치열한 거점 쟁탈전 · 공격력 115%',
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
