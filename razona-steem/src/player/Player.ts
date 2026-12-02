/**
 * Player Controller + modelo procedural del protagonista (investigador 2045).
 * Animaciones procedurales: caminar, correr, saltar, esquivar, agacharse, examinar,
 * escanear, usar terminales, recoger documentos e interactuar.
 */
import * as THREE from 'three';
import type { CollisionWorld } from '../world/Collision';
import type { Appearance } from '../systems/GameState';
import { PALETTE } from '../world/Materials';

export const SKIN_TONES = [0xf1d0b5, 0xd9a882, 0xb98563, 0x8d5a3b, 0x5e3a24];
export const HAIR_COLORS = [0x1d1612, 0x4a2c1a, 0x8a5a2b, 0xc9a35a, 0x2c3a66, 0x7a2a4a];
export const JACKETS = [0x1c2a44, 0x2c2f36, 0xe8ecf2, 0x3b2a55, 0x1f4a44, 0x6a2f24];
export const ACCENTS = [PALETTE.cyan, PALETTE.electric, PALETTE.alpha, PALETTE.omega, 0x5cff9b];
export const HAIR_STYLES = 4; // corto, coleta, rizado, rapado
export const ACCESSORIES = 3; // ninguno, gafas AR, auriculares

type Action = 'none' | 'scan' | 'examine' | 'terminal' | 'pickup' | 'talk';

export class Player {
  root = new THREE.Group();
  private body = new THREE.Group();
  private hips = new THREE.Group();
  private torso = new THREE.Group();
  private head = new THREE.Group();
  private armL = new THREE.Group(); private armR = new THREE.Group();
  private foreL = new THREE.Group(); private foreR = new THREE.Group();
  private legL = new THREE.Group(); private legR = new THREE.Group();
  private shinL = new THREE.Group(); private shinR = new THREE.Group();
  private hairGroup = new THREE.Group();
  private accGroup = new THREE.Group();
  private mats: Record<string, THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = {};
  scannerGlow!: THREE.Mesh;
  scannerLight!: THREE.PointLight;

  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  facing = 0;
  y = 0; vy = 0; grounded = true;
  crouching = false;
  dodgeT = 0; private dodgeDir = new THREE.Vector2();
  action: Action = 'none'; actionT = 0;
  private phase = 0;
  speed = 0;
  radius = 0.4;
  lastSafe = new THREE.Vector3();
  private stuckTime = 0;
  onFootstep: ((run: boolean) => void) | null = null;
  onRecover: (() => void) | null = null;
  private lastStepSign = 0;

  constructor(appearance: Appearance) {
    this.buildModel();
    this.applyAppearance(appearance);
    this.root.add(this.body);
  }

