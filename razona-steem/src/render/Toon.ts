export { HEIGHT_K } from './View';

/** Utilidades de dibujo "caricatura": contornos gruesos, sombras planas, brillos. Coordenadas en metros. */

export const INK = '#231d3a';
export const C = {
  grass: '#7fd15b', grass2: '#6cc04c', grassDark: '#55a63d', dirt: '#e9c98f', paved: '#ece6d6', pavedLine: '#cfc6ad',
  courtRed: '#e0705e', courtBlue: '#5d93dc', courtLine: '#fffaf0', field: '#5fbf4a',
  wall: '#fff4e2', wallShade: '#efd9b8', roof: '#8aa2d6', roofDark: '#6c84bd', roofOrange: '#f08a4b', roofOrangeDark: '#cf6a33',
  window: '#3b4f86', glass: '#9fe8ff', trunk: '#9a6234', leaf: '#3fae4f', leafLight: '#76d86a', leafDark: '#2b8a3e',
  cyan: '#00E5FF', electric: '#3478FF', ice: '#F0F6FF', alert: '#FF8A34', alpha: '#F2A33A', beta: '#3478FF', omega: '#9B6BFF', nullRed: '#E2324A',
  road: '#6f6a86', roadLine: '#f5e27a', fence: '#4b4570', shadow: 'rgba(35,29,58,0.22)',
};

export const DOME_TINT: Record<string, [string, string]> = {
  blue: ['#6fb0ff', '#4d8be0'], yellow: ['#ffe08a', '#f2c14e'], black: ['#5a5878', '#3f3d5c'],
  pink: ['#ff9fb6', '#ea7895'], green: ['#8fe0a0', '#5fc27a'], white: ['#f7f6ff', '#d9d6f0'],
};

/** Grosor de línea en píxeles de pantalla convertido a metros (se actualiza cada fotograma). */
export const T = { px: 1 / 24, t: 0 };

export function lw(ctx: CanvasRenderingContext2D, pxWidth: number) { ctx.lineWidth = pxWidth * T.px; }

export function ink(ctx: CanvasRenderingContext2D, fill: string | CanvasGradient | null, path?: Path2D, width = 3) {
  if (fill) { ctx.fillStyle = fill; path ? ctx.fill(path) : ctx.fill(); }
  ctx.strokeStyle = INK; lw(ctx, width); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path ? ctx.stroke(path) : ctx.stroke();
}

export function shadow(ctx: CanvasRenderingContext2D, x: number, z: number, rx: number, rz: number, alpha = 0.22) {
  ctx.fillStyle = `rgba(35,29,58,${alpha})`;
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
