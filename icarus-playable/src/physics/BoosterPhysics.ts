import * as THREE from 'three';

export interface ArenaBlock {
  box: THREE.Box3;
  isBreakerPillar?: boolean;
}

export type FlightMode = 'GROUNDED' | 'BURST_ASCENT' | 'FEATHER_HOVER' | 'CUTOFF_DIVE';

/**
 * Empirically Validated Physics Constants (from validation/run_validation_suite.js)
 * - Gravity: -28.0 m/s^2
 * - Burst Impulse: 29.18 m/s (~15.08m peak altitude -> reaches 3F 14.5m Sky Perch without jump pads!)
 * - Feather Hover: -2.5 m/s controlled descent (22 Fuel/s)
 * - Cut-off Dive: -22.0 m/s rapid evasion dive (0 Fuel, immediate cooldown recovery)
 */
export const PHYSICS_CONSTANTS = {
  GRAVITY: -28.0,
  STANDARD_HOP_VY: 8.5,
  BURST_IMPULSE_VY: 29.18,
  BURST_FUEL_COST: 45,
  HOVER_TARGET_VY: -2.5,
  HOVER_FUEL_PER_SEC: 22,
  DIVE_MAX_VY: -22.0,
  FUEL_REGEN_PER_SEC: 40,
  PLAYER_RADIUS: 0.55,
  PLAYER_EYE_HEIGHT: 1.7
};

export class PlayerPhysicsState {
  position = new THREE.Vector3(0, 0.1, 18);
  velocity = new THREE.Vector3();
  fuel = 100;
  grounded = false;
  flightMode: FlightMode = 'GROUNDED';
  empLockTimer = 0;

  triggerStandardHop(): boolean {
    if (!this.grounded) return false;
    this.velocity.y = PHYSICS_CONSTANTS.STANDARD_HOP_VY;
    this.grounded = false;
    this.flightMode = 'BURST_ASCENT';
    return true;
  }

  triggerBurstAscent(): boolean {
    if (this.empLockTimer > 0 || this.fuel < PHYSICS_CONSTANTS.BURST_FUEL_COST) return false;
    this.fuel -= PHYSICS_CONSTANTS.BURST_FUEL_COST;
    this.velocity.y = PHYSICS_CONSTANTS.BURST_IMPULSE_VY;
    this.grounded = false;
    this.flightMode = 'BURST_ASCENT';
    return true;
  }

  step(
    dt: number,
    wishDir: THREE.Vector3,
    holdingHover: boolean,
    forcingDive: boolean,
    blocks: ArenaBlock[]
  ): void {
    if (this.empLockTimer > 0) this.empLockTimer = Math.max(0, this.empLockTimer - dt);

    const moveSpeed = this.flightMode === 'FEATHER_HOVER' ? 8.2 : 10.4;
    this.velocity.x = wishDir.x * moveSpeed;
    this.velocity.z = wishDir.z * moveSpeed;

    // Vertical state machine
    if (!this.grounded) {
      if (forcingDive) {
        this.flightMode = 'CUTOFF_DIVE';
        this.velocity.y = Math.max(
          PHYSICS_CONSTANTS.DIVE_MAX_VY,
          this.velocity.y + PHYSICS_CONSTANTS.GRAVITY * 1.55 * dt - 2.5 * dt
        );
      } else if (this.velocity.y > 0.5) {
        this.flightMode = 'BURST_ASCENT';
        this.velocity.y += PHYSICS_CONSTANTS.GRAVITY * dt;
      } else if (holdingHover && this.fuel > 0 && this.empLockTimer <= 0) {
        this.flightMode = 'FEATHER_HOVER';
        this.fuel = Math.max(0, this.fuel - PHYSICS_CONSTANTS.HOVER_FUEL_PER_SEC * dt);
        this.velocity.y += (PHYSICS_CONSTANTS.HOVER_TARGET_VY - this.velocity.y) * Math.min(1, 14 * dt);
      } else {
        this.flightMode = 'CUTOFF_DIVE';
        this.velocity.y = Math.max(
          PHYSICS_CONSTANTS.DIVE_MAX_VY,
          this.velocity.y + PHYSICS_CONSTANTS.GRAVITY * 1.35 * dt
        );
      }
    } else {
      this.flightMode = 'GROUNDED';
      this.fuel = Math.min(100, this.fuel + PHYSICS_CONSTANTS.FUEL_REGEN_PER_SEC * dt);
    }

    // Horizontal movement & AABB resolution
    const r = PHYSICS_CONSTANTS.PLAYER_RADIUS;
    const h = PHYSICS_CONSTANTS.PLAYER_EYE_HEIGHT;

    this.position.x += this.velocity.x * dt;
    this.resolveHorizontal(blocks, r, h, 'x');

    this.position.z += this.velocity.z * dt;
    this.resolveHorizontal(blocks, r, h, 'z');

    // Vertical movement & landing resolution
    const prevY = this.position.y;
    this.position.y += this.velocity.y * dt;
    this.grounded = false;

    if (this.position.y <= 0) {
      this.position.y = 0;
      this.velocity.y = 0;
      this.grounded = true;
      this.flightMode = 'GROUNDED';
    }

    for (const b of blocks) {
      const box = b.box;
      if (
        this.position.x + r > box.min.x &&
        this.position.x - r < box.max.x &&
        this.position.z + r > box.min.z &&
        this.position.z - r < box.max.z
      ) {
        // Landing on top of platform
        if (prevY >= box.max.y - 0.15 && this.position.y <= box.max.y && this.velocity.y <= 0) {
          this.position.y = box.max.y;
          this.velocity.y = 0;
          this.grounded = true;
          this.flightMode = 'GROUNDED';
        } else if (prevY + h <= box.min.y + 0.15 && this.position.y + h >= box.min.y && this.velocity.y > 0) {
          // Head bump
          this.position.y = box.min.y - h;
          this.velocity.y = 0;
        }
      }
    }

    // Arena outer boundary clamp (-34m ~ +34m)
    this.position.x = Math.max(-33.5, Math.min(33.5, this.position.x));
    this.position.z = Math.max(-33.5, Math.min(33.5, this.position.z));
  }

  private resolveHorizontal(blocks: ArenaBlock[], r: number, h: number, axis: 'x' | 'z'): void {
    for (const b of blocks) {
      const box = b.box;
      if (this.position.y + h > box.min.y + 0.15 && this.position.y < box.max.y - 0.15) {
        if (
          this.position.x + r > box.min.x &&
          this.position.x - r < box.max.x &&
          this.position.z + r > box.min.z &&
          this.position.z - r < box.max.z
        ) {
          if (axis === 'x') {
            if (this.velocity.x > 0) this.position.x = box.min.x - r;
            else if (this.velocity.x < 0) this.position.x = box.max.x + r;
          } else {
            if (this.velocity.z > 0) this.position.z = box.min.z - r;
            else if (this.velocity.z < 0) this.position.z = box.max.z + r;
          }
        }
      }
    }
  }
}
