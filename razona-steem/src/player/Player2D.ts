/**
 * Player Controller + protagonista caricatura (estilo chibi) con animaciones procedurales:
 * caminar, correr, saltar, esquivar, agacharse, examinar, escanear, usar terminales, recoger, hablar.
 */
import type { CollisionWorld } from '../world/Collision';
import type { Appearance } from '../systems/GameState';
import { C, ink, lw, shadow } from '../render/Toon';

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
  dodge: number; action: Action | string; actionT: number; t: number; scale?: number; grounded?: boolean; student?: boolean;
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * k)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) * k)), b = Math.max(0, Math.min(255, (n & 255) * k));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

/** Personaje con proporciones juveniles (no chibi), sombreado lateral y animación procedural. */
export function drawCharacter(ctx: CanvasRenderingContext2D, x: number, z: number, o: CharOpts) {
  const s = o.scale ?? 1;
  const skin = SKIN_TONES[o.ap.skin % SKIN_TONES.length], hair = HAIR_COLORS[o.ap.hairColor % HAIR_COLORS.length];
  const jacket = o.student ? ['#4c5a7a', '#6b4f7a', '#2f6d6a', '#7a5a3a', '#5a6a3a', '#3a3f55'][o.ap.jacket % 6] : JACKETS[o.ap.jacket % JACKETS.length];
  const accent = ACCENTS[o.ap.accent % ACCENTS.length];
  const grounded = o.grounded !== false;
  const moving = o.speed > 0.3 && grounded;
  const run = o.speed > 4.6;
  const amp = Math.min(1, o.speed / 3.8) * (run ? 1.15 : 0.8);
  const sw = moving ? Math.sin(o.phase) * amp : 0;
  const bob = moving ? Math.abs(Math.cos(o.phase)) * 0.07 * amp : 0;
  const breathe = moving ? 0 : Math.sin(o.t * 2.2) * 0.018;
  shadow(ctx, x, z, 0.42 * s * (1 - Math.min(0.4, o.y * 0.15)), 0.17 * s, 0.28);
  ctx.save();
  ctx.translate(x, z - o.y * 0.62 * s - bob * s);
  ctx.scale(s, s);
  const side = o.dir === 'left' || o.dir === 'right';
  const flip = o.dir === 'left' ? -1 : 1;
  if (o.dodge > 0) { ctx.translate(0, -1.1); ctx.rotate(o.dodge * Math.PI * 2 * flip); ctx.translate(0, 1.1); }
  if (side && run) { ctx.translate(0, 0); ctx.transform(1, 0, 0.12 * flip, 1, 0, 0); } // inclinación al correr
  ctx.scale(flip, o.crouch ? 0.8 : 1);
  const k = (a: string) => (o.action === a ? Math.min(1, Math.min(o.actionT, 0.9 - o.actionT + 0.3) * 4) : 0);
  const scanK = k('scan'), pickK = k('pickup'), termK = k('terminal'), exK = k('examine'), talkK = k('talk');
  const dark = shade(jacket.startsWith('#') ? jacket : '#445566', 0.72);
  const pants = '#2e3346', pantsDark = '#232738';

  // —— piernas ——
  const leg = (lx: number, swing: number, back: boolean) => {
    const lift = Math.max(0, swing) * 0.16, ox = side ? swing * 0.32 : 0, len = 0.82 - lift - pickK * 0.25;
    ctx.beginPath(); ctx.roundRect(lx - 0.1 + ox, -0.9 + pickK * 0.25, 0.2, len, 0.07); ink(ctx, back ? pantsDark : pants, undefined, 1.6);
    ctx.beginPath(); ctx.roundRect(lx - 0.13 + ox + (side ? 0.04 : 0), -0.13 - lift, side ? 0.32 : 0.26, 0.15, [0.04, 0.08, 0.06, 0.06]); ink(ctx, back ? '#cfd3dc' : '#eef1f6', undefined, 1.6);
    if (!o.student) { ctx.fillStyle = accent; ctx.fillRect(lx - 0.12 + ox + (side ? 0.04 : 0), -0.02 - lift, side ? 0.3 : 0.24, 0.03); }
  };
  if (!grounded) { leg(-0.12, 0.7, true); leg(0.12, -0.1, false); }
  else if (side) { leg(0, -sw, true); leg(0, sw, false); }
  else { leg(-0.12, sw, false); leg(0.12, -sw, false); }

  // —— brazos ——
  const arm = (ax: number, rot: number, back: boolean, scanner: boolean) => {
    ctx.save(); ctx.translate(ax, -1.78 + breathe); ctx.rotate(rot);
    ctx.beginPath(); ctx.roundRect(-0.08, 0, 0.16, 0.48, 0.07); ink(ctx, back ? dark : jacket, undefined, 1.6);
    ctx.beginPath(); ctx.roundRect(-0.07, 0.42, 0.14, 0.32, 0.06); ink(ctx, back ? dark : jacket, undefined, 1.6);
    ctx.beginPath(); ctx.arc(0, 0.8, 0.075, 0, Math.PI * 2); ink(ctx, skin, undefined, 1.4);
    if (scanner && !o.student) {
      ctx.beginPath(); ctx.roundRect(-0.1, 0.6, 0.2, 0.1, 0.03); ink(ctx, '#20242f', undefined, 1.2);
      ctx.fillStyle = accent; ctx.globalAlpha = 0.6 + Math.sin(o.t * 4) * 0.3; ctx.fillRect(-0.08, 0.625, 0.16, 0.04); ctx.globalAlpha = 1;
      if (scanK > 0) { ctx.strokeStyle = accent; lw(ctx, 2.5); ctx.globalAlpha = scanK; for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.arc(0, 0.65, 0.2 + ((o.t * 1.5 + r * 0.5) % 1) * 0.8, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };
  const aSw = sw * 0.75;
  if (side) arm(-0.02, -aSw * 0.9 - termK * 1.1, true, false);
  // —— mochila ——
  if (o.dir === 'up' || side) {
    const bx = side ? -0.42 : -0.3, bw = side ? 0.22 : 0.6;
    ctx.beginPath(); ctx.roundRect(bx, -1.8 + breathe, bw, 0.68, 0.1); ink(ctx, o.student ? '#5a4a3a' : '#2b3040', undefined, 1.6);
    if (!o.student && o.dir === 'up') { ctx.fillStyle = accent; ctx.fillRect(-0.18, -1.55, 0.36, 0.035); }
  }
  // —— torso (chaqueta con sombreado) ——
  const g = ctx.createLinearGradient(-0.32, 0, 0.32, 0); g.addColorStop(0, jacket); g.addColorStop(1, dark);
  ctx.beginPath(); ctx.moveTo(-0.3, -1.88 + breathe); ctx.lineTo(0.3, -1.88 + breathe); ctx.quadraticCurveTo(0.35, -1.3, 0.3, -0.86); ctx.lineTo(-0.3, -0.86); ctx.quadraticCurveTo(-0.35, -1.3, -0.3, -1.88 + breathe); ctx.closePath();
  ink(ctx, side ? jacket : g, undefined, 1.6);
  if (o.dir === 'down') {
    ctx.strokeStyle = o.student ? 'rgba(255,255,255,0.35)' : accent; lw(ctx, 1.8); ctx.beginPath(); ctx.moveTo(0, -1.82); ctx.lineTo(0, -0.9); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(-0.12, -1.88); ctx.lineTo(0, -1.72); ctx.lineTo(0.12, -1.88); ctx.closePath(); ctx.fill(); // cuello de camiseta
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-0.3, -0.98, 0.6, 0.1); // cinturón/sombra
  if (!side) {
    const lRot = (o.dir === 'up' ? aSw : -aSw) * 0.6 + 0.08 - scanK * 1.9 - termK * 0.9 - talkK * 0.4;
    const rRot = (o.dir === 'up' ? -aSw : aSw) * 0.6 - 0.08 + pickK * 0.4 + termK * 0.9 + exK * 0.6;
    arm(-0.36, lRot, false, o.dir === 'down'); arm(0.36, rRot, false, o.dir === 'up');
  } else arm(0.02, aSw * 0.9 - scanK * 1.8 - termK * 1.2 - pickK * 0.7 - exK * 0.5, false, true);

  // —— cabeza ——
  const look = moving ? 0 : Math.sin(o.t * 0.5) * 0.04;
  ctx.save(); ctx.translate((side ? 0.05 : 0) + look, -2.22 + breathe + pickK * 0.2 + exK * 0.06); if (exK) ctx.rotate(0.12 * exK);
  ctx.beginPath(); ctx.roundRect(-0.07, 0.22, 0.14, 0.16, 0.04); ink(ctx, shade(skin, 0.85), undefined, 1.3); // cuello
  ctx.beginPath(); ctx.ellipse(0, 0, 0.32, 0.36, 0, 0, Math.PI * 2); ink(ctx, skin, undefined, 1.6);
  ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.beginPath(); ctx.ellipse(0.12, 0.05, 0.2, 0.3, 0, 0, Math.PI * 2); ctx.fill();
  if (o.dir !== 'up') {
    const blink = (Math.sin(o.t * 1.9 + x) > 0.985) ? 0.15 : 1;
    const eye = (ex: number) => { ctx.fillStyle = '#1d1a26'; ctx.beginPath(); ctx.ellipse(ex, 0.02, 0.04, 0.055 * blink, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(ex + 0.012, 0.0, 0.012, 0, Math.PI * 2); ctx.fill(); };
    if (side) eye(0.19); else { eye(-0.11); eye(0.11); }
    ctx.strokeStyle = shade(hair, 0.9); lw(ctx, 1.4); ctx.beginPath(); if (side) { ctx.moveTo(0.12, -0.07); ctx.lineTo(0.24, -0.08); } else { ctx.moveTo(-0.16, -0.07); ctx.lineTo(-0.06, -0.08); ctx.moveTo(0.06, -0.08); ctx.lineTo(0.16, -0.07); } ctx.stroke();
    ctx.strokeStyle = '#7a3f35'; lw(ctx, 1.3); ctx.beginPath();
    if (talkK > 0 && Math.sin(o.t * 18) > 0) ctx.ellipse(side ? 0.2 : 0, 0.17, 0.04, 0.03, 0, 0, Math.PI * 2);
    else { ctx.moveTo(side ? 0.14 : -0.05, 0.16); ctx.quadraticCurveTo(side ? 0.2 : 0, 0.19, side ? 0.26 : 0.05, 0.16); }
    ctx.stroke();
  }
  // peinados
  ctx.fillStyle = hair; ctx.strokeStyle = '#1d1a26'; lw(ctx, 1.6);
  const style = o.ap.hair % HAIR_STYLES;
  ctx.beginPath();
  if (o.dir === 'up') { ctx.ellipse(0, -0.02, 0.33, 0.36, 0, 0, Math.PI * 2); }
  else if (style === 0) { ctx.moveTo(-0.33, 0.02); ctx.quadraticCurveTo(-0.38, -0.42, 0, -0.42); ctx.quadraticCurveTo(0.38, -0.42, 0.34, 0.0); ctx.quadraticCurveTo(0.18, -0.2, -0.05, -0.16); ctx.quadraticCurveTo(-0.2, -0.12, -0.33, 0.02); }
  else if (style === 1) { ctx.moveTo(-0.34, 0.12); ctx.quadraticCurveTo(-0.4, -0.44, 0, -0.42); ctx.quadraticCurveTo(0.4, -0.44, 0.34, 0.12); ctx.quadraticCurveTo(0.24, -0.16, 0, -0.18); ctx.quadraticCurveTo(-0.24, -0.16, -0.34, 0.12); }
  else if (style === 2) { for (let i = 0; i < 9; i++) { const a = Math.PI * 1.02 + (i / 8) * Math.PI * 0.96; const cx = Math.cos(a) * 0.3, cz = Math.sin(a) * 0.32 - 0.05; ctx.moveTo(cx + 0.11, cz); ctx.arc(cx, cz, 0.11, 0, Math.PI * 2); } }
  else { ctx.moveTo(-0.31, -0.08); ctx.quadraticCurveTo(-0.3, -0.38, 0, -0.38); ctx.quadraticCurveTo(0.3, -0.38, 0.31, -0.08); ctx.quadraticCurveTo(0, -0.22, -0.31, -0.08); }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-0.1, -0.3, 0.12, 0.04, -0.3, 0, Math.PI * 2); ctx.fill();
  if (style === 1) { ctx.beginPath(); ctx.ellipse(side ? -0.36 : 0, side ? 0.05 : (o.dir === 'up' ? 0.25 : -0.4), 0.09, 0.17, side ? 0.5 : 0, 0, Math.PI * 2); ink(ctx, hair, undefined, 1.6); }
  const acc = o.ap.accessory % ACCESSORIES;
  if (acc === 1 && o.dir !== 'up') { ctx.fillStyle = accent; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.roundRect(side ? 0.06 : -0.24, -0.04, side ? 0.26 : 0.48, 0.1, 0.05); ctx.fill(); ctx.globalAlpha = 1; }
  if (acc === 2) { ctx.strokeStyle = '#2b3040'; lw(ctx, 2.6); ctx.beginPath(); ctx.arc(0, -0.02, 0.35, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.beginPath(); if (!side) { ctx.roundRect(-0.4, -0.06, 0.1, 0.18, 0.04); ctx.roundRect(0.3, -0.06, 0.1, 0.18, 0.04); } else ctx.roundRect(-0.06, -0.06, 0.12, 0.18, 0.04); ink(ctx, o.student ? '#e0e0e0' : accent, undefined, 1.2); }
  ctx.restore();
  ctx.restore();
}

export { C };
