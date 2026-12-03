/**
 * Mission Manager / Investigation Engine — objetos de la misión en el mapa 2D, escáner
 * y consecuencias visibles de las decisiones (anomalía, reconstrucción).
 */
import { toWorld, type Vec2 } from '../world/CampusLayout';
import type { Campus2D, Entity, Interactable } from '../world/Campus2D';
import { Reconstruction2D } from '../world/Reconstruction2D';
import { digSquare, drawAnomaly, drawEvidence, drawScanRing, marker } from '../world/Sprites';
import { C, INK, lw, shadow } from '../render/Toon';
import type { EvidenceDef, MissionDef } from './types';
import type { MissionProgress } from './GameState';

export interface EvidenceObj { def: EvidenceDef; pos: Vec2; inter: Interactable; visible: boolean }

export class MissionRuntime {
  evidences: EvidenceObj[] = [];
  anomalyPos: Vec2;
  recon: Reconstruction2D;
  scanT = 0;
  private scanOrigin: Vec2 = { x: 0, z: 0 };
  entities: Entity[] = [];
  reduceFlashes = false;
  /** Modo niveles: las pistas de niveles futuros no se muestran todavía. */
  gate: ((id: string) => boolean) | null = null;
  allowed(id: string) { return !this.gate || this.gate(id) || this.prog.collected.includes(id); }

