/** Camera System — tercera persona orbital con colisión, suavizado y modos cinemáticos. */
import * as THREE from 'three';
import type { CollisionWorld } from '../world/Collision';

export class CameraRig {
  yaw = Math.PI; pitch = 0.32; dist = 6.5;
  private target = new THREE.Vector3();
  private cur = new THREE.Vector3();
  private curDist = 6.5;
  mode: 'follow' | 'cinematic' | 'free' = 'follow';
  shake = 0;

  constructor(public camera: THREE.PerspectiveCamera) {}

  look(dx: number, dy: number, wheel: number) {
    this.yaw -= dx * 0.0032;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0026, -0.25, 1.25);
    this.dist = THREE.MathUtils.clamp(this.dist + wheel * 0.6, 2.8, 12);
  }

  snapBehind(facing: number) { this.yaw = facing + Math.PI; }

  update(dt: number, playerPos: THREE.Vector3, playerY: number, world: CollisionWorld, crouch: boolean) {
    if (this.mode !== 'follow') return;
    this.target.set(playerPos.x, playerY + (crouch ? 1.15 : 1.55), playerPos.z);
    if (this.cur.lengthSq() === 0) this.cur.copy(this.target);
    this.cur.lerp(this.target, 1 - Math.exp(-14 * dt));
    const dirX = Math.sin(this.yaw) * Math.cos(this.pitch), dirZ = Math.cos(this.yaw) * Math.cos(this.pitch), dirY = Math.sin(this.pitch);
    let d = this.dist;
    const ex = this.cur.x + dirX * d, ez = this.cur.z + dirZ * d, ey = this.cur.y + dirY * d;
    const frac = world.segmentClearFraction(this.cur.x, this.cur.z, ex, ez, Math.min(this.cur.y, ey));
    if (frac < 1) d = Math.max(1.2, d * frac - 0.35);
    this.curDist += (d - this.curDist) * (d < this.curDist ? 0.5 : 1 - Math.exp(-4 * dt));
    const cd = this.curDist;
    this.camera.position.set(this.cur.x + dirX * cd, Math.max(0.4, this.cur.y + dirY * cd), this.cur.z + dirZ * cd);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.3;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.3;
    }
    this.camera.lookAt(this.cur);
  }

  /** Direcciones adelante/derecha relativas a la cámara en el plano XZ. */
  basis() {
    const f = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
    const r = new THREE.Vector2(-f.y, f.x);
    return { f, r };
  }
}
