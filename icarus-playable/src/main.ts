import * as THREE from 'three';
import { CLASSES, ClassSpec, WeaponTierSpec } from './data/weapons';
import { ArenaBlock, PHYSICS_CONSTANTS, PlayerPhysicsState } from './physics/BoosterPhysics';
import { buildSkygridArena } from './arena/SkygridArena';
import { SynthAudio } from './audio/SynthAudio';

// --- Scene, Camera, Renderer ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(85, window.innerWidth / window.innerHeight, 0.1, 160);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const audio = new SynthAudio();
const arenaBlocks: ArenaBlock[] = buildSkygridArena(scene);
const playerPhys = new PlayerPhysicsState();

// First-person Viewmodel Gun
const gunGroup = new THREE.Group();
const gunBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.14, 0.16, 0.58),
  new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 })
);
gunBody.position.set(0.28, -0.24, -0.48);
const gunAccent = new THREE.Mesh(
  new THREE.BoxGeometry(0.15, 0.03, 0.42),
  new THREE.MeshBasicMaterial({ color: 0x00f0ff })
);
gunAccent.position.set(0.28, -0.17, -0.48);
gunGroup.add(gunBody, gunAccent);
camera.add(gunGroup);
scene.add(camera);

// --- Player Combat & Class State ---
let currentClassIdx = 0;
let currentTierIdx = 0; // 0 -> Tier 1, 1 -> Tier 2, 2 -> Tier 3
let playerHP = 200;
let playerShield = 0;
let timeSinceDamaged = 10;
let kills = 0;

let magAmmo = CLASSES[0].tiers[0].magSize;
let reserveAmmo = CLASSES[0].tiers[0].reserveMax;
let fireCooldown = 0;
let reloadTimer = 0;
let specialCooldown = 0;
let wallhackTimer = 0; // Hawkeye 6s wallhack
let stealthTimer = 0;  // Spectre 4s cloak
let aegisCharges = 0;  // Aegis missile defense

function currentClass(): ClassSpec { return CLASSES[currentClassIdx]; }
function currentWeapon(): WeaponTierSpec { return currentClass().tiers[currentTierIdx]; }

function pushFeed(msg: string, color = '#00e676'): void {
  const box = document.getElementById('feedBox')!;
  const el = document.createElement('div');
  el.style.color = color;
  el.style.fontWeight = '700';
  el.style.textShadow = '0 1px 4px #000';
  el.textContent = msg;
  box.appendChild(el);
  if (box.children.length > 5) box.removeChild(box.firstChild!);
  setTimeout(() => { if (el.parentElement) el.remove(); }, 4500);
}

function applyClassLoadout(clsIdx: number, tierIdx: number): void {
  currentClassIdx = clsIdx;
  currentTierIdx = tierIdx;
  const w = currentWeapon();
  magAmmo = w.magSize;
  reserveAmmo = w.reserveMax;
  reloadTimer = 0;
  const accentColors = [0x00f0ff, 0xffb800, 0xff3b5c, 0x00e676, 0xb388ff];
  (gunAccent.material as THREE.MeshBasicMaterial).color.setHex(accentColors[clsIdx]);
  pushFeed(`클래스/무기 변경: ${currentClass().displayName} — [Tier ${w.tier}] ${w.name}`, '#00f0ff');
}

// --- Enemies (Automata Humanoids & Evil Human Synapse Enforcers) ---
interface EnemyBot {
  id: number;
  isSynapseElite: boolean; // True = Boosters + Homing Missiles, False = Ground Automata
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  wallhackMesh: THREE.Mesh; // Depth-Test False Silhouette for Hawkeye 6s Wallhack!
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  fireTimer: number;
  boostTimer: number;
}

const enemies: EnemyBot[] = [];
let nextBotId = 1;

