/**
 * Rendering Engine 2D — Canvas 2D con cámara cenital en perspectiva 3/4 (estilo caricatura).
 * Unidades del mundo: metros. x → este, z → sur. La altura (h) se dibuja desplazando hacia arriba (−z·K).
 */
import type { GfxProfile } from '../systems/Settings';

export const HEIGHT_K = 0.62; // cuánto "sube" en pantalla 1 m de altura
export const BASE_PPM = 16;   // píxeles por metro con zoom 1

export const PROFILES: Record<GfxProfile, { dpr: number; shadows: boolean; particles: boolean; details: boolean; dynamicRes: boolean }> = {
  performance: { dpr: 1, shadows: false, particles: false, details: false, dynamicRes: true },
  balanced: { dpr: 1.5, shadows: true, particles: true, details: true, dynamicRes: true },
  cinematic: { dpr: 2, shadows: true, particles: true, details: true, dynamicRes: false },
};

export function recommendProfile(): { profile: GfxProfile; reason: string } {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as any).deviceMemory as number | undefined;
  if (mobile || cores <= 2 || (mem && mem <= 2)) return { profile: 'performance', reason: `${mobile ? 'móvil' : cores + ' núcleos'}` };
  if (cores >= 8 && devicePixelRatio >= 2) return { profile: 'cinematic', reason: `${cores} núcleos · pantalla HiDPI` };
  return { profile: 'balanced', reason: `${cores} núcleos` };
}

export type Tint = 'day' | 'sunset' | 'night' | 'holo';

export class View {
  ctx: CanvasRenderingContext2D;
  W = 1; H = 1; dpr = 1;
  cam = { x: 0, z: 0, zoom: 1.5 };
  profile: GfxProfile;
  scale = 1; // resolución dinámica
  tint: Tint = 'day';
  shake = 0;
  drawn = 0; // entidades dibujadas en el último fotograma (para el monitor)

  constructor(public canvas: HTMLCanvasElement, profile: GfxProfile) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.profile = profile;
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  get P() { return PROFILES[this.profile]; }
  get ppm() { return BASE_PPM * this.cam.zoom * Math.min(1.25, Math.max(0.7, this.H / 760)); }

  applyProfile(p: GfxProfile) { this.profile = p; this.scale = 1; this.resize(); }

  resize() {
    this.W = window.innerWidth; this.H = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.P.dpr) * this.scale;
    this.canvas.width = Math.round(this.W * this.dpr);
    this.canvas.height = Math.round(this.H * this.dpr);
  }

  adaptResolution(avgMs: number) {
    if (!this.P.dynamicRes) return;
    let s = this.scale;
    if (avgMs > 24 && s > 0.6) s -= 0.1; else if (avgMs < 12 && s < 1) s += 0.05;
    s = Math.round(s * 100) / 100;
    if (s !== this.scale) { this.scale = s; this.resize(); }
  }

  /** Transformación mundo → pantalla (en unidades de mundo, para Path2D). */
  worldTransform() {
    const k = this.ppm * this.dpr;
    let sx = 0, sy = 0;
    if (this.shake > 0) { sx = (Math.random() - 0.5) * this.shake * 10; sy = (Math.random() - 0.5) * this.shake * 10; }
    this.ctx.setTransform(k, 0, 0, k, (this.W / 2 - this.cam.x * this.ppm + sx) * this.dpr, (this.H / 2 - this.cam.z * this.ppm + sy) * this.dpr);
  }
  screenTransform() { this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); }

  toScreen(x: number, z: number, h = 0) {
    return { x: (x - this.cam.x) * this.ppm + this.W / 2, y: (z - h * HEIGHT_K - this.cam.z) * this.ppm + this.H / 2 };
  }
  toWorld(sx: number, sy: number) {
    return { x: (sx - this.W / 2) / this.ppm + this.cam.x, z: (sy - this.H / 2) / this.ppm + this.cam.z };
  }
  /** Rectángulo visible del mundo (con margen) para descartar lo que no se ve. */
  visible(margin = 8) {
    const hw = this.W / 2 / this.ppm + margin, hh = this.H / 2 / this.ppm + margin;
    return { x0: this.cam.x - hw, x1: this.cam.x + hw, z0: this.cam.z - hh, z1: this.cam.z + hh + 10 };
  }

  clear(color: string) {
    this.screenTransform();
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.W, this.H);
  }

  /** Filtro de ambiente (atardecer en el menú, noche/holograma en el mapa). */
  overlay() {
    const c = this.ctx; this.screenTransform();
    if (this.tint === 'sunset') {
      const g = c.createLinearGradient(0, 0, 0, this.H);
      g.addColorStop(0, 'rgba(255,120,60,0.30)'); g.addColorStop(1, 'rgba(60,20,80,0.35)');
      c.fillStyle = g; c.fillRect(0, 0, this.W, this.H);
    } else if (this.tint === 'night' || this.tint === 'holo') {
      c.fillStyle = this.tint === 'holo' ? 'rgba(8,20,45,0.55)' : 'rgba(10,14,30,0.5)'; c.fillRect(0, 0, this.W, this.H);
    }
    // viñeta suave
    const v = c.createRadialGradient(this.W / 2, this.H / 2, Math.min(this.W, this.H) * 0.45, this.W / 2, this.H / 2, Math.max(this.W, this.H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,8,30,0.28)');
    c.fillStyle = v; c.fillRect(0, 0, this.W, this.H);
  }
}
