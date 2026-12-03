/**
 * Vida ambiental y efectos: estudiantes que caminan por el campus, aves, sombras de nubes,
 * hojas que caen y un sistema de partículas (polvo, chispas, textos flotantes).
 */
import { FIELD, PATHS, toWorld, type Vec2 } from './CampusLayout';
import type { Entity } from './Campus2D';
import { drawCharacter } from '../player/Player2D';
import { hash, lw } from '../render/Toon';
import type { View } from '../render/View';
import type { Appearance } from '../systems/GameState';

interface Walker { route: Vec2[]; seg: number; t: number; dir: 1 | -1; speed: number; ap: Appearance; pause: number; phase: number; pos: Vec2; facing: number; chat: number }
interface Particle { x: number; z: number; h: number; vx: number; vz: number; vh: number; life: number; max: number; kind: 'dust' | 'spark' | 'leaf' | 'text' | 'ring' | 'bolt' | 'burst' | 'confetti'; color: string; size: number; text?: string; rot?: number; x2?: number; z2?: number; h2?: number }

export class Ambient {
  walkers: Walker[] = [];
  particles: Particle[] = [];
  private birds: { x: number; z: number; vx: number; vz: number; phase: number; n: number }[] = [];
  private clouds: { x: number; z: number; r: number; s: number }[] = [];
  private leafT = 0;
  private butterflies: { x: number; z: number; h: number; tx: number; tz: number; t: number; col: string }[] = [];
  /** Dos estudiantes jugando a la pelota en la cancha de fútbol. */
  private ball = { t: 0, a: toWorld(FIELD.cx - 30, FIELD.cy - 10), b: toWorld(FIELD.cx + 30, FIELD.cy + 4) };
  private birdT = 4;

  constructor(private trees: Vec2[], private enabled: () => boolean) {
    const routes = PATHS.filter(p => p.pts.length >= 2).map(p => p.pts.map(([x, y]) => toWorld(x, y)));
    for (let i = 0; i < 9; i++) {
      const route = routes[i % routes.length];
      this.walkers.push({
        route, seg: Math.floor(hash(i) * (route.length - 1)), t: hash(i + 3), dir: hash(i + 5) > 0.5 ? 1 : -1, speed: 1.1 + hash(i + 7) * 0.6,
        ap: { skin: Math.floor(hash(i + 11) * 5), hair: Math.floor(hash(i + 13) * 4), hairColor: Math.floor(hash(i + 17) * 4), jacket: 1 + Math.floor(hash(i + 19) * 5), accent: Math.floor(hash(i + 23) * 5), accessory: hash(i + 29) > 0.7 ? 2 : 0 },
        pause: 0, phase: hash(i) * 6, pos: { x: 0, z: 0 }, facing: 0, chat: 0,
      });
    }
    for (let i = 0; i < 6; i++) this.clouds.push({ x: -150 + hash(i + 40) * 300, z: -120 + hash(i + 41) * 240, r: 18 + hash(i + 42) * 22, s: 1.5 + hash(i + 43) });
  }

