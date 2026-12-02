/**
 * Historical Simulation Manager 2D — reconstrucción holográfica que aparece por etapas
 * (las estructuras "brotan" con rebote). Siempre muestra la advertencia de recreación interpretativa.
 */
import { COURT, m, toWorld } from './CampusLayout';
import type { Entity } from './Campus2D';
import { C, HEIGHT_K as K, INK, hash, ink, lw, shadow } from '../render/Toon';
import { drawNpc } from './Sprites';

const deg = (d: number) => (d * Math.PI) / 180;

export class Reconstruction2D {
  active = false;
  quality: 'full' | 'partial' = 'full';
  t = 0;
  entities: Entity[] = [];
  center = toWorld(COURT.cx, COURT.cy);
  private a = deg(COURT.rot);

  constructor(public disclaimer: string) {}

  private w(lx: number, lz: number) {
    const c = Math.cos(this.a), s = Math.sin(this.a);
    return { x: this.center.x + lx * c - lz * s, z: this.center.z + lx * s + lz * c };
  }
  /** Escala de aparición con rebote (0 → 1). */
  private pop(delay: number) {
    const x = Math.max(0, Math.min(1, (this.t - delay) / 0.45));
    if (x <= 0) return 0;
    const c4 = (2 * Math.PI) / 3;
    return x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1;
  }
  private glitchy(i: number) { return this.quality === 'partial' && i % 2 === 1; }
  private visibleGlitch(i: number) { return !this.glitchy(i) || Math.sin(this.t * 9 + i) > 0.2; }