const matAutomata = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.7 });
const matSynapse = new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x440011, roughness: 0.35, metalness: 0.75 });
// Hawkeye 6-Second Wallhack Shader Material (DepthTest disabled + high renderOrder!)
const matWallhack = new THREE.MeshBasicMaterial({
  color: 0xff1744,
  wireframe: false,
  transparent: true,
  opacity: 0.55,
  depthTest: false,
  depthWrite: false
});

function spawnEnemy(isSynapseElite: boolean, pos: THREE.Vector3): void {
  const root = new THREE.Group();
  root.position.copy(pos);

  const geo = new THREE.BoxGeometry(0.95, 1.85, 0.95);
  const bodyMesh = new THREE.Mesh(geo, isSynapseElite ? matSynapse.clone() : matAutomata.clone());
  bodyMesh.position.y = 0.925;

  const wallhackMesh = new THREE.Mesh(geo, matWallhack);
  wallhackMesh.position.y = 0.925;
  wallhackMesh.renderOrder = 999;
  wallhackMesh.visible = false;

  root.add(bodyMesh, wallhackMesh);
  scene.add(root);

  enemies.push({
    id: nextBotId++,
    isSynapseElite,
    root,
    bodyMesh,
    wallhackMesh,
    vel: new THREE.Vector3(),
    hp: isSynapseElite ? 200 : 140,
    maxHp: isSynapseElite ? 200 : 140,
    fireTimer: 1.5 + Math.random() * 2,
    boostTimer: 2.0 + Math.random() * 3
  });
}

function maintainBotPopulation(): void {
  const spawns = [
    new THREE.Vector3(-16, 7.2, 2),
    new THREE.Vector3(16, 7.2, 2),
    new THREE.Vector3(0, 14.3, -24),
    new THREE.Vector3(-12, 0.1, -14),
    new THREE.Vector3(12, 0.1, -14),
    new THREE.Vector3(0, 7.2, -15)
  ];
  while (enemies.length < 5) {
    const isSynapse = enemies.filter(e => e.isSynapseElite).length < 2;
    const sp = spawns[Math.floor(Math.random() * spawns.length)].clone();
    sp.x += (Math.random() - 0.5) * 4;
    spawnEnemy(isSynapse, sp);
  }
}
maintainBotPopulation();

// --- Homing Missiles (Permanent Tracking Critical Hit 110 DMG, 72 deg/s Turn Limit) ---
interface HomingMissile {
  fromPlayer: boolean;
  mesh: THREE.Mesh;
  dir: THREE.Vector3;
  targetEnemy?: EnemyBot;
  beepAcc: number;
}

const missiles: HomingMissile[] = [];
const MAX_MISSILE_TURN_RAD = (72 * Math.PI) / 180; // Validated in EXP-02!
const MISSILE_SPEED = 24.0;

function spawnHomingMissile(fromPlayer: boolean, origin: THREE.Vector3, targetEnemy?: EnemyBot): void {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshBasicMaterial({ color: fromPlayer ? 0x00f0ff : 0xff3b5c })
  );
  mesh.position.copy(origin);
  scene.add(mesh);

  const targetPos = fromPlayer && targetEnemy
    ? targetEnemy.root.position.clone().add(new THREE.Vector3(0, 1.0, 0))
    : playerPhys.position.clone().add(new THREE.Vector3(0, 1.1, 0));

  const dir = targetPos.sub(origin).normalize();
  missiles.push({ fromPlayer, mesh, dir, targetEnemy, beepAcc: 0 });
}

// --- Kill Drops: Emerald Nano Repair Potion (+100 HP) & Amber Magazine (+Ammo & +30 Fuel) ---
interface CoreDrop {
  type: 'potion' | 'ammo';
  mesh: THREE.Mesh;
  velY: number;
  life: number;
}
const drops: CoreDrop[] = [];

