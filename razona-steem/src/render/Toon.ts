export { HEIGHT_K } from './View';

/** Utilidades de dibujo "caricatura": contornos gruesos, sombras planas, brillos. Coordenadas en metros. */

export const INK = '#2a2536';
export const C = {
  grass: '#84ad5a', grass2: '#77a250', grassDark: '#5e8a40', dirt: '#cdb38a', paved: '#d9d4c7', pavedLine: '#bcb5a3',
  courtRed: '#b8665c', courtBlue: '#5a7fa8', courtLine: '#f2efe6', field: '#6f9e4c',
  wall: '#ece6da', wallShade: '#cfc6b6', roof: '#7d8aa3', roofDark: '#5f6b84', roofOrange: '#c4704a', roofOrangeDark: '#9c5438',
  window: '#2f3b55', glass: '#a9d8e8', trunk: '#6e4f36', leaf: '#4f8a3f', leafLight: '#7aae5a', leafDark: '#3b6e33',
  cyan: '#00E5FF', electric: '#3478FF', ice: '#F0F6FF', alert: '#FF8A34', alpha: '#F2A33A', beta: '#3478FF', omega: '#9B6BFF', nullRed: '#E2324A',
  road: '#5d6170', roadLine: '#e8d77a', fence: '#3e4252', shadow: 'rgba(20,24,35,0.25)',
};

export const DOME_TINT: Record<string, [string, string]> = {
  blue: ['#7fa6cf', '#4f7299'], yellow: ['#e6d199', '#b89d5e'], black: ['#55596a', '#363946'],
  pink: ['#d49aa3', '#a86873'], green: ['#9cc3a0', '#6a9470'], white: ['#eeeef2', '#bfc1cc'],
};

/** Grosor de línea en píxeles de pantalla convertido a metros (se actualiza cada fotograma). */
export const T = { px: 1 / 24, t: 0 };

export function lw(ctx: CanvasRenderingContext2D, pxWidth: number) { ctx.lineWidth = pxWidth * T.px * 0.6; }

export function ink(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient | null, path?: Path2D, width = 3) {
  if (fill) { ctx.fillStyle = fill; path ? ctx.fill(path) : ctx.fill(); }
  ctx.strokeStyle = INK; lw(ctx, width); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path ? ctx.stroke(path) : ctx.stroke();
}

export function shadow(ctx: CanvasRenderingContext2D, x: number, z: number, rx: number, rz: number, alpha = 0.22) {
  ctx.fillStyle = `rgba(20,24,35,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, z, rx, rz, 0, 0, Math.PI * 2); ctx.fill();
}

export function circle(ctx: CanvasRenderingContext2D, x: number, z: number, r: number, fill: string | null, width = 3) {
  ctx.beginPath(); ctx.arc(x, z, r, 0, Math.PI * 2); ink(ctx, fill, undefined, width);
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, z: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, z, w, h, r);
}

/** Brillo (reflejo) estilo caricatura. */
export function gloss(ctx: CanvasRenderingContext2D, x: number, z: number, rx: number, rz: number, alpha = 0.55) {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath(); ctx.ellipse(x, z, rx, rz, -0.5, 0, Math.PI * 2); ctx.fill();
}

/** Texto con contorno (en coordenadas de pantalla). */
export function outlinedText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill = '#fff', align: CanvasTextAlign = 'center') {
  ctx.font = `700 ${size}px "Fredoka", "Baloo 2", "Nunito", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = INK; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

export function hash(i: number) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
