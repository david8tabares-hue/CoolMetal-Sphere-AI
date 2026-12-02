/**
 * Player Controller + protagonista caricatura (estilo chibi) con animaciones procedurales:
 * caminar, correr, saltar, esquivar, agacharse, examinar, escanear, usar terminales, recoger, hablar.
 */
import type { CollisionWorld } from '../world/Collision';
import type { Appearance } from '../systems/GameState';
import { C, INK, ink, lw, shadow } from '../render/Toon';

export const SKIN_TONES = ['#ffe0c7', '#f2c29b', '#d39a6a', '#a8693f', '#6e4126'];
export const HAIR_COLORS = ['#2b1d16', '#6b3b1f', '#b0743a', '#f0c75e', '#3554b5', '#c2447a'];
export const JACKETS = ['#2c3f7a', '#3a3f4f', '#f4f6ff', '#6b46c1', '#1f8a7a', '#d9533b'];
export const ACCENTS = ['#00E5FF', '#3478FF', '#F2A33A', '#9B6BFF', '#5cff9b'];
export const HAIR_STYLES = 4;
export const ACCESSORIES = 3;

type Action = 'none' | 'scan' | 'examine' | 'terminal' | 'pickup' | 'talk';
type V2 = { x: number; z: number };

export class Player2D {
  pos: V2 = { x: 0, z: 0 };
  vel: V2 = { x: 0, z: 0 };
  facing = 0; // rad: 0 = sur (hacia la cámara)
  y = 0; vy = 0; grounded = true;
  crouching = false;
  dodgeT = 0; private dodgeDir: V2 = { x: 0, z: 0 };
  action: Action = 'none'; actionT = 0;
  phase = 0; speed = 0; radius = 0.4;
  lastSafe: V2 = { x: 0, z: 0 };
  private stuckTime = 0;
  private lastStepSign = 0;
  target: V2 | null = null; // clic/toque para moverse
  onFootstep: ((run: boolean) => void) | null = null;
  onRecover: (() => void) | null = null;
  ap: Appearance;

  constructor(appearance: Appearance) { this.ap = { ...appearance }; }
  applyAppearance(a: Appearance) { this.ap = { ...a }; }

  setPosition(x: number, z: number, rot = this.facing) {
    this.pos = { x, z }; this.y = 0; this.vy = 0; this.facing = rot; this.lastSafe = { x, z }; this.vel = { x: 0, z: 0 }; this.target = null;
  }
  play(a: Action, dur = 0.9) { this.action = a; this.actionT = dur; }

  update(dt: number, move: V2, wantRun: boolean, wantJump: boolean, crouchHeld: boolean, crouchTap: boolean, world: CollisionWorld, frozen: boolean) {
    // movimiento por clic/toque: si no hay entrada de teclado, caminar hacia el objetivo
    let mv = { ...move };
    if (this.target && !frozen) {
      if (Math.hypot(move.x, move.z) > 0.1) this.target = null;
      else {
        const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.35) this.target = null; else mv = { x: dx / d, z: dz / d };
      }
    }
    const mag = frozen ? 0 : Math.min(1, Math.hypot(mv.x, mv.z));
    if (!frozen && crouchTap && wantRun && mag > 0.3 && this.grounded && this.dodgeT <= 0) {
      this.dodgeT = 0.42; const l = Math.hypot(mv.x, mv.z); this.dodgeDir = { x: mv.x / l, z: mv.z / l };
    }
    this.crouching = !frozen && crouchHeld && this.dodgeT <= 0 && this.grounded && !wantRun;
    const maxSpeed = this.crouching ? 1.8 : wantRun ? 7.2 : 3.8;
    const tx = mag > 0 ? mv.x * maxSpeed : 0, tz = mag > 0 ? mv.z * maxSpeed : 0;
    const acc = this.grounded ? 14 : 4;
    this.vel.x += (tx - this.vel.x) * Math.min(1, acc * dt);
    this.vel.z += (tz - this.vel.z) * Math.min(1, acc * dt);
    if (this.dodgeT > 0) { this.dodgeT -= dt; this.vel.x = this.dodgeDir.x * 11; this.vel.z = this.dodgeDir.z * 11; }
    if (!frozen && wantJump && this.grounded && !this.crouching) { this.vy = 5.2; this.grounded = false; }
    this.vy -= 15 * dt; this.y += this.vy * dt;
    if (this.y <= 0) { if (!this.grounded && this.vy < -3) this.onFootstep?.(false); this.y = 0; this.vy = 0; this.grounded = true; }