function spawnKillDrops(pos: THREE.Vector3): void {
  const potionMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: 0x00e676 })
  );
  potionMesh.position.copy(pos).add(new THREE.Vector3(-0.45, 0.8, 0));
  scene.add(potionMesh);
  drops.push({ type: 'potion', mesh: potionMesh, velY: 5.5, life: 16 });

  const ammoMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.45, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xffb800 })
  );
  ammoMesh.position.copy(pos).add(new THREE.Vector3(0.45, 0.8, 0));
  scene.add(ammoMesh);
  drops.push({ type: 'ammo', mesh: ammoMesh, velY: 5.0, life: 16 });
}

// --- Visual Tracer Lines ---
function spawnTracer(start: THREE.Vector3, end: THREE.Vector3, hexColor: number): void {
  const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
  const mat = new THREE.LineBasicMaterial({ color: hexColor, transparent: true, opacity: 0.85 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  setTimeout(() => {
    scene.remove(line);
    geo.dispose();
    mat.dispose();
  }, 75);
}

// --- Input & Pointer Lock ---
const keys: Record<string, boolean> = {};
let yaw = 0;
let pitch = 0;
let mouseDown = false;
let isPlaying = false;

const overlay = document.getElementById('overlay')!;
document.getElementById('startBtn')!.addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  isPlaying = document.pointerLockElement === renderer.domElement;
  overlay.classList.toggle('hidden', isPlaying);
});

document.addEventListener('mousemove', (e) => {
  if (!isPlaying) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch - e.movementY * 0.0022));
});

