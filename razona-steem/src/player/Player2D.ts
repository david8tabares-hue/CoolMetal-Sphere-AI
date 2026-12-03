/**
 * Player Controller + protagonista caricatura (estilo chibi) con animaciones procedurales:
 * caminar, correr, saltar, esquivar, agacharse, examinar, escanear, usar terminales, recoger, hablar.
 */
import type { CollisionWorld } from '../world/Collision';
import type { Appearance } from '../systems/GameState';
import { C, lw, shadow } from '../render/Toon';

export const SKIN_TONES = ['#ffe0c7', '#f2c29b', '#d39a6a', '#a8693f', '#6e4126'];
export const HAIR_COLORS = ['#2b1d16', '#6b3b1f', '#b0743a', '#f0c75e', '#3554b5', '#c2447a'];
export const JACKETS = ['#2c3f7a', '#3a3f4f', '#f4f6ff', '#6b46c1', '#1f8a7a', '#d9533b'];
export const ACCENTS = ['#00E5FF', '#3478FF', '#F2A33A', '#9B6BFF', '#5cff9b'];
export const HAIR_STYLES = 4;
export const ACCESSORIES = 3;

type Action = 'none' | 'scan' | 'examine' | 'terminal' | 'pickup' | 'talk' | 'cast' | 'hurt' | 'cheer' | 'wave' | 'look' | 'stretch' | 'dance' | 'highfive';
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
  actionDur = 0.9;
  play(a: Action, dur = 0.9) { this.action = a; this.actionT = dur; this.actionDur = dur; }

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
      dodge: this.dodgeT > 0 ? 1 - this.dodgeT / 0.42 : 0, action: this.action, actionT: this.actionT, actionDur: this.actionDur, t, scale, grounded: this.grounded,
    });
  }
}

export interface CharOpts {
  ap: Appearance; dir: 'down' | 'up' | 'left' | 'right'; phase: number; speed: number; y: number; crouch: boolean;
  dodge: number; action: Action | string; actionT: number; actionDur?: number; t: number; scale?: number; grounded?: boolean; student?: boolean;
  outfit?: Outfit;
}
/** Vestuario de personajes secundarios. */
export interface Outfit {
  jacket?: string; pants?: string; coat?: string; vest?: string; hat?: string; glasses?: boolean; beard?: string; bun?: boolean;
  prop?: 'tablet' | 'broom' | 'book' | 'scanner' | 'clipboard';
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) * k)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) * k)), b = Math.max(0, Math.min(255, (n & 255) * k));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

