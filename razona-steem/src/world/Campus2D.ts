/**
 * Campus Manager 2D — Colegio Educar 2000 (año 2045) en estilo caricatura, vista cenital 3/4.
 * Toda la geometría sale de CampusLayout (coordenadas medidas sobre la foto satelital).
 */
import {
  BUILDINGS, COURT, DOMES, FIELD, HUB, KIOSKS, PARKING, PATHS, PERIMETER_PX, SECTORS, TREES, m, toWorld,
  type BoxBuilding, type SectorId, type Vec2,
} from './CampusLayout';
import { CollisionWorld } from './Collision';
import { C, DOME_TINT, HEIGHT_K as K, INK, T, circle, gloss, hash, ink, lw, shadow } from '../render/Toon';
import type { View } from '../render/View';

export interface Interactable {
  id: string; kind: 'ops' | 'training' | 'archive' | 'nullGate' | 'evidence' | 'npc';
  pos: Vec2; radius: number; label: { es: string; en: string }; sector?: SectorId; enabled: boolean;
}
export interface Entity {
  z: number; x: number; r: number; draw: (ctx: CanvasRenderingContext2D, t: number, v: View) => void;
  /** Animado: se dibuja cada fotograma. Si no, se rasteriza una vez y se reutiliza (caché). */
  dynamic?: boolean;
  /** Árbol: el render aplica balanceo y transparencia cuando el jugador queda detrás. */
  tree?: { R: number; cz: number; phase: number };
}

const deg = (d: number) => (d * Math.PI) / 180;
const SECTOR_COLOR = (s?: SectorId) => (s ? SECTORS.find(x => x.id === s)!.color : C.cyan);

function rectCorners(cx: number, cz: number, hw: number, hd: number, a: number): Vec2[] {
  const c = Math.cos(a), s = Math.sin(a);
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([lx, lz]) => ({ x: cx + lx * c - lz * s, z: cz + lx * s + lz * c }));
}

export class Campus2D {
  collision = new CollisionWorld();
  interactables: Interactable[] = [];
  entities: Entity[] = [];
  /** Fuentes de luz para la capa de resplandor (x, z, altura, color, radio en m). */
  lights: { x: number; z: number; h: number; color: string; r: number; pulse?: number }[] = [];
  nullUnlocked = false;
  perimeter: Vec2[];
  private perimPath: Path2D;
  private groundPaths: { path: Path2D; fill: string; stroke?: string; width?: number; ww?: number; dash?: number[] }[] = [];
  private tufts: [number, number, number][] = [];
  private courtPath!: Path2D;
  center: Vec2;
  nullCore = { x: 0, z: 0, r: 0 };