document.addEventListener('mousedown', (e) => {
  if (!isPlaying) return;
  if (e.button === 0) mouseDown = true;
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
});

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (!isPlaying) return;

  if (e.code === 'Space' && playerPhys.grounded) {
    playerPhys.triggerStandardHop();
  }
  if (e.code === 'KeyF' || e.code === 'ShiftLeft') {
    if (playerPhys.triggerBurstAscent()) {
      audio.playBoosterBurst();
      pushFeed('🚀 이카루스 고출력 부스터 도약! (-45 Fuel · 목표 15m)', '#00f0ff');
    }
  }
  if (e.code === 'KeyQ') activateSpecialArm();
  if (e.code === 'KeyR') startReload();
  if (e.code === 'KeyT') applyClassLoadout(currentClassIdx, (currentTierIdx + 1) % 3);
  if (e.code === 'Digit1') applyClassLoadout(0, currentTierIdx);
  if (e.code === 'Digit2') applyClassLoadout(1, currentTierIdx);
  if (e.code === 'Digit3') applyClassLoadout(2, currentTierIdx);
  if (e.code === 'Digit4') applyClassLoadout(3, currentTierIdx);
  if (e.code === 'Digit5') applyClassLoadout(4, currentTierIdx);
  if (e.code === 'KeyM') {
    // Training shortcut: force an enemy Synapse Homing Missile toward player
    spawnHomingMissile(false, new THREE.Vector3(0, 15.5, -22));
    pushFeed('🚨 [훈련] 적 시냅스 네메시스가 영구 유도 치명타탄을 발사했습니다! 10.5m 기둥 뒤로 급강하하세요!', '#ff3b5c');
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function startReload(): void {
  const w = currentWeapon();
  if (reloadTimer > 0 || magAmmo === w.magSize || reserveAmmo <= 0) return;
  reloadTimer = 1.15;
}

// --- 5-Class Signature Special Arms ---
function activateSpecialArm(): void {
  if (specialCooldown > 0) return;
  const cls = currentClass();
  specialCooldown = cls.specialCooldownSec;

  if (cls.id === 'hawkeye') {
    wallhackTimer = 6.0;
    audio.playPickup(true);
    pushFeed('📡 [호크아이] 6초 벽 투시 스캔 발동! 엄폐물 너머 모든 적 실루엣 노출!', '#ffb800');
  } else if (cls.id === 'gravity') {
    // Anti-Air Gravity Slam on target in front
    audio.playBoosterBurst();
    let slammed = 0;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    for (const bot of enemies) {
      const toBot = bot.root.position.clone().sub(camera.position);
      if (toBot.length() < 25 && camDir.dot(toBot.clone().normalize()) > 0.72) {
        bot.vel.y = -26;
        bot.root.position.y = Math.max(0.1, bot.root.position.y - 4);
        damageEnemy(bot, 45);
        slammed++;
      }
    }
    pushFeed(`🌀 [그래비티] 중력건 대공 슬램 발사! (${slammed}기 지면 강제 추락 타격)`, '#ffb800');
  } else if (cls.id === 'nemesis') {
    // Lock onto closest enemy to crosshair and launch permanent homing critical missile!
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    let bestBot: EnemyBot | undefined;
    let bestDot = 0.5;
    for (const bot of enemies) {
      const d = bot.root.position.clone().add(new THREE.Vector3(0, 1, 0)).sub(camera.position).normalize();
      const dt = camDir.dot(d);
      if (dt > bestDot) { bestDot = dt; bestBot = bot; }
    }
    if (bestBot) {
      const muzzle = camera.position.clone().add(camDir.multiplyScalar(1.2));
      spawnHomingMissile(true, muzzle, bestBot);
      audio.playBoosterBurst();
      pushFeed('🚀 [네메시스] 헌터-킬러 영구 추적 치명타 유도탄(110 DMG) 발사!', '#ff3b5c');
    } else {
      specialCooldown = 1.0;
      pushFeed('⚠️ 조준선 근처에 록온할 표적이 없습니다.', '#94a3b8');
    }
  } else if (cls.id === 'aegis') {
    aegisCharges = 2;
    audio.playPickup(true);
    pushFeed('🛡️ [이지스] A.D.S 트로피 방공망 가동! 접근하는 영구 유도탄 최대 2발 자동 레이저 요격!', '#00e676');
  } else if (cls.id === 'spectre') {
    stealthTimer = 4.0;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    playerPhys.position.addScaledVector(new THREE.Vector3(camDir.x, 0.25, camDir.z).normalize(), 6.5);
    audio.playBoosterBurst();
    pushFeed('👻 [스펙터] 4초 광학 미채 은신 & 공중 벡터 대시 발동!', '#b388ff');
  }
}

function showHitMarker(): void {
  const hm = document.getElementById('hitMarker')!;
  hm.style.opacity = '1';
  setTimeout(() => { hm.style.opacity = '0'; }, 85);
}

function damageEnemy(bot: EnemyBot, dmg: number): void {
  bot.hp -= dmg;
  showHitMarker();
  if (bot.hp <= 0) {
    const idx = enemies.indexOf(bot);
    if (idx !== -1) enemies.splice(idx, 1);
    const deathPos = bot.root.position.clone();
    scene.remove(bot.root);
    kills++;
    audio.playExplosion();
    spawnKillDrops(deathPos);

    const w = currentWeapon();
    if (w.killHalfReload) {
      magAmmo = Math.min(w.magSize, magAmmo + Math.ceil(w.magSize * 0.5));
    }
    pushFeed(
      `💥 ${bot.isSynapseElite ? '시냅스 집행단 엘리트' : '오토마타 휴머노이드'} 격파! ➔ 나노 포션 & 탄창 드랍!`,
      '#00e676'
    );
    setTimeout(maintainBotPopulation, 1600);
  }
}

function firePrimaryWeapon(): void {
  const w = currentWeapon();
  if (reloadTimer > 0 || fireCooldown > 0) return;
  if (magAmmo <= 0) {
    startReload();
    return;
  }

  magAmmo--;
  fireCooldown = 60 / w.rpm;
  if (stealthTimer > 0) stealthTimer = 0; // Firing breaks cloak!
  audio.playGunshot(w.pellets > 1 ? 120 : 210, w.pellets > 1 ? 0.14 : 0.08);

  // Recoil visual kick
  gunGroup.position.z = 0.07;

  let spread = w.spreadRad;
  if (!playerPhys.grounded) {
    if (playerPhys.flightMode === 'FEATHER_HOVER' && w.hoverStabilizer) spread *= 0.3;
    else if (playerPhys.flightMode === 'CUTOFF_DIVE' && w.diveTightSpread) spread *= 0.55;
    else spread *= 1.35;
  }

  const raycaster = new THREE.Raycaster();
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);

  for (let p = 0; p < w.pellets; p++) {
    const dir = forward.clone();
    dir.x += (Math.random() - 0.5) * spread * 2;
    dir.y += (Math.random() - 0.5) * spread * 2;
    dir.z += (Math.random() - 0.5) * spread * 2;
    dir.normalize();

    raycaster.set(camera.position, dir);
    let hitDist = 80;
    for (const b of arenaBlocks) {
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectBox(b.box, hitPt)) {
        const d = camera.position.distanceTo(hitPt);
        if (d < hitDist) hitDist = d;
      }
    }

    let hitEnemy: EnemyBot | null = null;
    for (const bot of enemies) {
      const intersects = raycaster.intersectObject(bot.bodyMesh, false);
      if (intersects.length > 0 && intersects[0].distance < hitDist) {
        hitDist = intersects[0].distance;
        hitEnemy = bot;
      }
    }

    const endPt = camera.position.clone().addScaledVector(dir, hitDist);
    const muzzleWorld = camera.position.clone().add(new THREE.Vector3(0, -0.12, 0)).addScaledVector(forward, 0.7);
    spawnTracer(muzzleWorld, endPt, 0x00f0ff);

    if (hitEnemy) {
      damageEnemy(hitEnemy, w.damage);
    }
  }
}

