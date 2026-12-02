/**
 * Caché de dibujo: el suelo (por baldosas) y cada objeto estático se rasterizan UNA vez en un
 * lienzo fuera de pantalla y luego solo se copian con drawImage. Esto elimina los tirones en
 * equipos modestos (antes se rasterizaban cientos de trazos vectoriales cada fotograma).
 */
import type { Entity } from '../world/Campus2D';
import type { View } from './View';
import { T } from './Toon';

type Box = [number, number, number, number]; // x0, z0, x1, z1 (metros)
interface Item { canvas: HTMLCanvasElement; box: Box; scale: number; used: number; px: number }

const TILE = 20;          // metros por baldosa de suelo
const MAX_SCALE = 40;     // px de dispositivo por metro como máximo (memoria)
const BUDGET = 26e6;      // píxeles totales en caché (~100 MB)

export class DrawCache {
  private items = new Map<string, Item>();
  private boxes = new WeakMap<Entity, Box | null>();
  private ids = new WeakMap<Entity, number>();
  private nextId = 1;
  private total = 0;
  private frame = 0;
  activeScale = 0;
  private pendingScale = 0;
  private pendingSince = 0;
  private scratch = document.createElement('canvas');

  /** Escala de caché cuantizada; solo cambia cuando el zoom se estabiliza (evita re-rasterizar en animaciones). */
  private builds = 0;
  private groundBuilds = 0;
  /** Máximo de rasterizaciones nuevas por fotograma (reparte el trabajo y evita tirones). */
  maxBuilds = 3;
  updateScale(v: View, now: number) {
    this.frame++; this.builds = 0; this.groundBuilds = 0;
    const raw = Math.min(MAX_SCALE, v.ppm * v.dpr);
    const q = Math.pow(2, Math.round(Math.log2(raw) * 3) / 3);
    if (!this.activeScale) { this.activeScale = q; return; }
    if (q === this.activeScale) { this.pendingScale = 0; return; }
    if (q !== this.pendingScale) { this.pendingScale = q; this.pendingSince = now; }
    else if (now - this.pendingSince > 0.3) { this.activeScale = q; this.pendingScale = 0; }
  }

  private store(key: string, it: Item) {
    this.items.set(key, it); this.total += it.px;
    if (this.total > BUDGET) {
      const arr = [...this.items.entries()].sort((a, b) => a[1].used - b[1].used);
      for (const [k, v] of arr) { if (this.total <= BUDGET * 0.75) break; if (v.used === this.frame) continue; this.items.delete(k); this.total -= v.px; v.canvas.width = v.canvas.height = 0; }
    }
  }

  /** Suelo por baldosas. */
  drawGround(ctx: CanvasRenderingContext2D, v: View, render: (c: CanvasRenderingContext2D, fake: View) => void) {
    const s = this.activeScale, vis = v.visible(2), pre = v.visible(16);
    const inView = (i: number, j: number) => i >= Math.floor(vis.x0 / TILE) && i <= Math.floor(vis.x1 / TILE) && j >= Math.floor(vis.z0 / TILE) && j <= Math.floor(vis.z1 / TILE);
    const order: [number, number][] = [];
    for (let i = Math.floor(pre.x0 / TILE); i <= Math.floor(pre.x1 / TILE); i++) for (let j = Math.floor(pre.z0 / TILE); j <= Math.floor(pre.z1 / TILE); j++) order.push([i, j]);
    order.sort((a, b) => Number(inView(b[0], b[1])) - Number(inView(a[0], a[1]))); // primero lo visible, luego precarga
    for (const [i, j] of order) {
      const key = `g:${i}:${j}:${s}`;
      let it = this.items.get(key);
      const visible = inView(i, j);
      // las baldosas visibles se construyen siempre (si no, se vería un hueco); la precarga, de a una
      if (!it && !visible && this.groundBuilds >= 1) continue;
      if (!it) {
        this.groundBuilds++;
        const x0 = i * TILE, z0 = j * TILE, n = Math.ceil(TILE * s) + 2;
        const c = document.createElement('canvas'); c.width = c.height = n;
        const g = c.getContext('2d')!;
        g.setTransform(s, 0, 0, s, -x0 * s + 1, -z0 * s + 1);
        const fake = Object.create(v) as View;
        (fake as any).visible = () => ({ x0: x0 - 1, x1: x0 + TILE + 1, z0: z0 - 1, z1: z0 + TILE + 1 });
        const prev = T.px; T.px = v.dpr / s; render(g, fake); T.px = prev;
        it = { canvas: c, box: [x0 - 1 / s, z0 - 1 / s, x0 + TILE + 1 / s, z0 + TILE + 1 / s], scale: s, used: this.frame, px: n * n };
        this.store(key, it);
      }
      it.used = this.frame;
      if (!visible) continue;
      const [a, b, c2, d] = it.box;
      ctx.drawImage(it.canvas, a, b, c2 - a + 0.02, d - b + 0.02);
    }
  }

  /** Mide (una vez) el rectángulo que ocupa el dibujo de una entidad. */
  private measure(e: Entity, v: View): Box | null {
    if (this.boxes.has(e)) return this.boxes.get(e)!;
    const S = 4, W = 90, H = 80, x0 = e.x - W / 2, z0 = e.z - 60;
    const c = this.scratch; c.width = W * S; c.height = H * S;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.setTransform(S, 0, 0, S, -x0 * S, -z0 * S);
    const prev = T.px; T.px = 1 / S; e.draw(g, 0, v); T.px = prev;
    const data = g.getImageData(0, 0, c.width, c.height).data;
    let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (data[(y * c.width + x) * 4 + 3] > 0) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    const box: Box | null = maxX < 0 ? null : [x0 + minX / S - 0.6, z0 + minY / S - 0.6, x0 + (maxX + 1) / S + 0.6, z0 + (maxY + 1) / S + 0.6];
    this.boxes.set(e, box);
    return box;
  }

  /** Dibuja una entidad estática desde la caché (la rasteriza si hace falta). */
  drawEntity(ctx: CanvasRenderingContext2D, e: Entity, v: View) {
    if (!this.boxes.has(e) && this.builds >= this.maxBuilds) { e.draw(ctx, 0, v); return; } // sin presupuesto: dibujo directo este fotograma
    if (!this.boxes.has(e)) this.builds++;
    const box = this.measure(e, v); if (!box) return;
    if (!this.ids.has(e)) this.ids.set(e, this.nextId++);
    const s = this.activeScale, key = `e:${this.ids.get(e)}:${s}`;
    let it = this.items.get(key);
    if (!it && this.builds >= this.maxBuilds) { e.draw(ctx, 0, v); return; }
    if (!it) {
      this.builds++;
      const w = Math.ceil((box[2] - box[0]) * s), h = Math.ceil((box[3] - box[1]) * s);
      const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h);
      const g = c.getContext('2d')!;
      g.setTransform(s, 0, 0, s, -box[0] * s, -box[1] * s);
      const prev = T.px; T.px = v.dpr / s; e.draw(g, 0, v); T.px = prev;
      it = { canvas: c, box, scale: s, used: this.frame, px: c.width * c.height };
      this.store(key, it);
    }
    it.used = this.frame;
    ctx.drawImage(it.canvas, box[0], box[1], box[2] - box[0], box[3] - box[1]);
  }

  clear() { for (const it of this.items.values()) it.canvas.width = it.canvas.height = 0; this.items.clear(); this.total = 0; }
}