  build(q: 'full' | 'partial') {
    this.quality = q; this.t = 0; this.active = true; this.entities = [];
    const E = (lx: number, lz: number, r: number, draw: (ctx: CanvasRenderingContext2D, t: number, x: number, z: number) => void) => {
      const p = this.w(lx, lz);
      this.entities.push({ x: p.x, z: p.z, r, dynamic: true, draw: (ctx, t) => draw(ctx, t, p.x, p.z) });
    };
    // —— Sitio A: aldea agrícola ——
    for (let h = 0; h < 9; h++) {
      const lx = ((h % 3) - 1) * 6, lz = -14 + (Math.floor(h / 3) - 1) * 5.5;
      E(lx, lz, 4, (ctx, _t, x, z) => {
        const s = this.pop(0.2 + h * 0.18); if (!s || !this.visibleGlitch(h)) return;
        const sy = this.glitchy(h) ? 0.4 : 1;
        shadow(ctx, x + 0.6, z + 0.3, 2, 1.3);
        ctx.save(); ctx.translate(x, z); ctx.scale(s, s * sy);
        ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.ellipse(0, 0, 1.8, 1.3, 0, 0, Math.PI); ctx.lineTo(-1.8, -1.6 * K); ctx.ellipse(0, -1.6 * K, 1.8, 1.3, 0, Math.PI, 0, true); ctx.closePath(); ink(ctx, '#e6b071');
        ctx.beginPath(); ctx.roundRect(-0.45, 1.3 - 1.3 * K * 1.1, 0.9, 1.3 * K * 1.1, [0.4, 0.4, 0, 0]); ink(ctx, '#6b3d1f', undefined, 2.5);
        ctx.beginPath(); ctx.moveTo(-2.4, -1.4 * K + 0.3); ctx.quadraticCurveTo(0, -1.4 * K + 1.6, 2.4, -1.4 * K + 0.3); ctx.lineTo(0, -1.6 * K - 2.6); ctx.closePath(); ink(ctx, '#f2c55c');
        ctx.strokeStyle = 'rgba(107,61,31,0.45)'; lw(ctx, 1.5); for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 0.9, -1.4 * K + 0.6); ctx.lineTo(k * 0.2, -1.6 * K - 2.2); ctx.stroke(); }
        ctx.globalAlpha = 1; ctx.restore();
      });
    }
    // granero (vasijas)
    for (let i = 0; i < 6; i++) E(10 + (i % 3) * 1.1, -16 + Math.floor(i / 3) * 1.1, 1, (ctx, _t, x, z) => {
      const s = this.pop(2 + i * 0.08); if (!s) return;
      ctx.save(); ctx.translate(x, z); ctx.scale(s, s);
      ctx.beginPath(); ctx.ellipse(0, -0.45, 0.45, 0.55, 0, 0, Math.PI * 2); ink(ctx, '#d9824a', undefined, 2.5);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-0.15, -0.6, 0.08, 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    // campos de cultivo
    if (q === 'full') E(-8, -14, 6, (ctx, t, x, z) => {
      const s = this.pop(2.4); if (!s) return;
      ctx.save(); ctx.translate(x, z); ctx.rotate(this.a); ctx.scale(s, s);
      ctx.beginPath(); ctx.roundRect(-4.6, -4.8, 9.2, 9.6, 0.4); ink(ctx, '#a0783f', undefined, 2.5);
      for (let r = 0; r < 9; r++) for (let k = 0; k < 8; k++) {
        const px = -4 + r * 1, pz = -4.2 + k * 1.15, sw = Math.sin(t * 2 + r + k) * 0.08;
        ctx.strokeStyle = '#3f8a2e'; lw(ctx, 2.5); ctx.beginPath(); ctx.moveTo(px, pz + 0.3); ctx.lineTo(px + sw, pz - 0.35); ctx.stroke();
        ctx.fillStyle = '#f2d34f'; ctx.beginPath(); ctx.ellipse(px + sw, pz - 0.45, 0.1, 0.16, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
    // corral
    E(10, -10, 3.5, (ctx, _t, x, z) => {
      const s = this.pop(2.8); if (!s) return;
      ctx.save(); ctx.translate(x, z); ctx.scale(s, s);
      ctx.strokeStyle = '#8a5a2b'; lw(ctx, 4); ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 2, 0, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ctx.beginPath(); ctx.rect(Math.cos(a) * 2.6 - 0.08, Math.sin(a) * 2 - 0.7, 0.16, 0.7); ink(ctx, '#a8713f', undefined, 2); }
      ctx.restore();
    });
    // —— Sitio B: campamento estacional ——
    for (let i = 0; i < 3; i++) E(-5 + i * 5, 14 + (i % 2) * 2, 3, (ctx, _t, x, z) => {
      const s = this.pop(3.2 + i * 0.2); if (!s || !this.visibleGlitch(i + 1)) return;
      shadow(ctx, x + 0.4, z + 0.2, 1.5, 0.8);
      ctx.save(); ctx.translate(x, z); ctx.scale(s, s);
      ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.lineTo(1.5, 0); ctx.lineTo(0, -2.8); ctx.closePath(); ink(ctx, '#c79a6b');
      ctx.beginPath(); ctx.moveTo(-0.45, 0); ctx.lineTo(0.45, 0); ctx.lineTo(0, -1.2); ctx.closePath(); ink(ctx, '#6b3d1f', undefined, 2);
      ctx.strokeStyle = INK; lw(ctx, 2.5); ctx.beginPath(); ctx.moveTo(-0.3, -3.2); ctx.lineTo(0.3, -2.4); ctx.moveTo(0.3, -3.2); ctx.lineTo(-0.3, -2.4); ctx.stroke();
      ctx.restore();
    });
    E(0, 12, 1.5, (ctx, t, x, z) => {
      const s = this.pop(3.6); if (!s) return;
      ctx.save(); ctx.translate(x, z); ctx.scale(s, s);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 0.45, Math.sin(a) * 0.3, 0.13, 0, Math.PI * 2); ink(ctx, '#8a8a99', undefined, 2); }
      const f = Math.sin(t * 12) * 0.08;
      ctx.beginPath(); ctx.moveTo(-0.35, 0); ctx.quadraticCurveTo(-0.3, -0.7, 0, -1.1 - f); ctx.quadraticCurveTo(0.3, -0.7, 0.35, 0); ctx.closePath(); ink(ctx, '#ff8a34', undefined, 2.5);
      ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(-0.15, 0); ctx.quadraticCurveTo(0, -0.55 + f, 0.15, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    });
    // —— NPCs ——
    const npcs: [string, number, number][] = [['grind', 2.5, -11], ['carry', -3, -18], ['herd', 10, -10], ['grind', -7, -12.5], ['carry', 7, -17], ['fire', 1, 11], ['hunt', -6, 17], ['hunt', 6, 18]];
    npcs.forEach(([kind, lx, lz], i) => {
      if (q === 'partial' && i >= 1 && i <= 4) return;
      const base = this.w(lx, lz);
      const ent: Entity = { x: base.x, z: base.z, r: 3, dynamic: true, draw: (ctx, t) => {
        const s = this.pop(4 + i * 0.1); if (!s) return;
        const p = t + hash(i) * 6;
        let x = base.x, z = base.z, f = 1;
        if (kind === 'carry') { x += Math.sin(p * 0.4) * 4; f = Math.cos(p * 0.4) > 0 ? 1 : -1; }
        if (kind === 'herd') { x += Math.cos(p * 0.5) * 1.2; z += Math.sin(p * 0.5) * 1; }
        if (kind === 'hunt') { x += Math.sin(p * 0.3) * 3; f = Math.cos(p * 0.3) > 0 ? 1 : -1; }
        ent.z = z;
        drawNpc(ctx, x, z, p, kind, i < 5 ? '#f2a33a' : '#2fd6c8', f);
      } };
      this.entities.push(ent);
    });
  }

  clear() { this.active = false; this.entities = []; }
  update(dt: number) { if (this.active) this.t += dt; }

  /** Etiqueta de advertencia (en coordenadas de mundo, sobre la explanada). */
  labelPos() { return this.w(0, -24); }
  courtSize() { return { w: m(COURT.w), h: m(COURT.h) }; }
  get partialColor() { return this.quality === 'full' ? C.alpha : C.alert; }
}