  /** Entidades ordenables (estudiantes). */
  entities(): Entity[] {
    if (!this.enabled()) return [];
    const B = this.ball, cyc = 1.6, ph = (B.t % (cyc * 2)) / cyc; // 0→1 de A a B, 1→2 de B a A
    const players: Entity[] = [B.a, B.b].map((p, i) => ({
      x: p.x, z: p.z, r: 2.5, draw: (ctx: CanvasRenderingContext2D, t: number) => {
        const kicking = (i === 0 && ph < 0.15) || (i === 1 && ph >= 1 && ph < 1.15);
        const catching = (i === 1 && ph > 0.85 && ph < 1) || (i === 0 && ph > 1.85);
        drawCharacter(ctx, p.x, p.z, { ap: { skin: i + 1, hair: i * 2, hairColor: i, jacket: 2 + i * 2, accent: 0, accessory: 0 }, dir: i === 0 ? 'right' : 'left', phase: B.t * 6, speed: kicking ? 2.5 : 0, y: 0, crouch: false, dodge: 0, action: catching ? 'cheer' : kicking ? 'pickup' : 'none', actionT: 0.5, actionDur: 0.9, t: t + i, scale: 1.35, grounded: true, student: true });
      },
    }));
    const bk = ph < 1 ? ph : 2 - ph, bx = B.a.x + (B.b.x - B.a.x) * bk, bz = B.a.z + (B.b.z - B.a.z) * bk, bh = Math.sin(bk * Math.PI) * 2.4 + 0.25;
    players.push({ x: bx, z: bz, r: 1, draw: (ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = 'rgba(20,16,40,0.25)'; ctx.beginPath(); ctx.ellipse(bx, bz, 0.25, 0.1, 0, 0, Math.PI * 2); ctx.fill();
      const y = bz - bh * 0.62 - 0.25; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a1028'; ctx.lineWidth = 0.05;
      ctx.beginPath(); ctx.arc(bx, y, 0.24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1028'; ctx.save(); ctx.translate(bx, y); ctx.rotate(B.t * 8); ctx.beginPath(); ctx.arc(0, 0, 0.08, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(0.1, -0.03, 0.12, 0.06); ctx.restore();
    } });
    return [...players, ...this.walkers.map(w => ({
      x: w.pos.x, z: w.pos.z, r: 2, draw: (ctx: CanvasRenderingContext2D, t: number) => {
        drawCharacter(ctx, w.pos.x, w.pos.z, { ap: w.ap, dir: dirOf(w.facing), phase: w.phase, speed: w.pause > 0 ? 0 : w.speed, y: 0, crouch: false, dodge: 0, action: w.chat > 0 ? 'wave' : 'none', actionT: w.chat, t: t + w.phase, scale: 1.35, grounded: true, student: true });
      },
    }))];
  }

  update(dt: number, player: Vec2) {
    for (const w of this.walkers) {
      if (w.pause > 0) { w.pause -= dt; w.chat = Math.max(0, w.chat - dt); }
      else {
        const a = w.route[w.seg], b = w.route[w.seg + 1];
        const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        w.t += (w.dir * w.speed * dt) / len;
        if (w.t > 1 || w.t < 0) {
          w.seg += w.dir; w.t = w.dir > 0 ? 0 : 1;
          if (w.seg < 0 || w.seg >= w.route.length - 1) { w.dir = (w.dir * -1) as 1 | -1; w.seg = Math.max(0, Math.min(w.route.length - 2, w.seg)); w.t = w.dir > 0 ? 0 : 1; w.pause = 1 + hash(w.phase) * 3; }
        }
        w.phase += dt * 8 * (w.speed / 3.8);
        const p = { x: a.x + (b.x - a.x) * w.t, z: a.z + (b.z - a.z) * w.t };
        const side = 1.2 * w.dir; // caminan por su lado del camino
        const nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len;
        w.pos = { x: p.x + nx * side, z: p.z + nz * side };
        w.facing = Math.atan2((b.x - a.x) * w.dir, (b.z - a.z) * w.dir);
        // saludan si el jugador pasa cerca
        if (Math.hypot(player.x - w.pos.x, player.z - w.pos.z) < 2.2 && hash(w.phase) > 0.5) { w.pause = 1.5; w.chat = 1.5; w.facing = Math.atan2(player.x - w.pos.x, player.z - w.pos.z); }
      }
    }
    this.ball.t += dt;
    // mariposas cerca del jugador (revolotean entre árboles y flores)
    if (this.enabled() && this.butterflies.length < 7 && this.trees.length && Math.random() < dt * 0.8) {
      const near = this.trees.filter(tr => Math.hypot(tr.x - player.x, tr.z - player.z) < 22);
      if (near.length) { const tr = near[Math.floor(Math.random() * near.length)]; this.butterflies.push({ x: tr.x, z: tr.z + 2, h: 1.5, tx: tr.x, tz: tr.z, t: Math.random() * 5, col: ['#ffd23f', '#ff8fb1', '#9ad0ff', '#ffffff', '#c39bff'][Math.floor(Math.random() * 5)] }); }
    }
    for (const b of this.butterflies) {
      b.t += dt;
      if (Math.hypot(b.tx - b.x, b.tz - b.z) < 0.5) { b.tx = b.x + (Math.random() - 0.5) * 8; b.tz = b.z + (Math.random() - 0.5) * 6; }
      const d = Math.hypot(b.tx - b.x, b.tz - b.z) || 1; b.x += (b.tx - b.x) / d * 1.6 * dt + Math.sin(b.t * 5) * 0.02; b.z += (b.tz - b.z) / d * 1.6 * dt;
      b.h = 1.2 + Math.sin(b.t * 2.3) * 0.6;
      // huyen del jugador
      const pd = Math.hypot(player.x - b.x, player.z - b.z); if (pd < 2.5) { b.tx = b.x + (b.x - player.x) * 3; b.tz = b.z + (b.z - player.z) * 3; b.h += 0.5; }
    }
    this.butterflies = this.butterflies.filter(b => Math.hypot(b.x - player.x, b.z - player.z) < 35);
    // partículas
    for (const p of this.particles) {
      p.life += dt; p.x += p.vx * dt; p.z += p.vz * dt; p.h += p.vh * dt;
      if (p.kind === 'leaf') { p.vh = -0.9; p.vx = Math.sin(p.life * 3 + p.size * 9) * 0.8; p.rot = (p.rot ?? 0) + dt * 3; if (p.h <= 0) { p.h = 0; p.vh = 0; p.vx = 0; } }
      else if (p.kind === 'spark') { p.vh -= 6 * dt; }
      else if (p.kind === 'text') { p.vh = 1.2; }
      else if (p.kind === 'confetti') { p.vh -= 5 * dt; p.vh = Math.max(p.vh, -1.2); p.vx *= 0.98; p.rot = (p.rot ?? 0) + dt * 8; if (p.h < 0) { p.h = 0; p.vh = 0; p.vx = 0; p.vz = 0; } }
    }
    this.particles = this.particles.filter(p => p.life < p.max);
    if (!this.enabled()) return;
    // hojas que caen de los árboles cercanos al jugador
    this.leafT -= dt;
    if (this.leafT <= 0 && this.trees.length) {
      this.leafT = 0.35;
      const near = this.trees.filter(tr => Math.hypot(tr.x - player.x, tr.z - player.z) < 26);
      if (near.length) { const tr = near[Math.floor(Math.random() * near.length)]; this.add({ kind: 'leaf', x: tr.x + (Math.random() - 0.5) * 3, z: tr.z, h: 5 + Math.random() * 2, vx: 0, vz: 0.3, vh: -1, max: 9, color: Math.random() > 0.5 ? '#7fae4c' : '#c9a24a', size: Math.random() }); }
    }
    // bandadas de aves
    this.birdT -= dt;
    if (this.birdT <= 0) { this.birdT = 12 + Math.random() * 14; const fromLeft = Math.random() > 0.5; this.birds.push({ x: player.x + (fromLeft ? -45 : 45), z: player.z - 20 + Math.random() * 25, vx: fromLeft ? 7 : -7, vz: (Math.random() - 0.5) * 2, phase: 0, n: 3 + Math.floor(Math.random() * 4) }); }
    for (const b of this.birds) { b.x += b.vx * dt; b.z += b.vz * dt; b.phase += dt * 9; }
    this.birds = this.birds.filter(b => Math.abs(b.x - player.x) < 70);
    for (const c of this.clouds) { c.x += c.s * dt; if (c.x > 170) c.x = -170; }
  }

  add(p: Omit<Particle, 'life'>) { if (this.particles.length < 260) this.particles.push({ ...p, life: 0 }); }

  dust(x: number, z: number, n = 4, color = 'rgba(214,196,160,0.9)') {
    for (let i = 0; i < n; i++) this.add({ kind: 'dust', x: x + (Math.random() - 0.5) * 0.4, z: z + (Math.random() - 0.5) * 0.2, h: 0.1, vx: (Math.random() - 0.5) * 1.6, vz: (Math.random() - 0.5) * 0.6, vh: 0.6 + Math.random() * 0.6, max: 0.5 + Math.random() * 0.3, color, size: 0.18 + Math.random() * 0.15 });
  }
  sparks(x: number, z: number, h: number, color: string, n = 14) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 3; this.add({ kind: 'spark', x, z, h, vx: Math.cos(a) * s, vz: Math.sin(a) * s * 0.6, vh: 2 + Math.random() * 3, max: 0.7 + Math.random() * 0.4, color, size: 0.08 + Math.random() * 0.08 }); }
  }
  floatText(x: number, z: number, h: number, text: string, color: string) { this.add({ kind: 'text', x, z, h, vx: 0, vz: 0, vh: 1.2, max: 1.4, color, size: 1, text }); }
  /** Anillo en el suelo que se expande hasta `radius` metros (coincide con el alcance real). */
  ring(x: number, z: number, color: string, radius = 2.6, dur = 0.6) { this.add({ kind: 'ring', x, z, h: 0, vx: 0, vz: 0, vh: 0, max: dur, color, size: radius }); }
  /** Rayo quebrado entre dos puntos (con altura). */
  bolt(x: number, z: number, h: number, x2: number, z2: number, h2: number, color = '#7ff3ff') { this.add({ kind: 'bolt', x, z, h, x2, z2, h2, vx: 0, vz: 0, vh: 0, max: 0.28, color, size: Math.random() * 100 }); }
  /** Lluvia de confeti (celebraciones). */
  confetti(x: number, z: number, h = 2.5, n = 40) {
    const cols = ['#ff5a7a', '#ffd23f', '#00E5FF', '#5cff9b', '#9B6BFF', '#FF8A34', '#ffffff'];
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.5; this.add({ kind: 'confetti', x, z, h, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp * 0.6, vh: 3 + Math.random() * 4, max: 1.8 + Math.random(), color: cols[i % cols.length], size: 0.1 + Math.random() * 0.08, rot: Math.random() * 6 }); }
  }
  /** Destello circular (impacto). */
  burst(x: number, z: number, h: number, color: string, size = 1) { this.add({ kind: 'burst', x, z, h, vx: 0, vz: 0, vh: 0, max: 0.3, color, size }); }

  /** Partículas en unidades de mundo (después de las entidades). */
  drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const k = p.life / p.max, y = p.z - p.h * 0.62;
      ctx.globalAlpha = Math.max(0, 1 - k);
      if (p.kind === 'dust') { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, y, p.size * (1 + k * 1.5), 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'spark') { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, y, p.size, 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'leaf') { ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.rot ?? 0); ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, 0.16, 0.08, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      else if (p.kind === 'ring') {
        const e = 1 - (1 - k) * (1 - k) * (1 - k), r = 0.4 + e * (p.size - 0.4);
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.22; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.z, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.max(0, 1 - k); ctx.strokeStyle = p.color; lw(ctx, 5 * (1 - k) + 1); ctx.stroke();
        if (p.size > 4) { lw(ctx, 2); ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(p.x, p.z, r * 0.8, 0, Math.PI * 2); ctx.stroke(); }
      } else if (p.kind === 'bolt') {
        const x1 = p.x, y1 = p.z - p.h * 0.62, x2 = p.x2!, y2 = p.z2! - p.h2! * 0.62;
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, n = Math.max(4, Math.round(len / 1.2));
        const path = () => { ctx.beginPath(); ctx.moveTo(x1, y1); for (let i = 1; i < n; i++) { const f = i / n, j = (hash(p.size + i + Math.floor(p.life * 30)) - 0.5) * 0.9; ctx.lineTo(x1 + dx * f + nx * j, y1 + dy * f + ny * j); } ctx.lineTo(x2, y2); };
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        path(); ctx.strokeStyle = p.color; ctx.globalAlpha = (1 - k) * 0.45; ctx.lineWidth = 0.45; ctx.stroke();
        path(); ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 1 - k; ctx.lineWidth = 0.14; ctx.stroke();
      } else if (p.kind === 'confetti') {
        ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.save(); ctx.translate(p.x, y); ctx.rotate(p.rot ?? 0); ctx.scale(1, Math.abs(Math.cos((p.rot ?? 0) * 1.3)) + 0.2);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore();
      } else if (p.kind === 'burst') {
        ctx.fillStyle = p.color; ctx.globalAlpha = (1 - k) * 0.8; ctx.beginPath(); ctx.arc(p.x, y, p.size * (0.3 + k * 1.2), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = (1 - k); ctx.beginPath(); ctx.arc(p.x, y, p.size * 0.35 * (1 - k), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // mariposas
    for (const b of this.butterflies) {
      const y = b.z - b.h * 0.62, f = Math.abs(Math.sin(b.t * 18));
      ctx.fillStyle = b.col; ctx.strokeStyle = 'rgba(30,20,40,.6)'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.ellipse(b.x - 0.1 * f, y, 0.11 * f + 0.02, 0.09, -0.4, 0, Math.PI * 2); ctx.ellipse(b.x + 0.1 * f, y, 0.11 * f + 0.02, 0.09, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a1a22'; ctx.fillRect(b.x - 0.015, y - 0.08, 0.03, 0.16);
    }
  }

  /** Textos flotantes, aves y sombras de nubes (en pantalla). */
  drawOverlay(ctx: CanvasRenderingContext2D, v: View, t: number) {
    if (v.P.details) {
      // sombras de nubes sobre todo el escenario
      const spr = cloudSprite();
      for (const c of this.clouds) {
        const s = v.toScreen(c.x, c.z), r = c.r * v.ppm;
        if (s.x + r * 1.3 < 0 || s.x - r * 1.3 > v.W || s.y + r < 0 || s.y - r > v.H) continue;
        ctx.drawImage(spr, s.x - r * 1.3, s.y - r * 0.8, r * 2.6, r * 1.6);
      }
    }
    // motas de luz flotando (polvo iluminado por el sol)
    if (v.P.details) {
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const sx = ((hash(i) * v.W + t * (8 + hash(i + 1) * 14) - v.cam.x * v.ppm * 0.3) % (v.W + 40) + v.W + 40) % (v.W + 40) - 20;
        const sy = ((hash(i + 7) * v.H - t * (5 + hash(i + 2) * 8) - v.cam.z * v.ppm * 0.3) % (v.H + 40) + v.H + 40) % (v.H + 40) - 20;
        const a = 0.18 + Math.sin(t * 1.3 + i) * 0.12, r = 1.2 + hash(i + 3) * 2.2;
        ctx.fillStyle = `rgba(255,240,200,${Math.max(0, a)})`; ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    for (const b of this.birds) {
      for (let i = 0; i < b.n; i++) {
        const s = v.toScreen(b.x - Math.sign(b.vx) * i * 1.4, b.z + (i % 2 ? 1 : -1) * i * 0.7, 14);
        const f = Math.sin(b.phase + i) * 6, w = 9;
        ctx.strokeStyle = 'rgba(30,30,45,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.x - w, s.y - f); ctx.quadraticCurveTo(s.x - w / 2, s.y - 4, s.x, s.y); ctx.quadraticCurveTo(s.x + w / 2, s.y - 4, s.x + w, s.y - f); ctx.stroke();
      }
    }
    for (const p of this.particles) {
      if (p.kind !== 'text') continue;
      const k = p.life / p.max, s = v.toScreen(p.x, p.z, p.h + 3.4);
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.font = '700 18px "Sora", "Inter", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,14,25,0.85)'; ctx.strokeText(p.text!, s.x, s.y);
      ctx.fillStyle = p.color; ctx.fillText(p.text!, s.x, s.y);
    }
    ctx.globalAlpha = 1;
    void t;
  }
}

function dirOf(f: number): 'down' | 'up' | 'left' | 'right' {
  const a = Math.atan2(Math.sin(f), Math.cos(f));
  if (Math.abs(a) < Math.PI / 4) return 'down';
  if (Math.abs(a) > (3 * Math.PI) / 4) return 'up';
  return a > 0 ? 'right' : 'left';
}

let _cloud: HTMLCanvasElement | null = null;
/** Sombra de nube pre-renderizada (se crea una vez). */
function cloudSprite() {
  if (_cloud) return _cloud;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  for (const [x, y, r] of [[128, 80, 70], [80, 90, 50], [180, 85, 55], [120, 55, 45]] as const) {
    const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    gr.addColorStop(0, 'rgba(25,35,80,0.10)'); gr.addColorStop(1, 'rgba(25,35,80,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return (_cloud = c);
}