  constructor() {
    this.perimeter = PERIMETER_PX.map(([x, y]) => toWorld(x, y));
    this.collision.setPerimeter(this.perimeter);
    this.perimPath = new Path2D();
    this.perimeter.forEach((p, i) => (i ? this.perimPath.lineTo(p.x, p.z) : this.perimPath.moveTo(p.x, p.z)));
    this.perimPath.closePath();
    const xs = this.perimeter.map(p => p.x), zs = this.perimeter.map(p => p.z);
    this.center = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 };
    this.buildGround();
    for (const b of BUILDINGS) this.addBuilding(b);
    this.addHub();
    for (const d of DOMES) this.addDome(d);
    this.addTrees();
    this.addProps();
    this.addNeighbours();
    this.addDetails();
    this.addBushes();
  }

  // ——————————————— Suelo ———————————————
  private buildGround() {
    const add = (path: Path2D, fill: string, stroke?: string, width?: number, dash?: number[]) => this.groundPaths.push({ path, fill, stroke, width, dash });
    // calles exteriores
    const road = (cx: number, cy: number, w: number, h: number, rot: number) => { const p = new Path2D(); const c = toWorld(cx, cy); const pts = rectCorners(c.x, c.z, m(w) / 2, m(h) / 2, deg(rot)); pts.forEach((q, i) => (i ? p.lineTo(q.x, q.z) : p.moveTo(q.x, q.z))); p.closePath(); return p; };
    for (const [cx, cy, w, h, r] of [[600, 170, 1400, 60, -2], [1185, 800, 60, 1300, 3], [600, 1480, 1400, 50, -8], [-20, 760, 1300, 30, 0]] as const) add(road(cx, cy, w, h, r), C.road, INK, 2);
    // césped interno del colegio
    add(this.perimPath, C.grass, undefined);
    // caminos
    for (const p of PATHS) {
      const path = new Path2D();
      p.pts.forEach(([x, y], i) => { const w = toWorld(x, y); i ? path.lineTo(w.x, w.z) : path.moveTo(w.x, w.z); });
      this.groundPaths.push({ path, fill: '', stroke: 'rgba(35,29,58,0.35)', ww: m(p.width) + 0.35 });
      this.groundPaths.push({ path, fill: '', stroke: p.kind === 'dirt' ? C.dirt : C.paved, ww: m(p.width) });
    }
    // cancha de césped
    const f = toWorld(FIELD.cx, FIELD.cy);
    const fp = new Path2D(); rectCorners(f.x, f.z, m(FIELD.w) / 2, m(FIELD.h) / 2, deg(FIELD.rot)).forEach((q, i) => (i ? fp.lineTo(q.x, q.z) : fp.moveTo(q.x, q.z))); fp.closePath();
    add(fp, C.field, C.courtLine, 3);
    // explanada de canchas (Laboratorio Alpha)
    const c = toWorld(COURT.cx, COURT.cy);
    this.courtPath = new Path2D(); rectCorners(c.x, c.z, m(COURT.w) / 2, m(COURT.h) / 2, deg(COURT.rot)).forEach((q, i) => (i ? this.courtPath.lineTo(q.x, q.z) : this.courtPath.moveTo(q.x, q.z))); this.courtPath.closePath();
    // estacionamiento
    const pk = toWorld(PARKING.cx, PARKING.cy);
    const pp = new Path2D(); rectCorners(pk.x, pk.z, m(PARKING.w) / 2, m(PARKING.h) / 2, deg(PARKING.rot)).forEach((q, i) => (i ? pp.lineTo(q.x, q.z) : pp.moveTo(q.x, q.z))); pp.closePath();
    add(pp, '#8a84a3', INK, 2);
    // matas de hierba y flores (deterministas)
    for (let i = 0; i < 2600; i++) {
      const x = -95 + hash(i) * 190, z = -100 + hash(i + 999) * 200;
      if (this.collision.insidePerimeter(x, z)) this.tufts.push([x, z, hash(i + 77)]);
    }
  }

  drawGround(ctx: CanvasRenderingContext2D, v: View, t: number) {
    // fondo exterior con franjas de corte
    const vis = v.visible(20);
    ctx.fillStyle = C.grass2; ctx.fillRect(vis.x0, vis.z0, vis.x1 - vis.x0, vis.z1 - vis.z0);
    for (const g of this.groundPaths) {
      if (g.fill) { ctx.fillStyle = g.fill; ctx.fill(g.path); }
      if (g.path === this.perimPath) {
        ctx.save(); ctx.clip(this.perimPath); ctx.fillStyle = 'rgba(255,255,255,0.07)';
        for (let x = Math.floor(vis.x0 / 8) * 8; x < vis.x1; x += 16) ctx.fillRect(x, vis.z0, 8, vis.z1 - vis.z0);
        ctx.restore();
      }
      if (g.stroke) {
        ctx.strokeStyle = g.stroke; ctx.lineWidth = g.ww ?? (g.width ?? 2) * T.px; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        if (g.dash) ctx.setLineDash(g.dash); ctx.stroke(g.path); ctx.setLineDash([]);
      }
    }
    // manchas de césped (variación de tono) y matas de hierba
    for (const [x, z, r] of this.tufts) {
      if (r > 0.18 || x < vis.x0 - 3 || x > vis.x1 + 3 || z < vis.z0 - 3 || z > vis.z1 + 3) continue;
      ctx.fillStyle = r < 0.09 ? 'rgba(255,255,200,0.07)' : 'rgba(20,90,30,0.08)';
      ctx.beginPath(); ctx.ellipse(x, z, 1.6 + r * 14, 1 + r * 9, r * 20, 0, Math.PI * 2); ctx.fill();
    }
    lw(ctx, 2); ctx.lineCap = 'round';
    for (const [x, z, r] of this.tufts) {
      if (x < vis.x0 || x > vis.x1 || z < vis.z0 || z > vis.z1) continue;
      if (r <= 0.18) continue;
      if (r > 0.9) { // flores pequeñas en racimos
        const col = r > 0.97 ? '#ffffff' : r > 0.94 ? '#ffd34d' : '#ff7fae';
        for (let f = 0; f < 3; f++) { const fx = x + (f - 1) * 0.3, fz = z + (f % 2) * 0.2; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(fx, fz, 0.13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(fx, fz, 0.05, 0, Math.PI * 2); ctx.fill(); }
        continue;
      }
      ctx.strokeStyle = C.grassDark; ctx.beginPath(); ctx.moveTo(x - 0.25, z); ctx.lineTo(x - 0.35, z - 0.45); ctx.moveTo(x, z); ctx.lineTo(x, z - 0.6); ctx.moveTo(x + 0.25, z); ctx.lineTo(x + 0.35, z - 0.45); ctx.stroke();
    }
    this.drawCourt(ctx, t);
    this.drawField(ctx);
    this.drawParkingLines(ctx);
    // cerca perimetral (base)
    ctx.strokeStyle = C.fence; lw(ctx, 6); ctx.stroke(this.perimPath);
  }

  /** Parte animada del suelo (barrera de energía del perímetro). */
  drawGroundFx(ctx: CanvasRenderingContext2D, t: number) {
    ctx.strokeStyle = `rgba(0,229,255,${0.55 + Math.sin(t * 2) * 0.15})`; lw(ctx, 2.5); ctx.setLineDash([0.8, 0.6]); ctx.lineDashOffset = -t; ctx.stroke(this.perimPath); ctx.setLineDash([]);
  }

  private drawCourt(ctx: CanvasRenderingContext2D, t: number) {
    const c = toWorld(COURT.cx, COURT.cy), W = m(COURT.w), H = m(COURT.h);
    ctx.save(); ctx.translate(c.x, c.z); ctx.rotate(deg(COURT.rot));
    // sombra del borde (losa elevada)
    ctx.fillStyle = 'rgba(35,29,58,0.25)'; ctx.fillRect(-W / 2 + 0.3, -H / 2 + 0.4, W, H);
    ctx.fillStyle = '#c9c1b0'; ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.strokeStyle = INK; lw(ctx, 3); ctx.strokeRect(-W / 2, -H / 2, W, H);
    // franjas de colores del norte (visibles en la foto)
    ctx.fillStyle = '#f2d34f'; for (let i = 0; i < 3; i++) ctx.fillRect(-W / 2 + 6 + i * 2.2, -H / 2 + 2, 1.4, 8);
    const court = (x: number, z: number, w: number, h: number, col: string) => {
      ctx.fillStyle = col; ctx.fillRect(x, z, w, h);
      ctx.strokeStyle = C.courtLine; lw(ctx, 2.5); ctx.strokeRect(x + 0.4, z + 0.4, w - 0.8, h - 0.8);
      ctx.beginPath(); ctx.moveTo(x + 0.4, z + h / 2); ctx.lineTo(x + w - 0.4, z + h / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + w / 2, z + h / 2, 2, 0, Math.PI * 2); ctx.stroke();
    };
    court(-W / 2 + 4, -H / 2 + 13, W - 8, 16, C.courtBlue);
    court(-W / 2 + 3, -H / 2 + 31, W - 6, 21, C.courtRed);
    // rejilla de excavación holográfica (Laboratorio Alpha)
    ctx.strokeStyle = `rgba(242,163,58,${0.35 + Math.sin(t * 1.5) * 0.1})`; lw(ctx, 1.2);
    for (let x = -W / 2 + 2; x < W / 2; x += 3) { ctx.beginPath(); ctx.moveTo(x, -H / 2 + 1); ctx.lineTo(x, H / 2 - 1); ctx.stroke(); }
    for (let z = -H / 2 + 2; z < H / 2; z += 3) { ctx.beginPath(); ctx.moveTo(-W / 2 + 1, z); ctx.lineTo(W / 2 - 1, z); ctx.stroke(); }
    ctx.restore();
  }

  private drawField(ctx: CanvasRenderingContext2D) {
    const f = toWorld(FIELD.cx, FIELD.cy), W = m(FIELD.w), H = m(FIELD.h);
    ctx.save(); ctx.translate(f.x, f.z); ctx.rotate(deg(FIELD.rot));
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = -W / 2; x < W / 2; x += 6) ctx.fillRect(x, -H / 2, 3, H);
    ctx.strokeStyle = C.courtLine; lw(ctx, 2.5);
    ctx.strokeRect(-W / 2 + 1, -H / 2 + 1, W - 2, H - 2);
    ctx.beginPath(); ctx.moveTo(0, -H / 2 + 1); ctx.lineTo(0, H / 2 - 1); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeRect(-W / 2 + 1, -5, 5, 10); ctx.strokeRect(W / 2 - 6, -5, 5, 10);
    ctx.restore();
  }

  private drawParkingLines(ctx: CanvasRenderingContext2D) {
    const p = toWorld(PARKING.cx, PARKING.cy), W = m(PARKING.w), H = m(PARKING.h);
    ctx.save(); ctx.translate(p.x, p.z); ctx.rotate(deg(PARKING.rot));
    ctx.strokeStyle = '#fffaf0'; lw(ctx, 2);
    for (let x = -W / 2 + 1.5; x < W / 2; x += 2.6) { ctx.beginPath(); ctx.moveTo(x, -H / 2 + 0.3); ctx.lineTo(x, H / 2 - 1.4); ctx.stroke(); }
    ctx.restore();
  }

  // ——————————————— Edificios ———————————————
  /** Caja 3/4: paredes visibles (cara sur), techo a dos aguas o plano, ventanas y franja LED. */
  private boxEntity(cx: number, cz: number, W: number, D: number, a: number, h: number, roof: 'gable' | 'flat', led: string, wall = C.wall, roofCol = C.roof, roofDark = C.roofDark) {
    const pts = rectCorners(cx, cz, W / 2, D / 2, a);
    const up = (p: Vec2, hh: number) => ({ x: p.x, z: p.z - hh * K });
    const maxZ = Math.max(...pts.map(p => p.z));
    const longX = W >= D;
    const ridgeH = roof === 'gable' ? Math.min(W, D) * 0.22 + 1 : 0;
    this.entities.push({
      x: cx, z: maxZ - 0.5, r: Math.max(W, D) / 2 + 2,
      draw: (ctx, _t, v) => {
        if (v.P.shadows) { ctx.fillStyle = C.shadow; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x + 1.4, p.z + 1) : ctx.moveTo(p.x + 1.4, p.z + 1))); ctx.closePath(); ctx.fill(); }
        // paredes que miran al sur/este/oeste (visibles)
        for (let i = 0; i < 4; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % 4];
          const nx = (p2.z - p1.z), nz = -(p2.x - p1.x); // normal exterior (horario)
          if (nz <= 0.01) continue;
          const shade = nx > 0.3 * Math.hypot(nx, nz) ? C.wallShade : wall;
          ctx.beginPath(); ctx.moveTo(p1.x, p1.z); ctx.lineTo(p2.x, p2.z); const q2 = up(p2, h), q1 = up(p1, h); ctx.lineTo(q2.x, q2.z); ctx.lineTo(q1.x, q1.z); ctx.closePath();
          const wg = ctx.createLinearGradient(0, (p1.z + p2.z) / 2 - h * K, 0, (p1.z + p2.z) / 2);
          wg.addColorStop(0, shade); wg.addColorStop(0.75, shade); wg.addColorStop(1, 'rgba(196,150,112,1)');
          ink(ctx, wg);
          // ventanas
          const len = Math.hypot(p2.x - p1.x, p2.z - p1.z), n = Math.floor(len / 3.2);
          for (let k = 0; k < n; k++) {
            const t0 = (k + 0.3) / n, t1 = (k + 0.75) / n;
            const a0 = { x: p1.x + (p2.x - p1.x) * t0, z: p1.z + (p2.z - p1.z) * t0 }, a1 = { x: p1.x + (p2.x - p1.x) * t1, z: p1.z + (p2.z - p1.z) * t1 };
            ctx.beginPath(); ctx.moveTo(a0.x, a0.z - 1.2 * K); ctx.lineTo(a1.x, a1.z - 1.2 * K); ctx.lineTo(a1.x, a1.z - (h - 1.4) * K); ctx.lineTo(a0.x, a0.z - (h - 1.4) * K); ctx.closePath();
            ink(ctx, C.window, undefined, 2);
            ctx.fillStyle = 'rgba(159,232,255,0.6)'; ctx.beginPath(); ctx.moveTo(a0.x + 0.15, a0.z - (h - 1.6) * K); ctx.lineTo(a0.x + 0.5, a0.z - (h - 1.6) * K); ctx.lineTo(a0.x + 0.15, a0.z - 1.8 * K); ctx.closePath(); ctx.fill();
          }
          // puerta con marquesina en paredes largas
          if (len > 9 && Math.abs(nz) > Math.abs(nx)) {
            const dm = { x: (p1.x + p2.x) / 2, z: (p1.z + p2.z) / 2 };
            ctx.beginPath(); ctx.roundRect(dm.x - 0.75, dm.z - 2.3 * K, 1.5, 2.3 * K, [0.15, 0.15, 0, 0]); ink(ctx, '#2c3d6e', undefined, 2);
            ctx.fillStyle = 'rgba(189,240,255,0.55)'; ctx.fillRect(dm.x - 0.62, dm.z - 2.15 * K, 0.55, 2.0 * K); ctx.fillRect(dm.x + 0.07, dm.z - 2.15 * K, 0.55, 2.0 * K);
            ctx.beginPath(); ctx.moveTo(dm.x - 1.2, dm.z - 2.5 * K); ctx.lineTo(dm.x + 1.2, dm.z - 2.5 * K); ctx.lineTo(dm.x + 1.0, dm.z - 2.85 * K); ctx.lineTo(dm.x - 1.0, dm.z - 2.85 * K); ctx.closePath(); ink(ctx, led === '#ffffff00' ? '#c4552a' : led, undefined, 2);
            ctx.fillStyle = 'rgba(30,40,90,0.25)'; ctx.beginPath(); ctx.ellipse(dm.x, dm.z + 0.25, 1.1, 0.25, 0, 0, Math.PI * 2); ctx.fill();
          }
          // franja LED 2045
          ctx.strokeStyle = led; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(p1.x, p1.z - (h - 0.4) * K); ctx.lineTo(p2.x, p2.z - (h - 0.4) * K); ctx.stroke();
        }
        // techo
        const top = pts.map(p => up(p, h));
        if (roof === 'flat') {
          ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z))); ctx.closePath(); ink(ctx, '#b8c3e0');
          ctx.beginPath(); const inset = top.map(p => ({ x: p.x + (cx - p.x) * 0.12, z: p.z + (cz - h * K - p.z) * 0.12 })); inset.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z))); ctx.closePath(); ctx.fillStyle = '#a3afd2'; ctx.fill();
        } else {
          // cumbrera a lo largo del lado largo
          const [A, B, Cc, D2] = top; // A-B arriba (−z local), C-D abajo
          const mid = (p: Vec2, q: Vec2) => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 - ridgeH * K });
          let r1: Vec2, r2: Vec2, halves: Vec2[][];
          if (longX) { r1 = mid(A, D2); r2 = mid(B, Cc); halves = [[A, B, r2, r1], [r1, r2, Cc, D2]]; }
          else { r1 = mid(A, B); r2 = mid(D2, Cc); halves = [[A, r1, r2, D2], [r1, B, Cc, r2]]; }
          halves.forEach((hp, i) => {
            ctx.beginPath(); hp.forEach((p, j) => (j ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z))); ctx.closePath();
            const lit = i === (longX ? 1 : 0);
            const rg = ctx.createLinearGradient(hp[0].x, hp[0].z, hp[2].x, hp[2].z);
            rg.addColorStop(0, lit ? roofCol : roofDark); rg.addColorStop(1, lit ? roofDark : roofCol);
            ink(ctx, lit ? rg : roofDark);
          });
          // tejas (líneas)
          ctx.strokeStyle = 'rgba(35,29,58,0.18)'; lw(ctx, 1.5);
          for (let k = 1; k < 6; k++) { const t2 = k / 6; for (const hp of halves) { const a0 = { x: hp[0].x + (hp[3].x - hp[0].x) * t2, z: hp[0].z + (hp[3].z - hp[0].z) * t2 }, a1 = { x: hp[1].x + (hp[2].x - hp[1].x) * t2, z: hp[1].z + (hp[2].z - hp[1].z) * t2 }; ctx.beginPath(); ctx.moveTo(a0.x, a0.z); ctx.lineTo(a1.x, a1.z); ctx.stroke(); } }
          // rejillas de ventilación y aire acondicionado en el techo
          if (Math.max(W, D) > 10) {
            const hp0 = halves[longX ? 1 : 0];
            const c0 = { x: (hp0[0].x + hp0[1].x + hp0[2].x + hp0[3].x) / 4, z: (hp0[0].z + hp0[1].z + hp0[2].z + hp0[3].z) / 4 };
            for (const off of [-0.25, 0.25]) {
              const vx = c0.x + (longX ? Math.cos(a) : -Math.sin(a)) * Math.max(W, D) * off, vz = c0.z + (longX ? Math.sin(a) : Math.cos(a)) * Math.max(W, D) * off;
              ctx.beginPath(); ctx.roundRect(vx - 0.6, vz - 0.5, 1.2, 0.8, 0.12); ink(ctx, '#d9dde8', undefined, 1.6);
              ctx.strokeStyle = '#8a92a8'; lw(ctx, 1); for (let g2 = -0.4; g2 <= 0.4; g2 += 0.2) { ctx.beginPath(); ctx.moveTo(vx + g2, vz - 0.4); ctx.lineTo(vx + g2, vz + 0.2); ctx.stroke(); }
            }
          }
          // panel solar
          if (Math.max(W, D) > 12) {
            const s0 = halves[longX ? 0 : 1];
            const pc = { x: (s0[0].x + s0[1].x + s0[2].x + s0[3].x) / 4, z: (s0[0].z + s0[1].z + s0[2].z + s0[3].z) / 4 };
            ctx.save(); ctx.translate(pc.x, pc.z); ctx.rotate(a + (longX ? 0 : Math.PI / 2));
            ctx.beginPath(); ctx.roundRect(-Math.max(W, D) * 0.2, -0.9, Math.max(W, D) * 0.4, 1.8, 0.3); ink(ctx, '#2b3f7a', undefined, 2);
            ctx.strokeStyle = 'rgba(159,232,255,0.5)'; lw(ctx, 1); for (let x = -Math.max(W, D) * 0.2 + 1; x < Math.max(W, D) * 0.2; x += 1.2) { ctx.beginPath(); ctx.moveTo(x, -0.8); ctx.lineTo(x, 0.8); ctx.stroke(); }
            ctx.restore();
          }
        }
      },
    });
  }

  private addBuilding(b: BoxBuilding) {
    const c = toWorld(b.cx, b.cy), W = m(b.w), D = m(b.h), a = deg(b.rot ?? 0);
    this.boxEntity(c.x, c.z, W, D, a, b.height * 0.8, b.roof, SECTOR_COLOR(b.sector));
    this.collision.add({ type: 'box', x: c.x, z: c.z, hw: W / 2 + 0.05, hd: D / 2 + 0.05, rot: a, tag: b.id });
  }

  private addHub() {
    const c = toWorld(HUB.cx, HUB.cy), L = m(HUB.armLength), Wd = m(HUB.armWidth), H = HUB.height * 0.8;
    for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
      const cx = c.x + Math.cos(a) * L / 2, cz = c.z + Math.sin(a) * L / 2;
      this.boxEntity(cx, cz, L, Wd, a, H, 'gable', C.cyan);
      this.collision.add({ type: 'box', x: cx, z: cz, hw: L / 2, hd: Wd / 2, rot: a, tag: 'hub' });
    }
    const R = Wd * 0.75;
    this.lights.push({ x: c.x, z: c.z, h: H + 1.6 + 4, color: '#00E5FF', r: 4, pulse: 0.6 });
    this.collision.add({ type: 'circle', x: c.x, z: c.z, r: R });
    this.entities.push({
      x: c.x, z: c.z + R, r: R + 6, dynamic: true,
      draw: (ctx, t) => {
        const hh = H + 1.6;
        // torre hexagonal
        const hex = (zOff: number) => Array.from({ length: 6 }, (_, i) => ({ x: c.x + Math.cos(i * Math.PI / 3) * R, z: c.z + Math.sin(i * Math.PI / 3) * R * 0.75 - zOff }));
        const bot = hex(0), top = hex(hh * K);
        for (let i = 0; i < 6; i++) { const p1 = bot[i], p2 = bot[(i + 1) % 6]; if ((p1.z + p2.z) / 2 < c.z - 0.1) continue; ctx.beginPath(); ctx.moveTo(p1.x, p1.z); ctx.lineTo(p2.x, p2.z); ctx.lineTo(top[(i + 1) % 6].x, top[(i + 1) % 6].z); ctx.lineTo(top[i].x, top[i].z); ctx.closePath(); ink(ctx, i % 2 ? C.wall : C.wallShade); }
        ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z))); ctx.closePath(); ink(ctx, '#c8d2f0');
        ctx.strokeStyle = C.cyan; lw(ctx, 3); ctx.beginPath(); top.forEach((p, i) => (i ? ctx.lineTo(p.x, p.z + 0.4) : ctx.moveTo(p.x, p.z + 0.4))); ctx.closePath(); ctx.stroke();
        // globo holográfico del archivo
        const gz = c.z - (hh + 4 + Math.sin(t) * 0.3) * K;
        ctx.fillStyle = 'rgba(0,229,255,0.18)'; ctx.beginPath(); ctx.arc(c.x, gz, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.cyan; lw(ctx, 2.5); ctx.stroke();
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(c.x, gz, 2.4 * Math.abs(Math.cos(t * 0.6 + k * 1.05)), 2.4, 0, 0, Math.PI * 2); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(c.x, gz, 2.4, 0.8, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,229,255,0.35)'; lw(ctx, 2); ctx.beginPath(); ctx.moveTo(c.x, gz + 2.4); ctx.lineTo(c.x, top[0].z); ctx.stroke();
      },
    });
    const tp = toWorld(HUB.cx - 40, HUB.cy - 78);
    this.addTerminal('ops', tp, C.cyan, { es: 'Central de Operaciones', en: 'Operations Centre' }, 'S01');
  }

  private addDome(d: (typeof DOMES)[number]) {
    const c = toWorld(d.cx, d.cy), R = m(d.r);
    const [col, dark] = DOME_TINT[d.tint];
    const ring = SECTOR_COLOR(d.sector);
    this.collision.add({ type: 'circle', x: c.x, z: c.z, r: R + 0.1, tag: d.id === 'null' ? 'nullDome' : undefined });
    this.entities.push({
      x: c.x, z: c.z + R * 0.6, r: R + 3,
      draw: (ctx, _t, v) => {
        if (v.P.shadows) shadow(ctx, c.x + 1.2, c.z + 0.8, R * 1.05, R * 0.75);
        if (d.sides) {
          const n = d.sides, wallH = 2.4;
          const ring0 = Array.from({ length: n }, (_, i) => ({ x: c.x + Math.cos(i * 2 * Math.PI / n + 0.3) * R, z: c.z + Math.sin(i * 2 * Math.PI / n + 0.3) * R * 0.8 }));
          const ringT = ring0.map(p => ({ x: p.x, z: p.z - wallH * K }));
          for (let i = 0; i < n; i++) { const p1 = ring0[i], p2 = ring0[(i + 1) % n]; if ((p1.z + p2.z) / 2 < c.z) continue; ctx.beginPath(); ctx.moveTo(p1.x, p1.z); ctx.lineTo(p2.x, p2.z); ctx.lineTo(ringT[(i + 1) % n].x, ringT[(i + 1) % n].z); ctx.lineTo(ringT[i].x, ringT[i].z); ctx.closePath(); ink(ctx, i % 2 ? C.wall : C.wallShade); }
          const apex = { x: c.x, z: c.z - (wallH + R * 0.7) * K };
          for (let i = 0; i < n; i++) { const p1 = ringT[i], p2 = ringT[(i + 1) % n]; ctx.beginPath(); ctx.moveTo(p1.x, p1.z); ctx.lineTo(p2.x, p2.z); ctx.lineTo(apex.x, apex.z); ctx.closePath(); ink(ctx, i % 2 ? col : dark, undefined, 2.5); }
          circle(ctx, apex.x, apex.z, 0.4, '#4b4570', 2);
        } else {
          // domo geodésico: banda base + casquete
          const bh = 0.6, top = c.z - bh * K;
          ctx.beginPath(); ctx.ellipse(c.x, c.z, R, R * 0.8, 0, 0, Math.PI); ctx.lineTo(c.x - R, top); ctx.ellipse(c.x, top, R, R * 0.8, 0, Math.PI, 0, true); ctx.closePath(); ink(ctx, '#4b4570');
          const g = ctx.createRadialGradient(c.x - R * 0.35, top - R * 0.75, R * 0.1, c.x, top - R * 0.3, R * 1.2);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, col); g.addColorStop(1, dark);
          ctx.beginPath(); ctx.ellipse(c.x, top, R, R * 0.8, 0, 0, Math.PI); ctx.bezierCurveTo(c.x - R, top - R * 1.5 * K - R * 0.4, c.x + R, top - R * 1.5 * K - R * 0.4, c.x + R, top); ctx.closePath();
          ink(ctx, g);
          // nervaduras geodésicas
          ctx.strokeStyle = 'rgba(35,29,58,0.3)'; lw(ctx, 1.5);
          for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(c.x + k * R * 1.6, top + R * 0.7 * Math.sqrt(1 - k * k * 0.6)); ctx.quadraticCurveTo(c.x + k * R * 0.9, top - R * 0.9, c.x + k * 0.3, top - R * 1.05); ctx.stroke(); }
          ctx.beginPath(); ctx.ellipse(c.x, top - R * 0.35, R * 0.92, R * 0.45, 0, 0, Math.PI); ctx.stroke();
          gloss(ctx, c.x - R * 0.35, top - R * 0.7, R * 0.22, R * 0.12);
        }
        // anillo luminoso del sector y puerta
        ctx.strokeStyle = ring; lw(ctx, 3); ctx.beginPath(); ctx.ellipse(c.x, c.z, R + 0.1, R * 0.8 + 0.1, 0, 0.15, Math.PI - 0.15); ctx.stroke();
        ctx.beginPath(); ctx.roundRect(c.x - 0.6, c.z + R * 0.8 - 2.2 * K - 0.05, 1.2, 2.2 * K, [0.5, 0.5, 0, 0]); ink(ctx, ring, undefined, 2);
      },
    });
    if (d.id === 'null') this.addNullCore(c.x, c.z, R);
  }

  private addNullCore(x: number, z: number, R: number) {
    const r = R + 4;
    this.nullCore = { x, z, r };
    this.collision.add({ type: 'circle', x, z, r, tag: 'nullBarrier' });
    this.entities.push({
      x, z: z + r * 0.8, r: r + 4, dynamic: true,
      draw: (ctx, t) => {
        if (this.nullUnlocked) return;
        const h = 9 * K;
        ctx.fillStyle = 'rgba(226,50,74,0.16)';
        ctx.beginPath(); ctx.ellipse(x, z, r, r * 0.8, 0, 0, Math.PI); ctx.lineTo(x - r, z - h); ctx.ellipse(x, z - h, r, r * 0.8, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C.nullRed; lw(ctx, 3); ctx.setLineDash([1, 0.6]); ctx.lineDashOffset = -t * 2;
        ctx.beginPath(); ctx.ellipse(x, z, r, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x, z - h, r, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 0; i < 14; i++) {
          const a = t * 0.4 + i * 0.45, rr = r * (0.7 + hash(i) * 0.3);
          const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr * 0.8 - (2 + hash(i + 3) * 6) * K;
          ctx.save(); ctx.translate(px, pz); ctx.rotate(t + i);
          ctx.fillStyle = i % 3 ? C.nullRed : INK; ctx.fillRect(-0.3, -0.3, 0.6 + hash(i) * 0.6, 0.4); ctx.restore();
        }
      },
    });
    this.interactables.push({ id: 'nullGate', kind: 'nullGate', pos: { x: x + r + 1.5, z: z - 1 }, radius: 3, label: { es: 'Núcleo NULL', en: 'NULL Core' }, sector: 'S07', enabled: true });
  }

  addTerminal(id: Interactable['kind'], p: Vec2, color: string, label: { es: string; en: string }, sector: SectorId) {
    this.collision.add({ type: 'circle', x: p.x, z: p.z, r: 0.6 });
    this.interactables.push({ id, kind: id, pos: { ...p }, radius: 2.6, label, sector, enabled: true });
    this.lights.push({ x: p.x, z: p.z, h: 2.1, color, r: 2.6, pulse: 1 });
    this.entities.push({
      x: p.x, z: p.z, r: 4, dynamic: true,
      draw: (ctx, t, v) => {
        if (v.P.shadows) shadow(ctx, p.x, p.z + 0.1, 0.9, 0.5);
        ctx.beginPath(); ctx.moveTo(p.x - 0.6, p.z); ctx.lineTo(p.x + 0.6, p.z); ctx.lineTo(p.x + 0.4, p.z - 1.1 * K); ctx.lineTo(p.x - 0.4, p.z - 1.1 * K); ctx.closePath(); ink(ctx, '#4b4570');
        const sz = p.z - (2.1 + Math.sin(t * 2) * 0.12) * K;
        ctx.fillStyle = color + '55'; ctx.beginPath(); ctx.moveTo(p.x - 0.3, p.z - 1.1 * K); ctx.lineTo(p.x + 0.3, p.z - 1.1 * K); ctx.lineTo(p.x + 1.1, sz + 0.6); ctx.lineTo(p.x - 1.1, sz + 0.6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.roundRect(p.x - 1.2, sz - 0.75, 2.4, 1.4, 0.3); ink(ctx, color + 'cc', undefined, 2.5);
        ctx.fillStyle = INK; for (let i = 0; i < 3; i++) ctx.fillRect(p.x - 0.85, sz - 0.45 + i * 0.32, 0.9 + hash(i + Math.floor(t * 2)) * 0.8, 0.12);
      },
    });
  }

  private addTrees() {
    TREES.forEach(([px, py, sc], i) => {
      const w = toWorld(px, py);
      this.collision.add({ type: 'circle', x: w.x, z: w.z, r: 0.35 * sc });
      const R = 2.2 * sc, hTop = 3.4 * sc;
      const wob = hash(i) * 6;
      this.entities.push({
        x: w.x, z: w.z, r: R + 2, tree: { R, cz: w.z - (hTop + R * 0.5) * K, phase: wob },
        draw: (ctx, t, v) => {
          if (v.P.shadows) shadow(ctx, w.x + 0.8, w.z + 0.2, R * 0.95, R * 0.55);
          ctx.beginPath(); ctx.moveTo(w.x - 0.3 * sc, w.z); ctx.lineTo(w.x + 0.3 * sc, w.z); ctx.lineTo(w.x + 0.22 * sc, w.z - hTop * K); ctx.lineTo(w.x - 0.22 * sc, w.z - hTop * K); ctx.closePath(); ink(ctx, C.trunk);
          const cz = w.z - (hTop + R * 0.5) * K, sway = 0; void t;
          ctx.beginPath();
          const blob = (bx: number, bz: number, br: number) => { ctx.moveTo(bx + br, bz); ctx.arc(bx, bz, br, 0, Math.PI * 2); };
          blob(w.x - R * 0.45 + sway, cz + R * 0.15, R * 0.62);
          blob(w.x + R * 0.45 + sway, cz + R * 0.12, R * 0.6);
          blob(w.x + sway, cz - R * 0.35, R * 0.7);
          ctx.strokeStyle = INK; lw(ctx, 6); ctx.stroke();
          ctx.fillStyle = i % 3 === 0 ? C.leafDark : C.leaf; ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.beginPath(); ctx.arc(w.x + R * 0.45 + sway, cz + R * 0.3, R * 0.45, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = C.leafLight; ctx.beginPath(); ctx.arc(w.x - R * 0.2 + sway, cz - R * 0.5, R * 0.32, 0, Math.PI * 2); ctx.fill();
        },
      });
    });
  }

  private addProps() {
    // aros de baloncesto
    const c = toWorld(COURT.cx, COURT.cy), H = m(COURT.h), a = deg(COURT.rot);
    for (const dz of [-H * 0.36, H * 0.36]) {
      const x = c.x - dz * Math.sin(a), z = c.z + dz * Math.cos(a);
      this.collision.add({ type: 'circle', x, z, r: 0.25 });
      this.entities.push({ x, z, r: 3, draw: ctx => {
        ctx.beginPath(); ctx.rect(x - 0.12, z - 3.2 * K, 0.24, 3.2 * K); ink(ctx, '#4b4570', undefined, 2);
        ctx.beginPath(); ctx.roundRect(x - 1, z - 4 * K, 2, 1.2, 0.15); ink(ctx, '#ffffff', undefined, 2);
        ctx.strokeStyle = C.alert; lw(ctx, 3); ctx.beginPath(); ctx.ellipse(x, z - 3.1 * K + (dz < 0 ? 0.7 : -0.1), 0.35, 0.15, 0, 0, Math.PI * 2); ctx.stroke();
      } });
    }
    // arcos de fútbol
    const f = toWorld(FIELD.cx, FIELD.cy), fa = deg(FIELD.rot);
    for (const s of [-1, 1]) {
      const lx = s * m(FIELD.w) / 2 * 0.95;
      const gx = f.x + lx * Math.cos(fa), gz = f.z + lx * Math.sin(fa);
      for (const zz of [-1.8, 1.8]) this.collision.add({ type: 'circle', x: gx - zz * Math.sin(fa), z: gz + zz * Math.cos(fa), r: 0.15 });
      this.entities.push({ x: gx, z: gz + 1.8, r: 3, draw: ctx => {
        ctx.strokeStyle = INK; lw(ctx, 5); ctx.beginPath(); ctx.moveTo(gx, gz + 1.8); ctx.lineTo(gx, gz + 1.8 - 2 * K); ctx.lineTo(gx, gz - 1.8 - 2 * K); ctx.lineTo(gx, gz - 1.8); ctx.stroke();
        ctx.strokeStyle = '#fff'; lw(ctx, 2.5); ctx.stroke();
      } });
    }
    // quioscos amarillos
    for (const k of KIOSKS) {
      const w = toWorld(k.cx, k.cy), S = m(k.size) * 0.45;
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.collision.add({ type: 'circle', x: w.x + dx * S, z: w.z + dz * S, r: 0.15 });
      this.entities.push({ x: w.x, z: w.z + S, r: S + 3, draw: (ctx, _t, v) => {
        if (v.P.shadows) shadow(ctx, w.x + 0.6, w.z + 0.4, S * 1.1, S * 0.7);
        for (const dx of [-1, 1]) { ctx.beginPath(); ctx.rect(w.x + dx * S - 0.08, w.z + S - 2.6 * K, 0.16, 2.6 * K); ink(ctx, '#4b4570', undefined, 2); }
        const top = w.z - 2.6 * K;
        ctx.beginPath(); ctx.moveTo(w.x - S * 1.3, top + S * 0.9); ctx.lineTo(w.x + S * 1.3, top + S * 0.9); ctx.lineTo(w.x + S * 0.2, top - 1.2 * K); ctx.lineTo(w.x - S * 0.2, top - 1.2 * K); ctx.closePath(); ink(ctx, '#ffd54a');
        ctx.fillStyle = '#ffffff'; for (let i = -2; i <= 2; i += 2) { ctx.beginPath(); ctx.moveTo(w.x + i * S * 0.25, top - 1.1 * K); ctx.lineTo(w.x + i * S * 0.5 + S * 0.25, top + S * 0.9); ctx.lineTo(w.x + i * S * 0.5 - S * 0.05, top + S * 0.9); ctx.closePath(); ctx.fill(); }
        ctx.strokeStyle = INK; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(w.x - S * 1.3, top + S * 0.9); ctx.lineTo(w.x + S * 1.3, top + S * 0.9); ctx.lineTo(w.x + S * 0.2, top - 1.2 * K); ctx.lineTo(w.x - S * 0.2, top - 1.2 * K); ctx.closePath(); ctx.stroke();
      } });
    }
    // terminales de Entrenamiento y Archivo
    this.addTerminal('training', toWorld(838, 690), '#F0F6FF', { es: 'Centro de Entrenamiento', en: 'Training Centre' }, 'S06');
    this.addTerminal('archive', toWorld(628, 1020), '#7FE0D2', { es: 'Archivo Histórico', en: 'Historical Archive' }, 'S05');
    // balizas de sector
    const beacons: [SectorId, number, number][] = [['S02', 560, 640], ['S03', 985, 560], ['S04', 975, 800], ['S05', 612, 1060], ['S06', 840, 640]];
    for (const [id, px, py] of beacons) {
      const w = toWorld(px, py), col = SECTOR_COLOR(id);
      this.collision.add({ type: 'circle', x: w.x, z: w.z, r: 0.25 });
      this.lights.push({ x: w.x, z: w.z, h: 3.9, color: col, r: 2.4, pulse: 1 });
      this.entities.push({ x: w.x, z: w.z, r: 3, dynamic: true, draw: (ctx, t) => {
        ctx.beginPath(); ctx.rect(w.x - 0.12, w.z - 3.4 * K, 0.24, 3.4 * K); ink(ctx, '#4b4570', undefined, 2);
        const y = w.z - (3.9 + Math.sin(t * 2) * 0.15) * K, s = Math.abs(Math.cos(t * 1.5)) * 0.45 + 0.1;
        ctx.beginPath(); ctx.moveTo(w.x, y - 0.55); ctx.lineTo(w.x + s, y); ctx.lineTo(w.x, y + 0.55); ctx.lineTo(w.x - s, y); ctx.closePath(); ink(ctx, col, undefined, 2.5);
      } });
    }
    // pantallas holográficas (Beta / Omega)
    for (const [px, py, col] of [[960, 600, C.beta], [990, 830, C.omega], [1000, 960, '#2FD6C8']] as const) {
      const w = toWorld(px, py);
      this.collision.add({ type: 'circle', x: w.x, z: w.z, r: 0.25 });
      this.entities.push({ x: w.x, z: w.z, r: 3, dynamic: true, draw: (ctx, t) => {
        ctx.beginPath(); ctx.rect(w.x - 0.08, w.z - 1.7 * K, 0.16, 1.7 * K); ink(ctx, '#4b4570', undefined, 2);
        const y = w.z - 3 * K;
        ctx.beginPath(); ctx.roundRect(w.x - 1.5, y - 1, 3, 1.9, 0.25); ink(ctx, col + '99', undefined, 2.5);
        ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) ctx.fillRect(w.x - 1.2, y - 0.7 + i * 0.4, 0.6 + hash(i + Math.floor(t)) * 1.6, 0.12);
      } });
    }
    // farolas LED
    for (const [px, py] of [[470, 400], [460, 560], [560, 728], [760, 660], [820, 900], [790, 1100], [975, 700], [640, 1000], [380, 1150], [220, 900]] as const) {
      const w = toWorld(px, py);
      if (!this.collision.isFree(w.x, w.z, 0.4)) continue;
      this.collision.add({ type: 'circle', x: w.x, z: w.z, r: 0.15 });
      this.lights.push({ x: w.x + 0.35, z: w.z, h: 4.3, color: '#00E5FF', r: 1.5 });
      this.entities.push({ x: w.x, z: w.z, r: 3, draw: ctx => {
        ctx.beginPath(); ctx.rect(w.x - 0.08, w.z - 4.2 * K, 0.16, 4.2 * K); ink(ctx, '#4b4570', undefined, 2);
        ctx.beginPath(); ctx.roundRect(w.x - 0.2, w.z - 4.4 * K, 1.1, 0.35, 0.15); ink(ctx, C.cyan, undefined, 2);
      } });
    }
    // cargadores eléctricos del estacionamiento
    const pk = toWorld(PARKING.cx, PARKING.cy), pa = deg(PARKING.rot);
    for (let i = 0; i < 4; i++) {
      const lx = -m(PARKING.w) / 2 + 3 + i * (m(PARKING.w) - 6) / 3, lz = m(PARKING.h) / 2 - 0.4;
      const x = pk.x + lx * Math.cos(pa) - lz * Math.sin(pa), z = pk.z + lx * Math.sin(pa) + lz * Math.cos(pa);
      this.collision.add({ type: 'circle', x, z, r: 0.3 });
      this.entities.push({ x, z, r: 2, draw: ctx => { ctx.beginPath(); ctx.roundRect(x - 0.25, z - 1.4 * K, 0.5, 1.4 * K, 0.1); ink(ctx, '#4b4570', undefined, 2); ctx.fillStyle = C.cyan; ctx.fillRect(x - 0.15, z - 1.2 * K, 0.3, 0.2); } });
    }
  }

  private addNeighbours() {
    const houses: [number, number, number, number][] = [[200, 240, 90, 80], [330, 270, 80, 60], [100, 360, 80, 70], [210, 370, 80, 80], [330, 380, 80, 80], [70, 540, 70, 80], [50, 690, 70, 70], [330, 500, 90, 70]];
    for (const [x, y, w, h] of houses) { const c = toWorld(x, y); this.boxEntity(c.x, c.z, m(w), m(h), 0, 3.6, 'gable', '#ffffff00', '#fffaf0', C.roofOrange, C.roofOrangeDark); }
    for (const [x, y, w, h] of [[860, 60, 150, 90], [1100, 60, 140, 120], [500, 60, 260, 80]] as const) { const c = toWorld(x, y); this.boxEntity(c.x, c.z, m(w), m(h), 0, 5, 'flat', '#ffffff00', '#e9e4f2'); }
  }

  /** Mobiliario escolar: bancas junto a caminos, maceteros, bicicletero, papeleras y letrero del colegio. */
  private addDetails() {
    const bench = (x: number, z: number, rot: number) => {
      this.collision.add({ type: 'circle', x, z, r: 0.7 });
      this.entities.push({ x, z, r: 2, draw: ctx => {
        ctx.save(); ctx.translate(x, z); ctx.rotate(rot);
        ctx.fillStyle = 'rgba(30,40,90,0.22)'; ctx.beginPath(); ctx.ellipse(0.2, 0.25, 1.1, 0.35, 0, 0, Math.PI * 2); ctx.fill();
        for (const lx of [-0.8, 0.8]) { ctx.beginPath(); ctx.rect(lx - 0.07, -0.55, 0.14, 0.55); ink(ctx, '#3a3f5c', undefined, 1.5); }
        ctx.beginPath(); ctx.roundRect(-1, -0.75, 2, 0.3, 0.08); ink(ctx, '#c98a4b', undefined, 1.8);
        ctx.beginPath(); ctx.roundRect(-1, -1.25, 2, 0.28, 0.08); ink(ctx, '#b57a3e', undefined, 1.8);
        ctx.restore();
      } });
    };
    const planter = (x: number, z: number, col: string) => {
      this.collision.add({ type: 'circle', x, z, r: 0.8 });
      this.entities.push({ x, z, r: 2, draw: ctx => {
        ctx.fillStyle = 'rgba(30,40,90,0.22)'; ctx.beginPath(); ctx.ellipse(x + 0.3, z + 0.2, 1, 0.35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(x - 0.85, z - 0.7, 1.7, 0.7, 0.12); ink(ctx, '#e8e2d6', undefined, 1.8);
        ctx.beginPath(); ctx.ellipse(x, z - 0.7, 0.85, 0.35, 0, 0, Math.PI * 2); ink(ctx, '#7a5a3a', undefined, 1.5);
        for (let i = 0; i < 7; i++) { const fx = x - 0.6 + i * 0.2, fz = z - 0.85 - (i % 2) * 0.25; ctx.fillStyle = '#2f9a45'; ctx.beginPath(); ctx.arc(fx, fz + 0.1, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(fx, fz - 0.05, 0.11, 0, Math.PI * 2); ctx.fill(); }
      } });
    };
    const bin = (x: number, z: number) => {
      this.collision.add({ type: 'circle', x, z, r: 0.35 });
      this.entities.push({ x, z, r: 1.5, draw: ctx => {
        ctx.beginPath(); ctx.roundRect(x - 0.3, z - 0.9, 0.6, 0.9, 0.1); ink(ctx, '#2f8d86', undefined, 1.6);
        ctx.beginPath(); ctx.roundRect(x - 0.35, z - 1.0, 0.7, 0.16, 0.06); ink(ctx, '#246e69', undefined, 1.4);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 0.12, z - 0.6, 0.24, 0.06);
      } });
    };
    // bancas cada ~18 m a lo largo de los caminos pavimentados
    let n = 0;
    for (const p of PATHS) {
      for (let i = 0; i < p.pts.length - 1; i++) {
        const a = toWorld(...p.pts[i]), b = toWorld(...p.pts[i + 1]);
        const L = Math.hypot(b.x - a.x, b.z - a.z), ang = Math.atan2(b.z - a.z, b.x - a.x);
        const nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, off = m(p.width) / 2 + 1.3;
        for (let d = 7; d < L - 4; d += 18) {
          const x = a.x + (b.x - a.x) * (d / L) + nx * off, z = a.z + (b.z - a.z) * (d / L) + nz * off;
          if (!this.collision.isFree(x, z, 1.3)) continue;
          n++;
          if (n % 3 === 0) planter(x, z, ['#ff7fae', '#ffd34d', '#ffffff'][n % 3]);
          else if (n % 5 === 0) bin(x, z);
          else bench(x, z, ang);
        }
      }
    }
    // bicicletero junto al estacionamiento
    const bk = toWorld(980, 1200);
    if (this.collision.isFree(bk.x, bk.z, 2)) {
      this.collision.add({ type: 'box', x: bk.x, z: bk.z, hw: 2.4, hd: 0.5, rot: 0 });
      this.entities.push({ x: bk.x, z: bk.z, r: 4, draw: ctx => {
        for (let i = 0; i < 5; i++) {
          const x = bk.x - 2 + i, z = bk.z;
          ctx.strokeStyle = '#3a3f5c'; lw(ctx, 2); ctx.beginPath(); ctx.arc(x, z - 0.55, 0.35, Math.PI, 0); ctx.stroke();
          if (i % 2 === 0) { ctx.strokeStyle = ['#e5604a', '#3f8be0', '#3ddc97'][i / 2]; lw(ctx, 2.2); ctx.beginPath(); ctx.arc(x - 0.35, z - 0.25, 0.3, 0, Math.PI * 2); ctx.arc(x + 0.45, z - 0.25, 0.3, 0, Math.PI * 2); ctx.moveTo(x - 0.35, z - 0.25); ctx.lineTo(x, z - 0.75); ctx.lineTo(x + 0.45, z - 0.25); ctx.stroke(); }
        }
      } });
    }
    // letrero del colegio junto al acceso
    const sg = toWorld(470, 690);
    if (this.collision.isFree(sg.x, sg.z, 1)) {
      this.collision.add({ type: 'box', x: sg.x, z: sg.z, hw: 2.2, hd: 0.3, rot: 0 });
      this.entities.push({ x: sg.x, z: sg.z, r: 4, draw: ctx => {
        ctx.fillStyle = 'rgba(30,40,90,0.22)'; ctx.beginPath(); ctx.ellipse(sg.x + 0.4, sg.z + 0.2, 2.6, 0.45, 0, 0, Math.PI * 2); ctx.fill();
        for (const lx of [-1.7, 1.7]) { ctx.beginPath(); ctx.rect(sg.x + lx - 0.1, sg.z - 1.2, 0.2, 1.2); ink(ctx, '#3a3f5c', undefined, 1.5); }
        ctx.beginPath(); ctx.roundRect(sg.x - 2.3, sg.z - 2.4, 4.6, 1.3, 0.2); ink(ctx, '#1d2f66', undefined, 2);
        ctx.fillStyle = '#ffffff'; ctx.font = '700 0.55px "Sora", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('COLEGIO EDUCAR 2000', sg.x, sg.z - 1.9);
        ctx.fillStyle = '#00E5FF'; ctx.fillRect(sg.x - 2.1, sg.z - 1.35, 4.2, 0.08);
      } });
    }
  }

  private addBushes() {
    let n = 0;
    for (let i = 0; i < 3000 && n < 120; i++) {
      const x = -90 + hash(i * 3.1) * 180, z = -88 + hash(i * 7.7) * 180;
      if (!this.collision.isFree(x, z, 1.4)) continue;
      const cc = toWorld(COURT.cx, COURT.cy); if (Math.abs(x - cc.x) < m(COURT.w) / 2 + 2 && Math.abs(z - cc.z) < m(COURT.h) / 2 + 2) continue;
      const ff = toWorld(FIELD.cx, FIELD.cy); if (Math.abs(x - ff.x) < m(FIELD.w) / 2 + 1 && Math.abs(z - ff.z) < m(FIELD.h) / 2 + 1) continue;
      if (PATHS.some(p => p.pts.some(([px, py]) => { const w = toWorld(px, py); return Math.hypot(w.x - x, w.z - z) < 4; }))) continue;
      const s = 0.5 + hash(i) * 0.6; n++;
      this.entities.push({ x, z, r: 2, draw: ctx => {
        ctx.beginPath(); ctx.moveTo(x + 0.1 * s, z - 0.35 * s); ctx.arc(x - 0.45 * s, z - 0.35 * s, 0.55 * s, 0, Math.PI * 2); ctx.moveTo(x + 1.0 * s, z - 0.35 * s); ctx.arc(x + 0.45 * s, z - 0.35 * s, 0.55 * s, 0, Math.PI * 2); ctx.moveTo(x + 0.6 * s, z - 0.7 * s); ctx.arc(x, z - 0.7 * s, 0.6 * s, 0, Math.PI * 2);
        ctx.strokeStyle = INK; lw(ctx, 5); ctx.stroke(); ctx.fillStyle = C.leafDark; ctx.fill();
        ctx.fillStyle = C.leafLight; ctx.beginPath(); ctx.arc(x - 0.2 * s, z - 0.95 * s, 0.2 * s, 0, Math.PI * 2); ctx.fill();
      } });
    }
  }

  setNullUnlocked(v: boolean) {
    this.nullUnlocked = v;
    if (v) this.collision.disabledTags.add('nullBarrier'); else this.collision.disabledTags.delete('nullBarrier');
  }
}