/** Personaje ilustrado: extremidades curvas, sombreado de dos tonos y contorno de color. */
export function drawCharacter(ctx: CanvasRenderingContext2D, x: number, z: number, o: CharOpts) {
  const s = o.scale ?? 1;
  const skin = SKIN_TONES[o.ap.skin % SKIN_TONES.length], hair = HAIR_COLORS[o.ap.hairColor % HAIR_COLORS.length];
  const jacket = o.outfit?.jacket ?? (o.student ? ['#5b6fa8', '#8a5aa8', '#2f8d86', '#b0703a', '#6d8a3a', '#4a5070'][o.ap.jacket % 6] : JACKETS[o.ap.jacket % JACKETS.length]);
  const accent = ACCENTS[o.ap.accent % ACCENTS.length];
  const grounded = o.grounded !== false;
  const moving = o.speed > 0.3 && grounded;
  const run = o.speed > 4.6;
  const amp = Math.min(1, o.speed / 3.8) * (run ? 1.15 : 0.85);
  const sw = moving ? Math.sin(o.phase) * amp : 0;
  const bob = moving ? Math.abs(Math.cos(o.phase)) * 0.08 * amp : 0;
  const breathe = moving ? 0 : Math.sin(o.t * 2.2) * 0.02;
  shadow(ctx, x, z, 0.46 * s * (1 - Math.min(0.4, o.y * 0.15)), 0.18 * s, 0.3);
  ctx.save();
  ctx.translate(x, z - o.y * 0.62 * s - bob * s);
  ctx.scale(s, s);
  const side = o.dir === 'left' || o.dir === 'right';
  const flip = o.dir === 'left' ? -1 : 1;
  if (o.dodge > 0) { ctx.translate(0, -1.1); ctx.rotate(o.dodge * Math.PI * 2 * flip); ctx.translate(0, 1.1); }
  if (side && run) ctx.transform(1, 0, 0.12 * flip, 1, 0, 0);
  ctx.scale(flip, o.crouch ? 0.8 : 1);
  const dur = o.actionDur ?? 0.9;
  const ramp = Math.min(0.22, dur * 0.3);
  const k = (a: string) => (o.action === a ? Math.max(0, Math.min(1, (dur - o.actionT) / ramp + 0.5, o.actionT / ramp)) : 0);
  const scanK = k('scan'), pickK = k('pickup'), termK = k('terminal'), exK = k('examine') + k('look'), talkK = k('talk');
  const castK = k('cast'), hurtK = k('hurt'), cheerK = k('cheer'), waveK = k('wave') + k('highfive') * 0.0;
  const stretchK = k('stretch'), danceK = k('dance'), hiK = k('highfive');
  const of = o.outfit;
  const prop = of?.prop;
  const pants = of?.pants ?? (o.student ? '#2f3550' : '#26304a');
  // poses de cuerpo completo
  if (!grounded) { const st = Math.max(-1, Math.min(1, o.y * 0.6)); ctx.scale(1 - 0.05 * st, 1 + 0.07 * st); } // estiramiento en el aire
  if (danceK > 0) { const b = Math.sin(o.t * 8); ctx.translate(b * 0.12 * danceK, -Math.abs(Math.cos(o.t * 8)) * 0.15 * danceK); ctx.rotate(b * 0.08 * danceK); }
  if (stretchK > 0) ctx.scale(1 - 0.03 * stretchK, 1 + 0.05 * stretchK);
  if (hiK > 0) ctx.translate(0, -Math.sin(Math.min(1, hiK) * Math.PI) * 0.12);
  if (hurtK > 0) { ctx.translate(0, -0.05 * hurtK); ctx.rotate(-0.22 * hurtK * (side ? 1 : 0.5)); ctx.scale(1 + 0.06 * hurtK, 1 - 0.08 * hurtK); }
  if (cheerK > 0) ctx.translate(0, -Math.abs(Math.sin(o.t * 9)) * 0.22 * cheerK);
  if (castK > 0) { ctx.rotate(0.12 * castK * (side ? 1 : 0)); ctx.scale(1 - 0.04 * castK, 1 + 0.05 * castK); }
  const shoe = '#f5f7fb';

  /** Rellena un trazado con color base + sombra a la derecha + contorno en tono oscuro del mismo color. */
  const part = (path: Path2D, fill: string, lineW = 1.5, shadeX = 0.02) => {
    ctx.fillStyle = fill; ctx.fill(path);
    // sombreado suave: luz desde la izquierda
    const g = ctx.createLinearGradient(-0.45 + shadeX, 0, 0.45 + shadeX, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.16)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(20,16,40,0)'); g.addColorStop(1, 'rgba(20,16,40,0.26)');
    ctx.fillStyle = g; ctx.fill(path);
    ctx.strokeStyle = shade(fill, 0.45); lw(ctx, lineW); ctx.lineJoin = 'round'; ctx.stroke(path);
  };
  /** Extremidad continua (cadera→rodilla→tobillo u hombro→codo→muñeca): contorno + color + brillo. */
  const limb = (pts: [number, number][], w: number, col: string) => {
    const p = new Path2D(); pts.forEach(([a, b], i) => (i ? p.lineTo(a, b) : p.moveTo(a, b)));
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = shade(col, 0.45); ctx.lineWidth = w * 2 + 0.05; ctx.stroke(p);
    ctx.strokeStyle = col; ctx.lineWidth = w * 2; ctx.stroke(p);
    ctx.save(); ctx.translate(-w * 0.35, 0); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = w * 0.6; ctx.stroke(p); ctx.restore();
  };

  // —— piernas (cadera → rodilla → tobillo) ——
  const leg = (hx: number, swing: number, back: boolean) => {
    const lift = Math.max(0, swing) * 0.18;
    const fx = side ? swing * 0.36 : 0;
    const kneeX = hx + fx * 0.6 + (side ? Math.max(0, swing) * 0.12 : 0), kneeY = -0.52 - lift * 0.5 + pickK * 0.15;
    const ankX = hx + fx, ankY = -0.12 - lift;
    const col = back ? shade(pants, 0.8) : pants;
    limb([[hx, -0.98 + pickK * 0.2], [kneeX, kneeY], [ankX, ankY]], 0.1, col);
    // zapatilla
    const sh = new Path2D(); const sx = ankX - (side ? 0.08 : 0.13), sl = side ? 0.36 : 0.26;
    sh.roundRect(sx, ankY - 0.06, sl, 0.17, [0.08, 0.1, 0.05, 0.05]);
    part(sh, back ? '#d8dce6' : shoe, 1.3);
    if (!o.student) { ctx.fillStyle = accent; ctx.fillRect(sx + 0.02, ankY + 0.065, sl - 0.04, 0.03); }
    ctx.fillStyle = 'rgba(20,16,40,.35)'; ctx.fillRect(sx, ankY + 0.095, sl, 0.02);
  };
  if (!grounded) { leg(-0.1, 0.8, true); leg(0.1, -0.15, false); }
  else if (side) { leg(0, -sw, true); leg(0, sw, false); }
  else { leg(-0.12, sw, false); leg(0.12, -sw, false); }

  // —— brazos ——
  const arm = (ax: number, rot: number, back: boolean, scanner: boolean) => {
    ctx.save(); ctx.translate(ax, -1.78 + breathe); ctx.rotate(rot);
    const col = back ? shade(jacket, 0.78) : jacket;
    limb([[0, 0.02], [0.03, 0.4], [0, 0.72]], 0.085, col);
    const hand = new Path2D(); hand.ellipse(0, 0.82, 0.075, 0.09, 0, 0, Math.PI * 2); part(hand, skin, 1.2);
    if (scanner && (!o.student || prop === 'scanner')) {
      const d = new Path2D(); d.roundRect(-0.095, 0.6, 0.19, 0.1, 0.03); part(d, '#20263a', 1.1);
      ctx.fillStyle = accent; ctx.globalAlpha = 0.65 + Math.sin(o.t * 4) * 0.3; ctx.fillRect(-0.075, 0.625, 0.15, 0.04); ctx.globalAlpha = 1;
      if (castK > 0) {
        const r = 0.18 + castK * 0.32 + Math.sin(o.t * 40) * 0.03;
        const g = ctx.createRadialGradient(0, 0.7, 0, 0, 0.7, r);
        g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, accent); g.addColorStop(1, 'rgba(0,229,255,0)');
        ctx.fillStyle = g; ctx.globalAlpha = castK; ctx.beginPath(); ctx.arc(0, 0.7, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      }
      if (scanK > 0) { ctx.strokeStyle = accent; lw(ctx, 2.5); ctx.globalAlpha = scanK; for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.arc(0, 0.65, 0.2 + ((o.t * 1.5 + r * 0.5) % 1) * 0.8, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
    ctx.restore();
  };
  const aSw = sw * 0.75;
  const holding = prop === 'tablet' || prop === 'book' || prop === 'clipboard';
  if (side) arm(-0.02, -aSw * 0.9 - termK * 1.1 + hurtK * 0.9 - stretchK * 3.0 - danceK * (2 - Math.sin(o.t * 8)) - cheerK * 2.8 - (holding ? 0.9 : 0), true, false);
  // —— mochila ——
  if (o.dir === 'up' || side) {
    const bp = new Path2D(); const bx = side ? -0.46 : -0.31, bw = side ? 0.24 : 0.62;
    bp.roundRect(bx, -1.82 + breathe, bw, 0.72, 0.12);
    part(bp, o.student ? '#7a5a3a' : '#2b3350', 1.4);
    if (!o.student && o.dir === 'up') { ctx.fillStyle = accent; ctx.fillRect(-0.2, -1.5, 0.4, 0.035); }
    if (o.dir === 'up') { const pk = new Path2D(); pk.roundRect(-0.2, -1.4, 0.4, 0.24, 0.06); part(pk, o.student ? '#6a4a2e' : '#232a44', 1.2); }
  }
  // —— torso: sudadera con capucha ——
  const tor = new Path2D();
  tor.moveTo(-0.33, -1.86 + breathe); tor.quadraticCurveTo(0, -1.96 + breathe, 0.33, -1.86 + breathe);
  tor.quadraticCurveTo(0.37, -1.35, 0.3, -0.9); tor.lineTo(-0.3, -0.9); tor.quadraticCurveTo(-0.37, -1.35, -0.33, -1.86 + breathe); tor.closePath();
  part(tor, jacket, 1.6);
  // dobladillo
  const hem = new Path2D(); hem.roundRect(-0.31, -0.99, 0.62, 0.1, 0.04); part(hem, shade(jacket, 0.85), 1.2);
  if (o.dir === 'down') {
    const pocket = new Path2D(); pocket.moveTo(-0.18, -1.2); pocket.lineTo(0.18, -1.2); pocket.lineTo(0.22, -1.02); pocket.lineTo(-0.22, -1.02); pocket.closePath();
    ctx.strokeStyle = shade(jacket, 0.6); lw(ctx, 1.2); ctx.stroke(pocket);
    if (!o.student) { ctx.strokeStyle = accent; lw(ctx, 1.6); ctx.beginPath(); ctx.moveTo(0, -1.84); ctx.lineTo(0, -1.22); ctx.stroke(); }
    ctx.strokeStyle = '#f2f2f2'; lw(ctx, 1.2); ctx.beginPath(); ctx.moveTo(-0.07, -1.82); ctx.lineTo(-0.08, -1.6); ctx.moveTo(0.07, -1.82); ctx.lineTo(0.08, -1.6); ctx.stroke(); // cordones
    // tirantes de la mochila
    ctx.strokeStyle = o.student ? '#6a4a2e' : '#232a44'; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(-0.24, -1.84); ctx.lineTo(-0.2, -1.3); ctx.moveTo(0.24, -1.84); ctx.lineTo(0.2, -1.3); ctx.stroke();
  }
  if (of?.coat) {
    const ct = new Path2D(); ct.moveTo(-0.36, -1.85 + breathe); ct.quadraticCurveTo(0, -1.95 + breathe, 0.36, -1.85 + breathe); ct.quadraticCurveTo(0.42, -1.2, 0.42, -0.6); ct.lineTo(-0.42, -0.6); ct.quadraticCurveTo(-0.42, -1.2, -0.36, -1.85 + breathe); ct.closePath();
    part(ct, of.coat, 1.5);
    if (o.dir === 'down') {
      const sh = new Path2D(); sh.moveTo(-0.14, -1.88 + breathe); sh.lineTo(0.14, -1.88 + breathe); sh.lineTo(0.06, -1.25); sh.lineTo(0, -0.62); sh.lineTo(-0.06, -1.25); sh.closePath(); part(sh, jacket, 1.1);
      ctx.strokeStyle = shade(of.coat, 0.6); lw(ctx, 1.1); ctx.beginPath(); ctx.moveTo(-0.3, -1.0); ctx.lineTo(-0.12, -1.0); ctx.moveTo(0.12, -1.0); ctx.lineTo(0.3, -1.0); ctx.stroke();
      ctx.fillStyle = '#3478FF'; ctx.fillRect(0.16, -1.62, 0.1, 0.12); // credencial
    }
  }
  if (of?.vest && o.dir !== 'up') {
    const vs = new Path2D(); vs.moveTo(-0.3, -1.82 + breathe); vs.lineTo(-0.1, -1.82 + breathe); vs.lineTo(0, -1.5); vs.lineTo(0.1, -1.82 + breathe); vs.lineTo(0.3, -1.82 + breathe); vs.quadraticCurveTo(0.34, -1.3, 0.29, -0.95); vs.lineTo(-0.29, -0.95); vs.quadraticCurveTo(-0.34, -1.3, -0.3, -1.82 + breathe); vs.closePath();
    part(vs, of.vest, 1.3);
    ctx.fillStyle = '#7a2b2b'; ctx.beginPath(); ctx.moveTo(-0.03, -1.8); ctx.lineTo(0.03, -1.8); ctx.lineTo(0.04, -1.55); ctx.lineTo(0, -1.5); ctx.lineTo(-0.04, -1.55); ctx.closePath(); ctx.fill();
  }
  const wav = waveK * (2.3 + Math.sin(o.t * 12) * 0.35);
  const hold = holding && !moving ? 1 : holding ? 0.6 : 0;
  if (!side) {
    const lRot = (o.dir === 'up' ? aSw : -aSw) * 0.6 * (1 - hold) + 0.1 - scanK * 1.9 - termK * 0.9 - talkK * 0.4 + castK * 1.45 + hurtK * 1.1 + cheerK * 2.7 - hold * 0.85 + stretchK * 2.9 + danceK * (1.6 + Math.sin(o.t * 8) * 1.2);
    const rRot = (o.dir === 'up' ? -aSw : aSw) * 0.6 * (1 - hold) - 0.1 + pickK * 0.4 + termK * 0.9 + exK * 0.6 - hurtK * 1.1 - cheerK * 2.7 - wav + hold * 0.85 - stretchK * 2.9 - danceK * (1.6 - Math.sin(o.t * 8) * 1.2) - hiK * 2.9 + talkK * Math.sin(o.t * 5) * 0.25;
    arm(-0.37, lRot, false, o.dir === 'down'); arm(0.37, rRot, false, o.dir === 'up');
  } else arm(0.02, aSw * 0.9 * (1 - hold) - scanK * 1.8 - termK * 1.2 - pickK * 0.7 - exK * 0.5 - castK * 1.65 + hurtK * 0.9 - cheerK * 2.8 - waveK * (3.0 + Math.sin(o.t * 12) * 0.25) - hold * 1.0 - stretchK * 3.0 - hiK * 2.6 - danceK * (2 + Math.sin(o.t * 8)), false, true);
  // —— objetos en las manos ——
  if (holding && o.dir !== 'up') {
    ctx.save(); ctx.translate(side ? 0.42 : 0, -1.2 + breathe + (moving ? Math.sin(o.phase) * 0.02 : 0));
    if (prop === 'tablet') {
      const tb = new Path2D(); tb.roundRect(-0.24, -0.16, 0.48, 0.32, 0.05); part(tb, '#20263a', 1.2);
      ctx.fillStyle = '#7ff3ff'; ctx.globalAlpha = 0.75 + Math.sin(o.t * 3) * 0.2; ctx.fillRect(-0.2, -0.12, 0.4, 0.24); ctx.globalAlpha = 1;
      ctx.fillStyle = '#0b5a7a'; for (let i = 0; i < 3; i++) ctx.fillRect(-0.17, -0.09 + i * 0.07, 0.12 + ((i * 37 + Math.floor(o.t * 2)) % 5) * 0.05, 0.03);
    } else if (prop === 'book') {
      const fl = Math.sin(o.t * 0.8) > 0.92 ? 0.08 : 0;
      const bk = new Path2D(); bk.moveTo(-0.28, -0.12); bk.quadraticCurveTo(-0.14, -0.18, 0, -0.12); bk.quadraticCurveTo(0.14, -0.18, 0.28, -0.12); bk.lineTo(0.28, 0.14); bk.quadraticCurveTo(0.14, 0.08, 0, 0.14); bk.quadraticCurveTo(-0.14, 0.08, -0.28, 0.14); bk.closePath();
      part(bk, '#fff6e0', 1.2);
      ctx.strokeStyle = '#8a6a3a'; lw(ctx, 1); ctx.beginPath(); ctx.moveTo(0, -0.12); ctx.lineTo(0, 0.14); for (let i = 0; i < 3; i++) { ctx.moveTo(-0.22, -0.06 + i * 0.06); ctx.lineTo(-0.05, -0.06 + i * 0.06); ctx.moveTo(0.05 + fl, -0.06 + i * 0.06); ctx.lineTo(0.22, -0.06 + i * 0.06); } ctx.stroke();
    } else {
      const cb = new Path2D(); cb.roundRect(-0.18, -0.22, 0.36, 0.42, 0.04); part(cb, '#b98a4a', 1.2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-0.14, -0.17, 0.28, 0.33); ctx.fillStyle = '#9aa3b8'; ctx.fillRect(-0.07, -0.25, 0.14, 0.06);
      ctx.fillStyle = '#5a6478'; for (let i = 0; i < 4; i++) ctx.fillRect(-0.11, -0.12 + i * 0.07, 0.2, 0.025);
    }
    ctx.restore();
  }
  if (prop === 'broom') {
    // escoba: barre con un vaivén
    const sweep = Math.sin(o.t * 3.2) * 0.35;
    ctx.save(); ctx.translate(side ? 0.3 : 0.34, -1.05); ctx.rotate(0.35 + sweep);
    ctx.strokeStyle = '#8a5a2b'; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(0, -0.7); ctx.lineTo(0, 0.95); ctx.stroke();
    const br = new Path2D(); br.moveTo(-0.16, 0.9); br.lineTo(0.16, 0.9); br.lineTo(0.24, 1.18); br.lineTo(-0.24, 1.18); br.closePath(); part(br, '#d9b25a', 1.2);
    ctx.restore();
  }

  // —— cabeza ——
  const look = moving ? 0 : Math.sin(o.t * 0.5) * 0.04;
  ctx.save(); ctx.translate((side ? 0.05 : 0) + look, -2.24 + breathe + pickK * 0.2 + exK * 0.06); if (exK) ctx.rotate(0.12 * exK);
  // capucha detrás de la cabeza
  if (!of?.coat && !of?.vest) { const hood = new Path2D(); hood.ellipse(side ? -0.08 : 0, 0.18, 0.34, 0.2, 0, 0, Math.PI * 2); part(hood, shade(jacket, 0.88), 1.3); }
  const neck = new Path2D(); neck.roundRect(-0.075, 0.2, 0.15, 0.16, 0.04); part(neck, shade(skin, 0.88), 1.2);
  const headP = new Path2D(); headP.ellipse(0, 0, 0.31, 0.35, 0, 0, Math.PI * 2);
  if (!side && o.dir !== 'up') { headP.moveTo(-0.29, 0.04); headP.ellipse(-0.31, 0.04, 0.06, 0.09, 0, 0, Math.PI * 2); headP.moveTo(0.37, 0.04); headP.ellipse(0.31, 0.04, 0.06, 0.09, 0, 0, Math.PI * 2); }
  if (side) { headP.moveTo(-0.01, 0.06); headP.ellipse(-0.05, 0.06, 0.04, 0.065, 0, 0, Math.PI * 2); }
  part(headP, skin, 1.5, 0.08);
  if (o.dir !== 'up') {
    const blink = (Math.sin(o.t * 1.9 + x) > 0.985) ? 0.15 : 1;
    const eye = (ex: number) => {
      if (hurtK > 0.35) { ctx.strokeStyle = '#2a1a22'; lw(ctx, 1.6); ctx.lineCap = 'round'; const d = ex < 0 || side ? 1 : -1; ctx.beginPath(); ctx.moveTo(ex - 0.05 * d, -0.01); ctx.lineTo(ex + 0.04 * d, 0.035); ctx.lineTo(ex - 0.05 * d, 0.08); ctx.stroke(); return; }
      if (cheerK > 0.35 || stretchK > 0.5 || danceK > 0.4 || hiK > 0.4) { ctx.strokeStyle = '#2a1a22'; lw(ctx, 1.6); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex, 0.06, 0.045, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); return; }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, 0.03, 0.06, 0.065 * blink, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a2e1f'; ctx.beginPath(); ctx.ellipse(ex + (side ? 0.015 : 0), 0.035, 0.038, 0.048 * blink, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#120c18'; ctx.beginPath(); ctx.arc(ex + (side ? 0.015 : 0), 0.035, 0.018 * blink, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.015, 0.015, 0.011, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = shade(skin, 0.5); lw(ctx, 1); ctx.beginPath(); ctx.ellipse(ex, 0.03, 0.06, 0.065 * blink, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    };
    if (side) eye(0.19); else { eye(-0.12); eye(0.12); }
    ctx.strokeStyle = shade(hair, 0.85); lw(ctx, 1.8); ctx.lineCap = 'round'; ctx.beginPath(); if (side) { ctx.moveTo(0.13, -0.075); ctx.quadraticCurveTo(0.19, -0.1, 0.26, -0.08); } else { ctx.moveTo(-0.19, -0.07); ctx.quadraticCurveTo(-0.12, -0.1, -0.05, -0.08); ctx.moveTo(0.05, -0.08); ctx.quadraticCurveTo(0.12, -0.1, 0.19, -0.07); } ctx.stroke();
    ctx.strokeStyle = shade(skin, 0.7); lw(ctx, 1.1); ctx.beginPath(); if (side) { ctx.moveTo(0.3, 0.05); ctx.lineTo(0.33, 0.1); ctx.lineTo(0.29, 0.11); } else { ctx.moveTo(0, 0.07); ctx.lineTo(0.015, 0.12); } ctx.stroke();
    if (of?.glasses) { ctx.strokeStyle = '#2b2f3a'; lw(ctx, 1.3); ctx.beginPath(); if (side) ctx.arc(0.19, 0.03, 0.085, 0, Math.PI * 2); else { ctx.arc(-0.12, 0.03, 0.085, 0, Math.PI * 2); ctx.moveTo(0.205, 0.03); ctx.arc(0.12, 0.03, 0.085, 0, Math.PI * 2); ctx.moveTo(-0.035, 0.02); ctx.lineTo(0.035, 0.02); } ctx.stroke(); }
    if (of?.beard) { const bd = new Path2D(); if (side) { bd.moveTo(0.02, 0.08); bd.quadraticCurveTo(0.08, 0.4, 0.26, 0.3); bd.quadraticCurveTo(0.33, 0.2, 0.3, 0.13); bd.quadraticCurveTo(0.18, 0.2, 0.02, 0.08); } else { bd.moveTo(-0.29, 0.06); bd.quadraticCurveTo(-0.26, 0.42, 0, 0.42); bd.quadraticCurveTo(0.26, 0.42, 0.29, 0.06); bd.quadraticCurveTo(0.2, 0.22, 0, 0.14); bd.quadraticCurveTo(-0.2, 0.22, -0.29, 0.06); } part(bd, of.beard, 1.2); }
    ctx.strokeStyle = '#8a3b33'; lw(ctx, 1.3); ctx.beginPath();
    if ((cheerK > 0.3 || hurtK > 0.3 || danceK > 0.3 || hiK > 0.3 || stretchK > 0.6)) { ctx.fillStyle = '#6a2a26'; ctx.ellipse(side ? 0.21 : 0, 0.19, cheerK > 0.3 ? 0.07 : 0.04, cheerK > 0.3 ? 0.05 : 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (talkK > 0 && Math.sin(o.t * 18) > 0) { ctx.fillStyle = '#6a2a26'; ctx.ellipse(side ? 0.21 : 0, 0.19, 0.045, 0.035, 0, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.moveTo(side ? 0.15 : -0.06, 0.18); ctx.quadraticCurveTo(side ? 0.21 : 0, 0.22, side ? 0.26 : 0.06, 0.18); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,120,120,.18)'; if (!side) { ctx.beginPath(); ctx.ellipse(-0.19, 0.13, 0.06, 0.035, 0, 0, Math.PI * 2); ctx.ellipse(0.19, 0.13, 0.06, 0.035, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  // —— pelo con mechones ——
  const style = o.ap.hair % HAIR_STYLES;
  const hp = new Path2D();
  if (o.dir === 'up') { hp.ellipse(0, -0.03, 0.33, 0.36, 0, 0, Math.PI * 2); }
  else if (style === 0) { hp.moveTo(-0.33, 0.04); hp.bezierCurveTo(-0.4, -0.38, -0.12, -0.46, 0.02, -0.43); hp.bezierCurveTo(0.3, -0.42, 0.4, -0.2, 0.34, 0.02); hp.quadraticCurveTo(0.28, -0.12, 0.2, -0.13); hp.quadraticCurveTo(0.12, -0.2, 0.02, -0.15); hp.quadraticCurveTo(-0.08, -0.22, -0.16, -0.14); hp.quadraticCurveTo(-0.26, -0.12, -0.33, 0.04); }
  else if (style === 1) { hp.moveTo(-0.35, 0.18); hp.bezierCurveTo(-0.42, -0.42, 0.42, -0.42, 0.35, 0.18); hp.quadraticCurveTo(0.27, -0.12, 0.08, -0.17); hp.quadraticCurveTo(-0.1, -0.12, -0.24, -0.15); hp.quadraticCurveTo(-0.3, 0, -0.35, 0.18); }
  else if (style === 2) { for (let i = 0; i < 10; i++) { const a = Math.PI * 1.0 + (i / 9) * Math.PI; const cx = Math.cos(a) * 0.3, cz = Math.sin(a) * 0.33 - 0.05; hp.moveTo(cx + 0.11, cz); hp.arc(cx, cz, 0.11, 0, Math.PI * 2); } }
  else { hp.moveTo(-0.31, -0.06); hp.quadraticCurveTo(-0.3, -0.39, 0, -0.39); hp.quadraticCurveTo(0.3, -0.39, 0.31, -0.06); hp.quadraticCurveTo(0, -0.22, -0.31, -0.06); }
  part(hp, hair, 1.4, 0.1);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; lw(ctx, 1.4); ctx.beginPath(); ctx.moveTo(-0.16, -0.32); ctx.quadraticCurveTo(-0.05, -0.38, 0.06, -0.34); ctx.stroke();
  if (style === 1) { const pt = new Path2D(); pt.ellipse(side ? -0.36 : 0, side ? 0.05 : (o.dir === 'up' ? 0.26 : -0.42), 0.09, 0.18, side ? 0.5 : 0, 0, Math.PI * 2); part(pt, hair, 1.3); }
  if (of?.bun) { const bn = new Path2D(); bn.arc(o.dir === 'up' ? 0 : (side ? -0.12 : 0), o.dir === 'up' ? -0.1 : -0.4, 0.14, 0, Math.PI * 2); part(bn, hair, 1.3); }
  if (of?.hat) {
    const dm = new Path2D(); dm.moveTo(-0.33, -0.1); dm.bezierCurveTo(-0.33, -0.52, 0.33, -0.52, 0.33, -0.1); dm.closePath(); part(dm, of.hat, 1.4);
    const brim = new Path2D(); if (side) brim.ellipse(0.3, -0.1, 0.2, 0.05, 0, 0, Math.PI * 2); else if (o.dir === 'down') brim.ellipse(0, -0.08, 0.3, 0.08, 0, 0, Math.PI * 2); if (o.dir !== 'up') part(brim, shade(of.hat, 0.8), 1.2);
  }
  const acc = of ? 0 : o.ap.accessory % ACCESSORIES;
  if (acc === 1 && o.dir !== 'up') { ctx.fillStyle = accent; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.roundRect(side ? 0.06 : -0.25, -0.03, side ? 0.27 : 0.5, 0.11, 0.05); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '#20263a'; lw(ctx, 1.2); ctx.stroke(); }
  if (acc === 2) { ctx.strokeStyle = '#2b3040'; lw(ctx, 2.6); ctx.beginPath(); ctx.arc(0, -0.02, 0.36, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); const ph = new Path2D(); if (!side) { ph.roundRect(-0.42, -0.06, 0.11, 0.19, 0.04); ph.roundRect(0.31, -0.06, 0.11, 0.19, 0.04); } else ph.roundRect(-0.07, -0.06, 0.13, 0.19, 0.04); part(ph, o.student ? '#e0e0e0' : accent, 1.2); }
  ctx.restore();
  ctx.restore();
}

export { C };
