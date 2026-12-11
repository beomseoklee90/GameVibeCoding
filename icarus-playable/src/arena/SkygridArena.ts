import * as THREE from 'three';
import { ArenaBlock } from '../physics/BoosterPhysics';

/**
 * Builds "Skygrid Arena 01" — No Jump Pads!
 * Designed strictly around the 3-Tier Elevation Rule & 10.5m Breaker Pillars validated in EXP-01/EXP-02:
 *  - 1F Ground Grid (0m): Close-quarters core harvest zone
 *  - 2F Mid-Deck Bridges (7.0m): Tactical flanks
 *  - 3F Sky Perches (14.2m): Accessible ONLY via ICARUS High-Output Booster Ascent (15.08m reach)
 *  - Breaker Pillars (10.5m height): Calibrated to shatter 72 deg/s permanent homing missiles on Cut-off Dive!
 */
export function buildSkygridArena(scene: THREE.Scene): ArenaBlock[] {
  const blocks: ArenaBlock[] = [];

  // Lighting & Atmosphere
  scene.background = new THREE.Color(0x060a12);
  scene.fog = new THREE.FogExp2(0x060a12, 0.011);

  const hemi = new THREE.HemisphereLight(0x88ccff, 0x111827, 0.85);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xdbeafe, 1.15);
  dir.position.set(22, 42, 18);
  scene.add(dir);

  // Ground Grid
  const floorGeo = new THREE.PlaneGeometry(70, 70);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.75,
    metalness: 0.35
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const grid = new THREE.GridHelper(70, 35, 0x00f0ff, 0x1e293b);
  grid.position.y = 0.02;
  scene.add(grid);

  const matMidDeck = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
  const matSkyPerch = new THREE.MeshStandardMaterial({
    color: 0x16243d,
    emissive: 0x003344,
    emissiveIntensity: 0.5,
    roughness: 0.4,
    metalness: 0.7
  });
  const matPillar = new THREE.MeshStandardMaterial({
    color: 0x26354d,
    emissive: 0x331a00,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    metalness: 0.65
  });

  function addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    edgeColor: number,
    isBreakerPillar = false
  ): void {
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    scene.add(mesh);

    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: edgeColor }));
    mesh.add(line);

    const box = new THREE.Box3(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2)
    );
    blocks.push({ box, isBreakerPillar });
  }

  // --- 10.5m Calibrated Breaker Pillars (4 Tactical Missile-Shatter Columns) ---
  const pillarCoords = [
    [-8, -4],
    [8, -4],
    [-8, 10],
    [8, 10]
  ];
  for (const [px, pz] of pillarCoords) {
    addBox(px, 5.25, pz, 2.5, 10.5, 2.5, matPillar, 0xffb800, true);
  }

  // --- 2F Mid-Deck Platforms (7.0m top surface) ---
  addBox(-17, 6.6, 2, 8, 0.8, 14, matMidDeck, 0x38bdf8);
  addBox(17, 6.6, 2, 8, 0.8, 14, matMidDeck, 0x38bdf8);
  addBox(0, 6.6, -15, 16, 0.8, 7, matMidDeck, 0x38bdf8);

  // --- 3F Sky Perches (14.2m top surface — Pure Booster Ascent Required!) ---
  addBox(0, 13.8, -24, 12, 0.8, 7, matSkyPerch, 0x00f0ff);
  addBox(-22, 13.8, -12, 7, 0.8, 7, matSkyPerch, 0x00f0ff);
  addBox(22, 13.8, -12, 7, 0.8, 7, matSkyPerch, 0x00f0ff);
  addBox(0, 13.8, 24, 10, 0.8, 6, matSkyPerch, 0x00f0ff);

  // --- 1F Ground Tactical Cover Blocks ---
  addBox(0, 1.3, 3, 4.5, 2.6, 1.4, matMidDeck, 0x475569);
  addBox(-5, 1.2, -9, 3.2, 2.4, 1.4, matMidDeck, 0x475569);
  addBox(5, 1.2, -9, 3.2, 2.4, 1.4, matMidDeck, 0x475569);

  return blocks;
}
