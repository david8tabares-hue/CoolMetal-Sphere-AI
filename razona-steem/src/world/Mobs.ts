/**
 * Criaturas NULL ("Distorsiones"): fragmentos de información falsa con forma de criatura.
 *  - Patrullan cerca de la anomalía y por el campus; persiguen al jugador si lo detectan.
 *  - Al tocarlo le restan INTEGRIDAD (no hay "muerte": se reinicia en un punto seguro sin perder progreso).
 *  - Se purifican con la onda del STEEM SCANNER (Q). No es combate con armas: es "limpiar datos falsos".
 *  - Opciones de accesibilidad: normales, pasivas (no atacan) o desactivadas.
 */
import type { CollisionWorld } from './Collision';
import type { Entity } from './Campus2D';
import { HEIGHT_K as K, hash, ink, lw, shadow } from '../render/Toon';

export type MobMode = 'normal' | 'passive' | 'off';
type Kind = 'glitch' | 'brute';
interface Mob {
  id: number; kind: Kind; x: number; z: number; vx: number; vz: number; hp: number; maxHp: number;
  state: 'wander' | 'alert' | 'chase' | 'dying' | 'spawn'; t: number; target: { x: number; z: number }; flash: number; alertT: number; seed: number;
}

const FALSE_CLAIMS = [
  { es: 'Dato falso eliminado', en: 'False data removed' },
  { es: 'Distorsión purificada', en: 'Distortion purified' },
  { es: 'Conclusión sin sustento eliminada', en: 'Unsupported claim removed' },
];

export class Mobs {
  list: Mob[] = [];
  private nextId = 1;
  private spawnT = 0;
  home: { x: number; z: number } | null = null; // centro de la zona activa (anomalía)
  active = false;
  mode: MobMode = 'normal';
  onHit: ((dmg: number, from: { x: number; z: number }) => void) | null = null;
  onKill: ((m: { x: number; z: number; kind: Kind }, msg: { es: string; en: string }) => void) | null = null;
  onNotice: (() => void) | null = null;

  constructor(private world: CollisionWorld) {}

  reset() { this.list = []; }

  /** Mantiene la población: hasta 5 distorsiones y 1 coloso cerca de la anomalía. */
  private spawn(player: { x: number; z: number }) {
    if (!this.home) return;
    const glitches = this.list.filter(m => m.kind === 'glitch' && m.state !== 'dying').length;
    const brutes = this.list.filter(m => m.kind === 'brute' && m.state !== 'dying').length;
    const kind: Kind | null = glitches < 5 ? 'glitch' : brutes < 1 ? 'brute' : null;
    if (!kind) return;
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 18;
      const x = this.home.x + Math.cos(a) * r, z = this.home.z + Math.sin(a) * r;
      if (Math.hypot(x - player.x, z - player.z) < 9) continue;
      if (!this.world.isFree(x, z, 0.6)) continue;
      const hp = kind === 'brute' ? 3 : 1;
      this.list.push({ id: this.nextId++, kind, x, z, vx: 0, vz: 0, hp, maxHp: hp, state: 'spawn', t: 0, target: { x, z }, flash: 0, alertT: 0, seed: Math.random() * 10 });
      return;
    }
  }

  update(dt: number, player: { x: number; z: number; y: number }, playerInvuln: boolean) {
    if (this.mode === 'off' || !this.active) {
      for (const m of this.list) if (m.state !== 'dying') { m.state = 'dying'; m.t = 0; }
    } else {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = 3.5; this.spawn(player); }
    }
    for (const m of this.list) {
      m.t += dt; m.flash = Math.max(0, m.flash - dt);
      if (m.state === 'dying') continue;
      if (m.state === 'spawn') { if (m.t > 0.8) { m.state = 'wander'; m.t = 0; } continue; }
      const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
      const sight = m.kind === 'brute' ? 8 : 10;
      if (m.state === 'wander') {
        if (d < sight && this.mode === 'normal') { m.state = 'alert'; m.alertT = 0.6; this.onNotice?.(); }
        else {
          if (Math.hypot(m.target.x - m.x, m.target.z - m.z) < 0.6 || m.t > 4) {
            m.t = 0; const h = this.home ?? m;
            m.target = { x: h.x + (Math.random() - 0.5) * 36, z: h.z + (Math.random() - 0.5) * 30 };
          }
          this.steer(m, m.target.x - m.x, m.target.z - m.z, m.kind === 'brute' ? 1.0 : 1.4, dt);
        }
      } else if (m.state === 'alert') {
        m.alertT -= dt; m.vx *= 0.8; m.vz *= 0.8; if (m.alertT <= 0) m.state = 'chase';
      } else if (m.state === 'chase') {
        if (d > sight * 1.8 || this.mode !== 'normal') m.state = 'wander';
        // más lentos que el jugador caminando: siempre se puede escapar
        this.steer(m, dx, dz, m.kind === 'brute' ? 2.2 : 3.1, dt);
        if (d < (m.kind === 'brute' ? 1.3 : 0.9) && player.y < 0.6 && !playerInvuln) {
          this.onHit?.(m.kind === 'brute' ? 20 : 12, m);
          m.vx = -dx / d * 4; m.vz = -dz / d * 4; // retroceso de la criatura
        }
      }
      const r = this.world.resolve(m.x + m.vx * dt, m.z + m.vz * dt, m.kind === 'brute' ? 0.8 : 0.5);
      m.x = r.x; m.z = r.z;
    }
    this.list = this.list.filter(m => !(m.state === 'dying' && m.t > 0.7));
  }

  private steer(m: Mob, dx: number, dz: number, speed: number, dt: number) {
    const d = Math.hypot(dx, dz) || 1;
    const k = Math.min(1, 6 * dt);
    m.vx += (dx / d * speed - m.vx) * k; m.vz += (dz / d * speed - m.vz) * k;
  }

  /** Onda del escáner: purifica las criaturas dentro del radio. Devuelve cuántas fueron alcanzadas. */
  pulse(x: number, z: number, radius = 7): number {
    let hits = 0;
    for (const m of this.list) {
      if (m.state === 'dying' || m.state === 'spawn') continue;
      if (Math.hypot(m.x - x, m.z - z) > radius) continue;
      hits++; m.hp--; m.flash = 0.25;
      const dx = m.x - x, dz = m.z - z, d = Math.hypot(dx, dz) || 1; m.vx = dx / d * 7; m.vz = dz / d * 7;
      if (m.hp <= 0) { m.state = 'dying'; m.t = 0; this.onKill?.(m, FALSE_CLAIMS[m.id % FALSE_CLAIMS.length]); }
      else if (m.state === 'wander') m.state = 'chase';
    }
    return hits;
  }

  entities(): Entity[] {
    return this.list.map(m => ({ x: m.x, z: m.z, r: 2, dynamic: true, draw: (ctx: CanvasRenderingContext2D, t: number) => drawMob(ctx, m, t) }));
  }
}