  constructor(public def: MissionDef, private campus: Campus2D, public prog: MissionProgress, lang: 'es' | 'en', spread = true) {
    this.anomalyPos = toWorld(...def.anomaly.px);
    this.recon = new Reconstruction2D(def.reconstruction.disclaimer[lang]);
    for (const ev of def.evidences) {
      // modo historia: pistas repartidas por todo el colegio; modo concurso: compactas junto a la anomalía
      const raw = toWorld(...(spread && ev.spot ? ev.spot : ev.px));
      const pos = ev.model === 'postholes' || ev.id === 'E6' ? raw : (campus.collision.nearestFree(raw.x, raw.z, 0.9, 12) ?? raw);
      const inter: Interactable = { id: ev.id, kind: 'evidence', pos, radius: ev.model === 'postholes' ? 3 : 2.2, label: ev.title, enabled: true };
      const obj: EvidenceObj = { def: ev, pos, inter, visible: true };
      this.evidences.push(obj);
      if (ev.model !== 'postholes') campus.collision.add({ type: 'circle', x: pos.x, z: pos.z, r: ev.model === 'document' ? 0.45 : 0.5, tag: 'mission' });
      this.entities.push({
        x: pos.x, z: pos.z, r: 6, dynamic: true,
        draw: (ctx, t) => {
          if (!obj.visible) {
            // pista oculta: señal punteada con «?» para saber DÓNDE escanear
            if (ev.hidden && !this.prog.collected.includes(ev.id) && this.allowed(ev.id)) {
              const k = (t * 0.6) % 1;
              ctx.strokeStyle = C.cyan; lw(ctx, 3); ctx.setLineDash([0.5, 0.4]); ctx.lineDashOffset = -t;
              ctx.beginPath(); ctx.arc(pos.x, pos.z, 2.2, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
              ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(pos.x, pos.z, 1 + k * 3, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
              const y = pos.z - 2.4 + Math.sin(t * 3) * 0.15;
              ctx.fillStyle = 'rgba(8,12,24,.85)'; ctx.beginPath(); ctx.arc(pos.x, y, 0.65, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              ctx.fillStyle = C.cyan; ctx.font = '900 0.9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', pos.x, y + 0.04);
            }
            return;
          }
          const col = ev.manipulated ? C.nullRed : ev.site === 'B' ? '#2FD6C8' : C.alpha;
          const scanned = this.scanT > 0 && Math.hypot(pos.x - this.scanOrigin.x, pos.z - this.scanOrigin.z) < this.scanRadius();
          if (ev.model === 'postholes') { drawEvidence(ctx, 'postholes', pos.x, pos.z, 1, t); }
          else {
            if (ev.model !== 'document') digSquare(ctx, pos.x, pos.z, 1.8, col);
            shadow(ctx, pos.x, pos.z + 0.1, 0.6, 0.25);
            if (ev.model !== 'document') { ctx.beginPath(); ctx.ellipse(pos.x, pos.z, 0.55, 0.3, 0, 0, Math.PI * 2); ctx.fillStyle = '#4b4570'; ctx.fill(); ctx.strokeStyle = INK; lw(ctx, 2); ctx.stroke(); }
            const pending = !this.prog.collected.includes(ev.id);
            if (pending) { // halo pulsante: "aquí hay algo"
              const k = (t * 0.8 + pos.x * 0.1) % 1;
              ctx.strokeStyle = col; ctx.globalAlpha = 1 - k; lw(ctx, 3); ctx.beginPath(); ctx.ellipse(pos.x, pos.z, 0.7 + k * 1.4, (0.7 + k * 1.4) * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
            }
            const bob = pending && ev.model !== 'document' ? Math.sin(t * 2.4 + pos.x) * 0.12 - 0.15 : 0;
            drawEvidence(ctx, ev.model, pos.x, pos.z - (ev.model === 'document' ? 0 : 0.35) + bob, ev.model === 'document' ? 1 : 0.9, t, pending ? Math.sin(t * 1.5 + pos.z) * 0.08 : 0);
          }
          if (scanned) { ctx.strokeStyle = C.cyan; lw(ctx, 4); ctx.setLineDash([0.4, 0.3]); ctx.lineDashOffset = -t * 2; ctx.beginPath(); ctx.ellipse(pos.x, pos.z - 0.4, 1.3, 1.2, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
          if (!this.prog.collected.includes(ev.id)) marker(ctx, pos.x, pos.z, t + pos.x, col, ev.model === 'document' ? 4.6 : 2.6);
        },
      });
    }
    // anomalía
    this.entities.push({ x: this.anomalyPos.x, z: this.anomalyPos.z - 0.5, r: 8, dynamic: true, draw: (ctx, t) => {
      if (this.prog.reconstruction === 'full') return;
      drawAnomaly(ctx, this.anomalyPos.x, this.anomalyPos.z - 0.4, t, this.prog.boardSolved, this.reduceFlashes);
    } });
    this.syncVisibility();
    if (prog.reconstruction !== 'none') this.recon.build(prog.reconstruction === 'full' ? 'full' : 'partial');
  }

  private scanRadius() { return Math.min(22, (6 - this.scanT) * 26); }
  isVisible(ev: EvidenceDef) { return this.allowed(ev.id) && (!ev.hidden || this.prog.revealed.includes(ev.id)); }

  syncVisibility() {
    for (const e of this.evidences) {
      const vis = this.isVisible(e.def);
      e.visible = vis && this.prog.reconstruction !== 'full';
      e.inter.enabled = e.visible;
    }
  }

  interactables(): Interactable[] { return this.evidences.filter(e => e.inter.enabled).map(e => e.inter); }

  scan(origin: Vec2): { revealed: EvidenceDef[]; nearby: EvidenceDef[] } {
    this.scanT = 6; this.scanOrigin = { ...origin };
    const revealed: EvidenceDef[] = [], nearby: EvidenceDef[] = [];
    for (const e of this.evidences) {
      const d = Math.hypot(e.pos.x - origin.x, e.pos.z - origin.z);
      if (d > 22 || !this.allowed(e.def.id)) continue;
      if (e.def.hidden && d > 12) { nearby.push(e.def); continue; } // las ocultas se revelan de cerca (donde está la señal «?»)
      if (e.def.hidden && !this.prog.revealed.includes(e.def.id)) { this.prog.revealed.push(e.def.id); revealed.push(e.def); }
      nearby.push(e.def);
    }
    this.syncVisibility();
    return { revealed, nearby };
  }

  update(dt: number) { if (this.scanT > 0) this.scanT -= dt; this.recon.update(dt); }

  /** Efectos en el suelo (onda del escáner) — se dibujan antes de las entidades. */
  drawGroundFx(ctx: CanvasRenderingContext2D) {
    if (this.scanT > 4.8) {
      const age = 6 - this.scanT;
      drawScanRing(ctx, this.scanOrigin.x, this.scanOrigin.z, this.scanRadius(), 1 - age / 1.2, C.cyan);
    }
  }

  allEntities(): Entity[] { return this.recon.active ? [...this.entities, ...this.recon.entities] : this.entities; }

  essentialCollected() { return this.def.evidences.filter(e => e.essential).every(e => this.prog.collected.includes(e.id)); }

  dispose() { this.campus.collision.colliders = this.campus.collision.colliders.filter(c => c.tag !== 'mission'); }
}