  private mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  }

  private buildModel() {
    const M = this.mats;
    M.skin = new THREE.MeshStandardMaterial({ color: SKIN_TONES[2], roughness: 0.6 });
    M.jacket = new THREE.MeshStandardMaterial({ color: JACKETS[0], roughness: 0.55, metalness: 0.1 });
    M.pants = new THREE.MeshStandardMaterial({ color: 0x232833, roughness: 0.8 });
    M.shoes = new THREE.MeshStandardMaterial({ color: 0xf0f6ff, roughness: 0.4 });
    M.hair = new THREE.MeshStandardMaterial({ color: HAIR_COLORS[0], roughness: 0.8 });
    M.pack = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.5, metalness: 0.3 });
    M.accent = new THREE.MeshBasicMaterial({ color: ACCENTS[0] });
    M.eyes = new THREE.MeshBasicMaterial({ color: 0x10141b });

    this.body.add(this.hips); this.hips.position.y = 0.95;
    // Piernas
    for (const [leg, shin, x] of [[this.legL, this.shinL, -0.11], [this.legR, this.shinR, 0.11]] as const) {
      leg.position.set(x, 0, 0); this.hips.add(leg);
      this.mesh(new THREE.CapsuleGeometry(0.085, 0.32, 4, 8), M.pants, leg, 0, -0.22, 0);
      shin.position.y = -0.46; leg.add(shin);
      this.mesh(new THREE.CapsuleGeometry(0.075, 0.32, 4, 8), M.pants, shin, 0, -0.2, 0);
      const shoe = this.mesh(new THREE.BoxGeometry(0.13, 0.09, 0.26), M.shoes, shin, 0, -0.44, 0.04);
      this.mesh(new THREE.BoxGeometry(0.135, 0.02, 0.27), M.accent, shoe, 0, -0.035, 0); // suela luminosa
    }
    // Torso + chaqueta
    this.torso.position.y = 0.08; this.hips.add(this.torso);
    this.mesh(new THREE.CapsuleGeometry(0.19, 0.32, 4, 10), M.jacket, this.torso, 0, 0.28, 0).scale.set(1, 1, 0.75);
    this.mesh(new THREE.BoxGeometry(0.02, 0.36, 0.02), M.accent, this.torso, 0, 0.3, 0.145); // cremallera luminosa
    this.mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 14), M.jacket, this.torso, 0, 0.56, 0).rotation.x = Math.PI / 2; // cuello
    // Mochila funcional
    const pack = this.mesh(new THREE.BoxGeometry(0.3, 0.36, 0.14), M.pack, this.torso, 0, 0.3, -0.2);
    this.mesh(new THREE.BoxGeometry(0.22, 0.03, 0.01), M.accent, pack, 0, 0.1, -0.075);
    // Cabeza
    this.head.position.y = 0.72; this.torso.add(this.head);
    this.mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.1, 8), M.skin, this.head, 0, -0.08, 0);
    this.mesh(new THREE.SphereGeometry(0.135, 16, 12), M.skin, this.head, 0, 0.08, 0).scale.set(0.95, 1.1, 1);
    this.mesh(new THREE.SphereGeometry(0.018, 6, 6), M.eyes, this.head, -0.048, 0.1, 0.122);
    this.mesh(new THREE.SphereGeometry(0.018, 6, 6), M.eyes, this.head, 0.048, 0.1, 0.122);
    this.head.add(this.hairGroup); this.head.add(this.accGroup);
    // Brazos
    for (const [arm, fore, x] of [[this.armL, this.foreL, -0.25], [this.armR, this.foreR, 0.25]] as const) {
      arm.position.set(x, 0.5, 0); this.torso.add(arm);
      this.mesh(new THREE.CapsuleGeometry(0.065, 0.24, 4, 8), M.jacket, arm, 0, -0.16, 0);
      fore.position.y = -0.34; arm.add(fore);
      this.mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), M.jacket, fore, 0, -0.14, 0);
      this.mesh(new THREE.SphereGeometry(0.06, 8, 8), M.skin, fore, 0, -0.32, 0);
    }
    // STEEM SCANNER en la muñeca izquierda
    const dev = this.mesh(new THREE.BoxGeometry(0.1, 0.05, 0.13), M.pack, this.foreL, 0, -0.22, 0.02);
    this.scannerGlow = this.mesh(new THREE.BoxGeometry(0.08, 0.012, 0.1), M.accent, dev, 0, 0.03, 0);
    this.scannerLight = new THREE.PointLight(ACCENTS[0], 0, 4, 2); this.scannerLight.position.set(0, 0.1, 0.1); dev.add(this.scannerLight);
  }

  applyAppearance(a: Appearance) {
    (this.mats.skin as THREE.MeshStandardMaterial).color.setHex(SKIN_TONES[a.skin % SKIN_TONES.length]);
    (this.mats.hair as THREE.MeshStandardMaterial).color.setHex(HAIR_COLORS[a.hairColor % HAIR_COLORS.length]);
    (this.mats.jacket as THREE.MeshStandardMaterial).color.setHex(JACKETS[a.jacket % JACKETS.length]);
    (this.mats.accent as THREE.MeshBasicMaterial).color.setHex(ACCENTS[a.accent % ACCENTS.length]);
    this.scannerLight.color.setHex(ACCENTS[a.accent % ACCENTS.length]);
    this.hairGroup.clear(); this.accGroup.clear();
    const H = this.mats.hair;
    switch (a.hair % HAIR_STYLES) {
      case 0: this.mesh(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), H, this.hairGroup, 0, 0.1, -0.01); break;
      case 1: this.mesh(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), H, this.hairGroup, 0, 0.1, -0.01);
        this.mesh(new THREE.CapsuleGeometry(0.045, 0.18, 4, 8), H, this.hairGroup, 0, 0.0, -0.16).rotation.x = 0.4; break;
      case 2: for (let i = 0; i < 14; i++) { const a2 = (i / 14) * Math.PI * 2; this.mesh(new THREE.SphereGeometry(0.06, 8, 6), H, this.hairGroup, Math.cos(a2) * 0.11, 0.17 + (i % 2) * 0.03, Math.sin(a2) * 0.11 - 0.02); }
        this.mesh(new THREE.SphereGeometry(0.12, 10, 8), H, this.hairGroup, 0, 0.2, -0.02); break;
      case 3: this.mesh(new THREE.SphereGeometry(0.139, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), H, this.hairGroup, 0, 0.09, 0); break;
    }
    if (a.accessory % ACCESSORIES === 1) {
      const vis = this.mesh(new THREE.BoxGeometry(0.24, 0.05, 0.03), new THREE.MeshBasicMaterial({ color: ACCENTS[a.accent % ACCENTS.length], transparent: true, opacity: 0.7 }), this.accGroup, 0, 0.1, 0.13);
      vis.castShadow = false;
    } else if (a.accessory % ACCESSORIES === 2) {
      const band = this.mesh(new THREE.TorusGeometry(0.15, 0.015, 6, 16, Math.PI), this.mats.pack, this.accGroup, 0, 0.1, 0); band.rotation.y = Math.PI / 2;
      this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), this.mats.accent, this.accGroup, -0.145, 0.08, 0).rotation.z = Math.PI / 2;
      this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), this.mats.accent, this.accGroup, 0.145, 0.08, 0).rotation.z = Math.PI / 2;
    }
  }

  setPosition(x: number, z: number, rot = this.facing) {
    this.pos.set(x, 0, z); this.y = 0; this.vy = 0; this.facing = rot; this.lastSafe.copy(this.pos);
    this.root.position.set(x, 0, z); this.root.rotation.y = rot;
  }

  play(a: Action, dur = 0.9) { this.action = a; this.actionT = dur; }

  /**
   * @param move dirección deseada en el mundo (ya rotada por la cámara), magnitud 0..1
   */
  update(dt: number, move: THREE.Vector2, wantRun: boolean, wantJump: boolean, crouchHeld: boolean, crouchTap: boolean, world: CollisionWorld, frozen: boolean) {
    const mag = frozen ? 0 : Math.min(1, move.length());
    // Esquivar: pulsación de Ctrl mientras se corre
    if (!frozen && crouchTap && wantRun && mag > 0.3 && this.grounded && this.dodgeT <= 0) {
      this.dodgeT = 0.42; this.dodgeDir.copy(move).normalize();
    }
    this.crouching = !frozen && crouchHeld && this.dodgeT <= 0 && this.grounded && !wantRun;
    const maxSpeed = this.crouching ? 1.8 : wantRun ? 7.2 : 3.6;
    const target = new THREE.Vector2(move.x, move.y).multiplyScalar(maxSpeed * (mag > 0 ? 1 : 0));
    if (mag > 0 && mag < 1) target.multiplyScalar(mag);
    const accel = this.grounded ? 14 : 4;
    this.vel.x += (target.x - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (target.y - this.vel.z) * Math.min(1, accel * dt);
    if (this.dodgeT > 0) {
      this.dodgeT -= dt;
      this.vel.x = this.dodgeDir.x * 11; this.vel.z = this.dodgeDir.y * 11;
    }
    if (!frozen && wantJump && this.grounded && !this.crouching) { this.vy = 5.2; this.grounded = false; this.onFootstep?.(true); }
    this.vy -= 15 * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) { if (!this.grounded && this.vy < -3) this.onFootstep?.(false); this.y = 0; this.vy = 0; this.grounded = true; }

    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const res = world.resolve(nx, nz, this.radius, this.y);
    // corregir velocidad si chocamos (evita "pegarse")
    if (dt > 0) { this.vel.x = (res.x - this.pos.x) / dt; this.vel.z = (res.z - this.pos.z) / dt; }
    this.pos.x = res.x; this.pos.z = res.z;

    // Recuperación automática si queda atrapado o fuera del mapa
    if (!world.isFree(this.pos.x, this.pos.z, this.radius * 0.8)) {
      this.stuckTime += dt;
      if (this.stuckTime > 0.8) this.recover(world);
    } else {
      this.stuckTime = 0;
      if (this.grounded) this.lastSafe.set(this.pos.x, 0, this.pos.z);
    }
    if (!Number.isFinite(this.pos.x) || !Number.isFinite(this.pos.z) || this.y < -5) this.recover(world);

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.2 && this.dodgeT <= 0) {
      const targetRot = Math.atan2(this.vel.x, this.vel.z);
      let d = targetRot - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, 12 * dt);
    }
    this.root.position.set(this.pos.x, this.y, this.pos.z);
    this.root.rotation.y = this.facing;
    this.animate(dt);
  }

  recover(world: CollisionWorld) {
    const p = world.nearestFree(this.lastSafe.x, this.lastSafe.z, this.radius) ?? world.nearestFree(this.pos.x, this.pos.z, this.radius, 80);
    if (p) { this.pos.set(p.x, 0, p.z); this.vel.set(0, 0, 0); this.y = 0; this.vy = 0; }
    this.stuckTime = 0;
    this.onRecover?.();
  }

  private animate(dt: number) {
    const s = this.speed;
    const running = s > 4.5;
    this.phase += dt * (running ? 11 : 7.5) * Math.min(1, s / 2 + 0.05);
    const amp = Math.min(1, s / 3.6) * (running ? 1.15 : 0.75);
    const sw = Math.sin(this.phase) * amp;
    // pasos (sonido)
    const sign = Math.sign(Math.sin(this.phase));
    if (s > 0.6 && this.grounded && sign !== this.lastStepSign) { this.onFootstep?.(running); }
    this.lastStepSign = sign;

    const crouch = this.crouching ? 1 : 0;
    this.hips.position.y = THREE.MathUtils.lerp(this.hips.position.y, 0.95 - crouch * 0.32 + Math.abs(Math.cos(this.phase)) * 0.04 * amp, 0.3);
    this.legL.rotation.x = sw * 0.9 - crouch * 0.9; this.legR.rotation.x = -sw * 0.9 - crouch * 0.9;
    this.shinL.rotation.x = Math.max(0, -Math.sin(this.phase + 1)) * amp * 1.2 + crouch * 1.5;
    this.shinR.rotation.x = Math.max(0, Math.sin(this.phase + 1)) * amp * 1.2 + crouch * 1.5;
    this.torso.rotation.x = (running ? 0.18 : 0.05) * amp + crouch * 0.35;
    let aL = -sw * 0.8, aR = sw * 0.8, fL = -0.25 - amp * 0.3, fR = -0.25 - amp * 0.3, headX = 0;
    let armLz = 0.08, armRz = -0.08;
    if (!this.grounded) { aL = aR = -2.6; fL = fR = -0.3; this.legL.rotation.x = -0.6; this.shinL.rotation.x = 1.1; }
    if (this.dodgeT > 0) { this.torso.rotation.x = 0.9; aL = aR = -1.2; this.legL.rotation.x = -1.2; this.legR.rotation.x = -0.6; this.shinL.rotation.x = this.shinR.rotation.x = 1.6; }
    if (this.action !== 'none') {
      this.actionT -= dt;
      const k = Math.min(1, Math.min(this.actionT, 0.9 - this.actionT + 0.3) * 4);
      switch (this.action) {
        case 'scan': aL = -1.5 * k; fL = -1.2 * k; armLz = 0.5 * k; headX = 0.25 * k; break;
        case 'examine': this.torso.rotation.x = 0.5 * k; headX = 0.4 * k; aR = -0.9 * k; fR = -1 * k; break;
        case 'terminal': aR = -1.3 * k; fR = -0.4 * k; aL = -1.1 * k; fL = -0.5 * k; break;
        case 'pickup': this.torso.rotation.x = 0.9 * k; aR = -1.4 * k; this.hips.position.y -= 0.25 * k; this.legL.rotation.x = this.legR.rotation.x = -0.8 * k; this.shinL.rotation.x = this.shinR.rotation.x = 1.2 * k; break;
        case 'talk': aR = -0.5 * k + Math.sin(this.actionT * 8) * 0.2; fR = -0.8 * k; break;
      }
      if (this.actionT <= 0) this.action = 'none';
    }
    this.armL.rotation.set(aL, 0, armLz); this.armR.rotation.set(aR, 0, armRz);
    this.foreL.rotation.x = fL; this.foreR.rotation.x = fR;
    this.head.rotation.x = headX;
    // brillo del escáner
    const glow = this.action === 'scan' ? 4 : 0.4;
    this.scannerLight.intensity += (glow - this.scannerLight.intensity) * 0.2;
  }

  /** Modelo para menús/cinemáticas (copia ligera sin controlador). */
  get object() { return this.root; }
}