// --- Fixed-Step Simulation & Render Loop ---
let lastTime = performance.now();
const FIXED_DT = 1 / 120;
let accumulator = 0;

function updateSimulation(dt: number): void {
  // Timers
  if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);
  if (specialCooldown > 0) specialCooldown = Math.max(0, specialCooldown - dt);
  if (wallhackTimer > 0) wallhackTimer = Math.max(0, wallhackTimer - dt);
  if (stealthTimer > 0) stealthTimer = Math.max(0, stealthTimer - dt);

  if (reloadTimer > 0) {
    reloadTimer -= dt;
    if (reloadTimer <= 0) {
      const w = currentWeapon();
      const needed = w.magSize - magAmmo;
      const load = Math.min(needed, reserveAmmo);
      magAmmo += load;
      reserveAmmo -= load;
    }
  }

  if (mouseDown && isPlaying) firePrimaryWeapon();

  // Natural HP Regen Capped Strictly at 100 HP! (Core Design Rule)
  timeSinceDamaged += dt;
  if (timeSinceDamaged > 5.0 && playerHP < 100) {
    playerHP = Math.min(100, playerHP + 18 * dt);
  }
  if (playerShield > 0) {
    playerShield = Math.max(0, playerShield - 5 * dt);
  }

  // Movement wish direction
  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const wish = new THREE.Vector3();
  if (keys['KeyW']) wish.add(forward);
  if (keys['KeyS']) wish.sub(forward);
  if (keys['KeyD']) wish.add(right);
  if (keys['KeyA']) wish.sub(right);
  if (wish.lengthSq() > 0) wish.normalize();

  const holdingHover = !!keys['Space'] && !playerPhys.grounded;
  const forcingDive = !!keys['KeyC'] || !!keys['ControlLeft'];
  playerPhys.step(dt, wish, holdingHover, forcingDive, arenaBlocks);

  // Update Enemy Bots (Automata & Synapse Elites)
  for (const bot of enemies) {
    bot.wallhackMesh.visible = wallhackTimer > 0;

    // Simple vertical/horizontal patrol toward player sight
    const toPlayer = playerPhys.position.clone().sub(bot.root.position);
    const dist = toPlayer.length();

    // Synapse Elites actively use Booster Jumps!
    if (bot.isSynapseElite) {
      bot.boostTimer -= dt;
      if (bot.boostTimer <= 0 && bot.root.position.y < 1.0) {
        bot.vel.y = 21.0;
        bot.boostTimer = 4.5 + Math.random() * 2.5;
      }
    }

    bot.vel.y += -24 * dt;
    bot.root.position.y += bot.vel.y * dt;
    if (bot.root.position.y < 0) {
      bot.root.position.y = 0;
      bot.vel.y = 0;
    }
    for (const b of arenaBlocks) {
      if (
        bot.root.position.x > b.box.min.x && bot.root.position.x < b.box.max.x &&
        bot.root.position.z > b.box.min.z && bot.root.position.z < b.box.max.z &&
        bot.root.position.y <= b.box.max.y && bot.root.position.y >= b.box.max.y - 0.6 &&
        bot.vel.y <= 0
      ) {
        bot.root.position.y = b.box.max.y;
        bot.vel.y = 0;
      }
    }

    // Strafe movement
    const strafeAngle = performance.now() * 0.0015 + bot.id;
    bot.root.position.x = Math.max(-31, Math.min(31, bot.root.position.x + Math.cos(strafeAngle) * 2.4 * dt));

    // Enemy attacks (ignored while Spectre stealth is active unless Hawkeye scanned)
    if (stealthTimer <= 0 && isPlaying) {
      bot.fireTimer -= dt;
      if (bot.fireTimer <= 0 && dist < 44) {
        if (bot.isSynapseElite && missiles.filter(m => !m.fromPlayer).length === 0 && dist > 10) {
          // Synapse Elite fires Permanent Homing Critical Missile!
          spawnHomingMissile(false, bot.root.position.clone().add(new THREE.Vector3(0, 2.0, 0)));
          pushFeed('🚨 적 시냅스 엘리트가 [영구 유도 치명타탄]을 발사했습니다! 기둥 뒤로 급강하하세요!', '#ff3b5c');
          bot.fireTimer = 6.5;
        } else {
          // Standard shot
          const botEye = bot.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
          const pEye = playerPhys.position.clone().add(new THREE.Vector3(0, 1.2, 0));
          // Check cover occlusion
          const ray = new THREE.Ray(botEye, pEye.clone().sub(botEye).normalize());
          let blocked = false;
          for (const b of arenaBlocks) {
            const pt = new THREE.Vector3();
            if (ray.intersectBox(b.box, pt) && pt.distanceTo(botEye) < pEye.distanceTo(botEye)) {
              blocked = true;
              break;
            }
          }
          if (!blocked) {
            spawnTracer(botEye, pEye, 0xff3b5c);
            const hasGunShield = currentWeapon().gunShield && mouseDown;
            applyPlayerDamage(hasGunShield ? 6 : 11);
          }
          bot.fireTimer = bot.isSynapseElite ? 1.15 : 1.55;
        }
      }
    }
  }

  // Update Permanent Homing Missiles (72 deg/s turn limit + 10.5m Breaker Pillar collision!)
  let incomingThreat = false;
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    let targetPos: THREE.Vector3;
    if (m.fromPlayer) {
      if (!m.targetEnemy || m.targetEnemy.hp <= 0) {
        scene.remove(m.mesh);
        missiles.splice(i, 1);
        continue;
      }
      targetPos = m.targetEnemy.root.position.clone().add(new THREE.Vector3(0, 1.0, 0));
    } else {
      incomingThreat = true;
      targetPos = playerPhys.position.clone().add(new THREE.Vector3(0, 1.1, 0));

      // Aegis A.D.S Trophy Interception!
      if (aegisCharges > 0 && m.mesh.position.distanceTo(targetPos) < 10.0) {
        aegisCharges--;
        spawnTracer(targetPos, m.mesh.position.clone(), 0x00e676);
        audio.playExplosion();
        scene.remove(m.mesh);
        missiles.splice(i, 1);
        pushFeed(`🛡️ [이지스 A.D.S 요격 성공!] 적 영구 유도 미사일을 레이저로 격추했습니다! (잔여 ${aegisCharges}회)`, '#00e676');
        continue;
      }

      // Proximity beep audio
      const d = m.mesh.position.distanceTo(targetPos);
      m.beepAcc += dt;
      const interval = Math.max(0.11, Math.min(0.45, d / 45));
      if (m.beepAcc >= interval) {
        m.beepAcc = 0;
        audio.playMissileBeep(d < 12);
      }
    }

    const desired = targetPos.clone().sub(m.mesh.position).normalize();
    const dotVal = Math.max(-1, Math.min(1, m.dir.dot(desired)));
    const angle = Math.acos(dotVal);
    const maxStep = MAX_MISSILE_TURN_RAD * dt;
    if (angle > 0.0001) {
      const t = Math.min(1, maxStep / angle);
      m.dir.lerp(desired, t).normalize();
    }

    m.mesh.position.addScaledVector(m.dir, MISSILE_SPEED * dt);

    // Check Terrain / 10.5m Breaker Pillar Collision!
    let hitWorld = m.mesh.position.y <= 0.15;
    let hitBreaker = false;
    for (const b of arenaBlocks) {
      if (b.box.containsPoint(m.mesh.position)) {
        hitWorld = true;
        if (b.isBreakerPillar) hitBreaker = true;
        break;
      }
    }
    if (hitWorld) {
      audio.playExplosion();
      scene.remove(m.mesh);
      missiles.splice(i, 1);
      if (!m.fromPlayer) {
        pushFeed(
          hitBreaker
            ? '🔥 [하이라이트 파훼 성공!] 급강하로 적 영구 유도탄을 10.5m 브레이커 필러에 처박아 폭파시켰습니다!'
            : '💥 적 영구 유도 미사일이 지형에 충돌해 폭파되었습니다!',
          '#ffb800'
        );
      }
      continue;
    }

    // Check Target Impact
    if (m.mesh.position.distanceTo(targetPos) < 1.15) {
      audio.playExplosion();
      scene.remove(m.mesh);
      missiles.splice(i, 1);
      if (m.fromPlayer && m.targetEnemy) {
        damageEnemy(m.targetEnemy, 110);
        pushFeed('💥 헌터-킬러 유도탄 치명타 적중! (110 DMG — 주무기로 마무리하세요!)', '#00f0ff');
      } else if (!m.fromPlayer) {
        applyPlayerDamage(110); // Critical hit, non-lethal from 200 HP!
        pushFeed('💥 적 영구 유도탄 치명타 피격! (-110 HP · 한 방 즉사 방지 작동! 포션을 획득하세요!)', '#ff3b5c');
      }
    }
  }

  document.getElementById('alertBanner')!.style.display = incomingThreat ? 'block' : 'none';

  // Update Kill Drops (Core Harvest)
  const pickupRadius = currentWeapon().coreMagnet8m ? 8.0 : 2.5;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.life -= dt;
    d.velY -= 18 * dt;
    d.mesh.position.y += d.velY * dt;
    if (d.mesh.position.y < 0.45) {
      d.mesh.position.y = 0.45;
      d.velY = 0;
    }
    d.mesh.rotation.y += 2.5 * dt;

    const dist = d.mesh.position.distanceTo(playerPhys.position);
    if (dist < pickupRadius) {
      // Magnetic pull
      d.mesh.position.lerp(playerPhys.position, Math.min(1, 16 * dt));
    }
    if (dist < 1.6) {
      if (d.type === 'potion') {
        const total = playerHP + 100;
        if (total > 200) {
          playerShield = Math.min(35, playerShield + (total - 200));
          playerHP = 200;
        } else {
          playerHP = total;
        }
        audio.playPickup(true);
        pushFeed('💊 나노 리페어 포션 흡수! (+100 HP 회복)', '#00e676');
      } else {
        const w = currentWeapon();
        reserveAmmo = Math.min(w.reserveMax, reserveAmmo + Math.ceil(w.reserveMax * 0.5));
        magAmmo = Math.min(w.magSize, magAmmo + Math.ceil(w.magSize * 0.5));
        playerPhys.fuel = Math.min(100, playerPhys.fuel + 30);
        audio.playPickup(false);
        pushFeed('🔋 에너지 탄창 흡수! (+탄약 50% & 부스터 연료 +30 즉시 냉각)', '#ffb800');
      }
      scene.remove(d.mesh);
      drops.splice(i, 1);
      continue;
    }
    if (d.life <= 0) {
      scene.remove(d.mesh);
      drops.splice(i, 1);
    }
  }
}