function drawMob(ctx: CanvasRenderingContext2D, m: Mob, t: number) {
  const big = m.kind === 'brute';
  const s = big ? 2.3 : 1.4;
  let a = 1, sc = 1;
  if (m.state === 'spawn') { const k = Math.min(1, m.t / 0.8); sc = k; a = k; }
  if (m.state === 'dying') { const k = m.t / 0.7; sc = 1 + k * 0.6; a = 1 - k; }
  const hover = Math.sin(t * 4 + m.seed) * 0.12;
  const y = (big ? 1.3 : 0.9) + hover;
  shadow(ctx, m.x, m.z, 0.55 * s * sc, 0.22 * s * sc, 0.3 * a);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(m.x, m.z - y * K * 1.6); ctx.scale(sc * s, sc * s);
  // aura
  const pulse = 0.5 + Math.sin(t * 6 + m.seed) * 0.5;
  ctx.fillStyle = `rgba(255,40,70,${0.12 + pulse * 0.1})`; ctx.beginPath(); ctx.arc(0, 0, 0.85, 0, Math.PI * 2); ctx.fill();
  // fragmentos orbitando (datos corruptos)
  for (let i = 0; i < (big ? 7 : 4); i++) {
    const ang = t * (big ? 1.2 : 2.2) + i * (Math.PI * 2 / (big ? 7 : 4)) + m.seed;
    const r = 0.62 + Math.sin(t * 3 + i) * 0.06;
    ctx.save(); ctx.translate(Math.cos(ang) * r, Math.sin(ang) * r * 0.55); ctx.rotate(ang * 2);
    ctx.fillStyle = i % 2 ? '#ff2d55' : '#1a1028'; ctx.fillRect(-0.07, -0.07, 0.14, 0.14); ctx.restore();
  }
  // cuerpo: poliedro oscuro con grietas rojas
  const jit = m.state === 'chase' && Math.sin(t * 25 + m.seed) > 0.7 ? 0.04 : 0;
  ctx.translate(jit, 0);
  ctx.beginPath();
  const n = big ? 7 : 5;
  for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2 + t * 0.6 + m.seed; const rr = 0.42 + hash(i + m.seed) * 0.1; i ? ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr) : ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
  ctx.closePath();
  const g = ctx.createRadialGradient(-0.12, -0.15, 0.05, 0, 0, 0.5);
  g.addColorStop(0, m.flash > 0 ? '#ffffff' : '#5a2a4a'); g.addColorStop(1, m.flash > 0 ? '#ffd0d8' : '#160a1e');
  ink(ctx, g, undefined, 2);
  ctx.strokeStyle = '#ff2d55'; lw(ctx, 1.6); ctx.beginPath(); ctx.moveTo(-0.25, -0.1); ctx.lineTo(-0.05, 0.05); ctx.lineTo(-0.12, 0.25); ctx.moveTo(0.2, -0.25); ctx.lineTo(0.1, -0.05); ctx.stroke();
  // ojos
  const chase = m.state === 'chase' || m.state === 'alert';
  ctx.fillStyle = chase ? '#ff2d55' : '#ff8aa0';
  const eh = chase ? 0.05 : 0.08;
  ctx.beginPath(); ctx.ellipse(-0.13, -0.06, 0.08, eh, chase ? 0.3 : 0, 0, Math.PI * 2); ctx.ellipse(0.13, -0.06, 0.08, eh, chase ? -0.3 : 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // aviso "!" al detectar al jugador
  if (m.state === 'alert') {
    ctx.fillStyle = '#ff2d55'; ctx.font = `900 ${0.9}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('!', m.x, m.z - (y + 1.4) * K * 1.6 - 0.3);
  }
  // barra de vida del coloso
  if (big && m.state !== 'dying' && m.hp < m.maxHp) {
    const w = 1.6, x0 = m.x - w / 2, yb = m.z - (y + 1.2) * K * 1.6 - 0.6;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x0, yb, w, 0.16);
    ctx.fillStyle = '#ff2d55'; ctx.fillRect(x0, yb, w * (m.hp / m.maxHp), 0.16);
  }
}
