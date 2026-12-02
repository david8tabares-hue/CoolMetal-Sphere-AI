/**
 * Capa de luz: resplandores aditivos ('lighter') pre-renderizados. Muy baratos (un drawImage por luz)
 * y dan el aspecto "iluminado" de los juegos actuales a hologramas, farolas, criaturas y pistas.
 */
import type { View } from './View';
import { HEIGHT_K } from './View';

const cache = new Map<string, HTMLCanvasElement>();
export function glowSprite(color: string) {
  let c = cache.get(color);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color + 'cc'); gr.addColorStop(0.25, color + '66'); gr.addColorStop(0.6, color + '1f'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  cache.set(color, c);
  return c;
}

export interface Light { x: number; z: number; h: number; color: string; r: number; pulse?: number; a?: number }

/** Dibuja luces en coordenadas de mundo (con la transformación de mundo ya aplicada). */
export function drawLights(ctx: CanvasRenderingContext2D, v: View, lights: Light[], t: number, strength = 1) {
  const vis = v.visible(6);
  // como máximo 14 luces visibles, las más cercanas al centro de la cámara
  const list = lights.filter(l => l.x > vis.x0 && l.x < vis.x1 && l.z > vis.z0 && l.z < vis.z1)
    .sort((a, b) => (a.x - v.cam.x) ** 2 + (a.z - v.cam.z) ** 2 - ((b.x - v.cam.x) ** 2 + (b.z - v.cam.z) ** 2)).slice(0, 14);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const l of list) {
    const p = l.pulse ? 0.8 + Math.sin(t * 2.2 + l.x) * 0.2 * l.pulse : 1;
    const r = l.r * p, y = l.z - l.h * HEIGHT_K;
    ctx.globalAlpha = Math.min(1, (l.a ?? 0.55) * strength);
    ctx.drawImage(glowSprite(l.color), l.x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