    const res = world.resolve(this.pos.x + this.vel.x * dt, this.pos.z + this.vel.z * dt, this.radius, this.y);
    if (dt > 0) { this.vel.x = (res.x - this.pos.x) / dt; this.vel.z = (res.z - this.pos.z) / dt; }
    if (this.target && Math.hypot(this.vel.x, this.vel.z) < 0.3 && mag > 0) this.target = null; // bloqueado
    this.pos.x = res.x; this.pos.z = res.z;

    if (!world.isFree(this.pos.x, this.pos.z, this.radius * 0.8)) { this.stuckTime += dt; if (this.stuckTime > 0.8) this.recover(world); }
    else { this.stuckTime = 0; if (this.grounded) this.lastSafe = { ...this.pos }; }
    if (!Number.isFinite(this.pos.x) || !Number.isFinite(this.pos.z)) this.recover(world);

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (this.speed > 0.2 && this.dodgeT <= 0) {
      const tr = Math.atan2(this.vel.x, this.vel.z);
      let d = tr - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, 14 * dt);
    }
    const running = this.speed > 4.6;
    this.phase += dt * (running ? 12 : 8.5) * Math.min(1, this.speed / 2 + 0.05);
    const sign = Math.sign(Math.sin(this.phase));
    if (this.speed > 0.6 && this.grounded && sign !== this.lastStepSign) this.onFootstep?.(running);
    this.lastStepSign = sign;
    if (this.action !== 'none') { this.actionT -= dt; if (this.actionT <= 0) this.action = 'none'; }
  }

  recover(world: CollisionWorld) {
    const p = world.nearestFree(this.lastSafe.x, this.lastSafe.z, this.radius) ?? world.nearestFree(this.pos.x, this.pos.z, this.radius, 80);
    if (p) { this.pos = { ...p }; this.vel = { x: 0, z: 0 }; this.y = 0; this.vy = 0; }
    this.stuckTime = 0; this.target = null;
    this.onRecover?.();
  }

  /** Dirección del sprite según el ángulo de orientación. */
  get dir(): 'down' | 'up' | 'left' | 'right' {
    const a = Math.atan2(Math.sin(this.facing), Math.cos(this.facing));
    if (Math.abs(a) < Math.PI / 4) return 'down';
    if (Math.abs(a) > (3 * Math.PI) / 4) return 'up';
    return a > 0 ? 'right' : 'left';
  }

  draw(ctx: CanvasRenderingContext2D, t: number, scale = 1) {
    drawCharacter(ctx, this.pos.x, this.pos.z, {
      ap: this.ap, dir: this.dir, phase: this.phase, speed: this.speed, y: this.y, crouch: this.crouching,
      dodge: this.dodgeT > 0 ? 1 - this.dodgeT / 0.42 : 0, action: this.action, actionT: this.actionT, t, scale, grounded: this.grounded,
    });
  }
}

export interface CharOpts {
  ap: Appearance; dir: 'down' | 'up' | 'left' | 'right'; phase: number; speed: number; y: number; crouch: boolean;
  dodge: number; action: Action | string; actionT: number; t: number; scale?: number; grounded?: boolean;
}