function applyPlayerDamage(dmg: number): void {
  timeSinceDamaged = 0;
  let rem = dmg;
  if (playerShield > 0) {
    const abs = Math.min(playerShield, rem);
    playerShield -= abs;
    rem -= abs;
  }
  playerHP -= rem;
  if (playerHP <= 0) {
    playerHP = 200;
    playerShield = 0;
    playerPhys.position.set(0, 0.2, 20);
    playerPhys.velocity.set(0, 0, 0);
    playerPhys.fuel = 100;
    pushFeed('⚡ 외골격 긴급 재기동 완료 (리스폰)', '#00f0ff');
  }
}

function updateCameraAndHUD(): void {
  camera.position.set(
    playerPhys.position.x,
    playerPhys.position.y + PHYSICS_CONSTANTS.PLAYER_EYE_HEIGHT,
    playerPhys.position.z
  );
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  // Dynamic FOV boost on Cut-off Dive
  const targetFov = playerPhys.flightMode === 'CUTOFF_DIVE' ? 92 : 85;
  camera.fov += (targetFov - camera.fov) * 0.15;
  camera.updateProjectionMatrix();

  gunGroup.position.z += (0 - gunGroup.position.z) * 0.22;

  // HUD DOM Updates
  const cls = currentClass();
  const w = currentWeapon();
  document.getElementById('clsTitle')!.textContent = cls.displayName;
  document.getElementById('wpnTitle')!.textContent = `[Tier ${w.tier}] ${w.name}`;
  document.getElementById('perkText')!.textContent = `모듈: ${w.perkSummary}`;

  document.getElementById('killScore')!.textContent =
    `KILLS: ${kills} | ALTITUDE: ${playerPhys.position.y.toFixed(1)}m`;
  document.getElementById('flightState')!.textContent =
    `MODE: ${playerPhys.flightMode}${stealthTimer > 0 ? ' [CLOAKED]' : ''}${wallhackTimer > 0 ? ' [6s WALLHACK]' : ''}`;

  const shieldStr = playerShield > 0 ? ` (+${Math.round(playerShield)})` : '';
  document.getElementById('hpVal')!.textContent = `${Math.round(playerHP)} / 200${shieldStr}`;
  const hpFill = document.getElementById('hpFill')!;
  hpFill.style.width = `${Math.min(100, (playerHP / 200) * 100)}%`;
  hpFill.style.background = playerShield > 0 ? '#00f0ff' : (playerHP < 80 ? '#ff3b5c' : '#00e676');

  document.getElementById('fuelVal')!.textContent = `${Math.round(playerPhys.fuel)} / 100`;
  document.getElementById('fuelFill')!.style.width = `${playerPhys.fuel}%`;

  document.getElementById('ammoBig')!.textContent =
    reloadTimer > 0 ? 'RELOADING...' : `${magAmmo} / ${reserveAmmo}`;

  document.getElementById('specialStatus')!.textContent =
    specialCooldown > 0
      ? `[Q] ${cls.specialName}: ${specialCooldown.toFixed(1)}s`
      : `[Q] ${cls.specialName}: READY`;
}

function animate(now: number): void {
  const frameDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (isPlaying) {
    accumulator += frameDt;
    while (accumulator >= FIXED_DT) {
      updateSimulation(FIXED_DT);
      accumulator -= FIXED_DT;
    }
  }

  updateCameraAndHUD();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
