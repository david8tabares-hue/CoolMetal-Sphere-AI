export { HEIGHT_K } from './View';

/** Utilidades de dibujo "caricatura": contornos gruesos, sombras planas, brillos. Coordenadas en metros. */

export const INK = '#29213f';
export const C = {
  grass: '#6ccb4e', grass2: '#5cba42', grassDark: '#3f9a35', dirt: '#f0d39a', paved: '#f1e8d2', pavedLine: '#d8cba8',
  courtRed: '#e5604a', courtBlue: '#3f8be0', courtLine: '#ffffff', field: '#4fb444',
  wall: '#fff6e8', wallShade: '#f2d6ae', roof: '#5f86d6', roofDark: '#3f62b0', roofOrange: '#ef7a43', roofOrangeDark: '#c4552a',
  window: '#28407a', glass: '#bdf0ff', trunk: '#7a4a28', leaf: '#35a845', leafLight: '#86e05f', leafDark: '#24823a',
  cyan: '#00E5FF', electric: '#3478FF', ice: '#F0F6FF', alert: '#FF8A34', alpha: '#F2A33A', beta: '#3478FF', omega: '#9B6BFF', nullRed: '#E2324A',
  road: '#555b78', roadLine: '#ffe27a', fence: '#3a3d5c', shadow: 'rgba(30,40,90,0.22)',
};

export const DOME_TINT: Record<string, [string, string]> = {
  blue: ['#5fb0ff', '#2f78d8'], yellow: ['#ffd765', '#eaa52c'], black: ['#4e5370', '#2c2f48'],
  pink: ['#ff8fae', '#de567c'], green: ['#67de93', '#2fae62'], white: ['#ffffff', '#c9cfe6'],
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
  ctx.fillStyle = `rgba(30,40,90,${alpha})`;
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