/** Dibuja al protagonista caricatura en (x, z) — también se usa en la personalización y la intro. */
export function drawCharacter(ctx: CanvasRenderingContext2D, x: number, z: number, o: CharOpts) {
  const s = (o.scale ?? 1) * 1.0;
  const skin = SKIN_TONES[o.ap.skin % SKIN_TONES.length], hair = HAIR_COLORS[o.ap.hairColor % HAIR_COLORS.length];
  const jacket = JACKETS[o.ap.jacket % JACKETS.length], accent = ACCENTS[o.ap.accent % ACCENTS.length];
  const moving = o.speed > 0.3 && o.grounded !== false;
  const run = o.speed > 4.6;
  const amp = Math.min(1, o.speed / 3.8) * (run ? 1.2 : 0.85);
  const sw = Math.sin(o.phase) * amp;
  const bob = moving ? Math.abs(Math.cos(o.phase)) * 0.08 * amp : Math.sin(o.t * 2) * 0.02;
  shadow(ctx, x, z, 0.55 * s * (1 - Math.min(0.4, o.y * 0.15)), 0.28 * s);
  ctx.save();
  ctx.translate(x, z - o.y * 0.62 - bob);
  ctx.scale(s, s);
  if (o.dodge > 0) { ctx.translate(0, -0.6); ctx.rotate(o.dodge * Math.PI * 2 * (o.dir === 'left' ? -1 : 1)); ctx.translate(0, 0.6); }
  const squash = o.crouch ? 0.78 : 1;
  ctx.scale(1, squash);
  const k = (a: string) => o.action === a ? Math.min(1, Math.min(o.actionT, 0.9 - o.actionT + 0.3) * 4) : 0;
  const scanK = k('scan'), pickK = k('pickup'), termK = k('terminal'), exK = k('examine'), talkK = k('talk');
  const side = o.dir === 'left' || o.dir === 'right';
  const flip = o.dir === 'left' ? -1 : 1;
  ctx.scale(flip, 1);
  const crouchLift = pickK * 0.25;

  // —— piernas ——
  const leg = (lx: number, swing: number) => {
    const lift = Math.max(0, swing) * 0.18;
    const ox = side ? swing * 0.28 : 0;
    ctx.beginPath(); ctx.roundRect(lx - 0.11 + ox, -0.62 + crouchLift, 0.22, 0.5 - lift - crouchLift, 0.08); ink(ctx, '#2b2a44', undefined, 2.5);
    ctx.beginPath(); ctx.roundRect(lx - 0.15 + ox + (side ? 0.05 : 0), -0.16 - lift, side ? 0.34 : 0.3, 0.18, 0.08); ink(ctx, '#ffffff', undefined, 2.5);
    ctx.fillStyle = accent; ctx.fillRect(lx - 0.13 + ox + (side ? 0.05 : 0), -0.02 - lift, side ? 0.3 : 0.26, 0.04);
  };
  if (!o.grounded && o.grounded !== undefined) { leg(-0.13, 0.6); leg(0.13, -0.2); }
  else { leg(side ? 0.0 : -0.13, sw); leg(side ? 0.0 : 0.13, -sw); }

  // —— mochila (detrás / lateral) ——
  const pack = () => { ctx.beginPath(); ctx.roundRect(-0.3, -1.38, 0.6, 0.62, 0.14); ink(ctx, '#4b4570'); ctx.fillStyle = accent; ctx.fillRect(-0.18, -1.2, 0.36, 0.05); };
  if (o.dir === 'up') { /* se dibuja después del cuerpo */ } else if (side) { ctx.beginPath(); ctx.roundRect(-0.52, -1.36, 0.26, 0.58, 0.1); ink(ctx, '#4b4570'); }

  // —— brazo trasero ——
  const arm = (ax: number, rot: number, front: boolean, scanner: boolean) => {
    ctx.save(); ctx.translate(ax, -1.38); ctx.rotate(rot);
    ctx.beginPath(); ctx.roundRect(-0.09, 0, 0.18, 0.55, 0.09); ink(ctx, jacket, undefined, 2.5);
    ctx.beginPath(); ctx.arc(0, 0.6, 0.1, 0, Math.PI * 2); ink(ctx, skin, undefined, 2);
    if (scanner) {
      ctx.beginPath(); ctx.roundRect(-0.12, 0.38, 0.24, 0.12, 0.04); ink(ctx, '#2b2a44', undefined, 2);
      ctx.fillStyle = accent; ctx.fillRect(-0.09, 0.41, 0.18, 0.05);
      if (scanK > 0) { ctx.strokeStyle = accent; lw(ctx, 3); ctx.globalAlpha = scanK; ctx.beginPath(); ctx.arc(0, 0.45, 0.25 + (1 - scanK) * 0.6 + Math.sin(o.t * 20) * 0.03, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    ctx.restore();
    void front;
  };
  const armSwing = sw * 0.7;
  const lArm = -armSwing - scanK * 2.2 - termK * 1.2 - talkK * 0.5;
  const rArm = armSwing - pickK * 0.6 - termK * 1.1 - exK * 0.8;
  if (side) arm(-0.05, -armSwing, false, false);

  // —— torso ——
  ctx.beginPath(); ctx.roundRect(-0.33, -1.5, 0.66, 0.92, 0.22); ink(ctx, jacket);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.roundRect(-0.25, -1.44, 0.18, 0.7, 0.08); ctx.fill();
  if (o.dir === 'down') { ctx.strokeStyle = accent; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(0, -1.42); ctx.lineTo(0, -0.66); ctx.stroke(); }
  if (o.dir === 'up') pack();
  // brazos
  if (!side) { arm(-0.4, lArm * (o.dir === 'up' ? -1 : 1) * 0.6 + 0.12, true, o.dir === 'down'); arm(0.4, rArm * 0.6 - 0.12, true, o.dir === 'up'); }
  else arm(0.05, armSwing - scanK * 2.0 - termK * 1.3 - pickK * 0.8, true, true);

  // —— cabeza (grande, estilo chibi) ——
  const hy = -1.95 - (exK + pickK) * -0.12;
  ctx.save(); ctx.translate(side ? 0.04 : 0, hy); if (exK) ctx.rotate(0.15 * exK);
  ctx.beginPath(); ctx.ellipse(0, 0, 0.5, 0.47, 0, 0, Math.PI * 2); ink(ctx, skin);
  if (o.dir !== 'up') {
    // mejillas y ojos
    ctx.fillStyle = 'rgba(255,120,120,0.35)';
    if (!side) { ctx.beginPath(); ctx.ellipse(-0.28, 0.12, 0.09, 0.06, 0, 0, Math.PI * 2); ctx.ellipse(0.28, 0.12, 0.09, 0.06, 0, 0, Math.PI * 2); ctx.fill(); }
    const blink = Math.sin(o.t * 1.7) > 0.985 ? 0.15 : 1;
    const eye = (ex: number) => { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex, 0.0, 0.075, 0.11 * blink, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.025, -0.04, 0.025, 0, Math.PI * 2); ctx.fill(); };
    if (side) eye(0.27); else { eye(-0.17); eye(0.17); }
    // boca
    ctx.strokeStyle = INK; lw(ctx, 2); ctx.beginPath();
    if (talkK > 0 && Math.sin(o.t * 18) > 0) ctx.ellipse(side ? 0.3 : 0, 0.2, 0.06, 0.05, 0, 0, Math.PI * 2);
    else ctx.arc(side ? 0.3 : 0, 0.15, 0.07, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  // peinados
  ctx.fillStyle = hair; ctx.strokeStyle = INK; lw(ctx, 2.5);
  const style = o.ap.hair % HAIR_STYLES;
  ctx.beginPath();
  if (style === 0) { ctx.ellipse(0, -0.18, 0.52, 0.34, 0, Math.PI, 0); ctx.quadraticCurveTo(0.35, -0.1, 0.1, -0.05); ctx.quadraticCurveTo(-0.1, -0.2, -0.52, -0.1); }
  else if (style === 1) { ctx.ellipse(0, -0.16, 0.53, 0.37, 0, Math.PI, 0); ctx.lineTo(0.5, 0); ctx.quadraticCurveTo(0, -0.22, -0.5, 0); }
  else if (style === 2) { for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.moveTo(Math.cos(a) * 0.45 + 0.16, Math.sin(a) * 0.4 - 0.12); ctx.arc(Math.cos(a) * 0.45, Math.sin(a) * 0.4 - 0.12, 0.16, 0, Math.PI * 2); } }
  else { ctx.ellipse(0, -0.24, 0.47, 0.25, 0, Math.PI, 0); }
  if (o.dir === 'up') { ctx.moveTo(0.5, 0); ctx.ellipse(0, 0, 0.5, 0.46, 0, 0, Math.PI * 2); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (style === 1) { ctx.beginPath(); ctx.ellipse(side ? -0.5 : 0, side ? -0.05 : (o.dir === 'up' ? 0.2 : -0.55), 0.14, 0.22, side ? 0.6 : 0, 0, Math.PI * 2); ink(ctx, hair, undefined, 2.5); }
  // accesorios
  const acc = o.ap.accessory % ACCESSORIES;
  if (acc === 1 && o.dir !== 'up') { ctx.beginPath(); ctx.roundRect(side ? 0.05 : -0.36, -0.1, side ? 0.4 : 0.72, 0.17, 0.08); ink(ctx, accent + 'bb', undefined, 2); }
  if (acc === 2) { ctx.strokeStyle = '#4b4570'; lw(ctx, 4); ctx.beginPath(); ctx.arc(0, -0.05, 0.53, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); if (!side) { ctx.beginPath(); ctx.roundRect(-0.62, -0.1, 0.16, 0.26, 0.06); ink(ctx, accent, undefined, 2); ctx.beginPath(); ctx.roundRect(0.46, -0.1, 0.16, 0.26, 0.06); ink(ctx, accent, undefined, 2); } else { ctx.beginPath(); ctx.roundRect(-0.1, -0.1, 0.18, 0.26, 0.06); ink(ctx, accent, undefined, 2); } }
  ctx.restore();
  ctx.restore();
}

export { C };
