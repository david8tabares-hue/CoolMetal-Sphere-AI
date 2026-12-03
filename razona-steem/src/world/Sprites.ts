/** Dibujos caricatura: evidencias, IRIS, anomalía NULL, NPCs y efectos. Coordenadas en metros. */
import { C, HEIGHT_K as K, INK, circle, gloss, hash, ink, lw, shadow } from '../render/Toon';

/** Evidencia en (x, z) con escala s (1 = tamaño en el mundo). */
export function drawEvidence(ctx: CanvasRenderingContext2D, kind: string, x: number, z: number, s: number, t: number, rot = 0) {
  ctx.save(); ctx.translate(x, z); ctx.rotate(rot); ctx.scale(s, s);
  switch (kind) {
    case 'sickle': {
      ctx.strokeStyle = INK; lw(ctx, 9 / s); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0.1, 0.55, Math.PI * 1.1, Math.PI * 1.95); ctx.stroke();
      ctx.strokeStyle = '#a8713f'; lw(ctx, 5.5 / s); ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 1.2 + i * 0.15, px = Math.cos(a) * 0.5, pz = 0.1 + Math.sin(a) * 0.5;
        ctx.save(); ctx.translate(px, pz); ctx.rotate(a + Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(-0.1, 0); ctx.lineTo(0.1, 0); ctx.lineTo(0.06, 0.13); ctx.lineTo(-0.07, 0.12); ctx.closePath(); ink(ctx, '#b9ae9e', undefined, 2 / s);
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-0.08, 0.01, 0.16, 0.03);
        ctx.restore();
      }
      break;
    }
    case 'jar': {
      ctx.beginPath(); ctx.moveTo(-0.18, -0.75); ctx.quadraticCurveTo(-0.2, -0.6, -0.38, -0.45); ctx.quadraticCurveTo(-0.55, -0.15, -0.36, 0.05); ctx.lineTo(0.36, 0.05); ctx.quadraticCurveTo(0.55, -0.15, 0.38, -0.45); ctx.quadraticCurveTo(0.2, -0.6, 0.18, -0.75); ctx.closePath();
      ink(ctx, '#d9824a', undefined, 3 / s);
      ctx.strokeStyle = '#7a3e1d'; lw(ctx, 3 / s); ctx.beginPath(); ctx.moveTo(-0.47, -0.3); ctx.quadraticCurveTo(0, -0.22, 0.47, -0.3); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -0.75, 0.2, 0.06, 0, 0, Math.PI * 2); ink(ctx, '#3a2414', undefined, 2 / s);
      gloss(ctx, -0.22, -0.4, 0.07, 0.18, 0.5);
      for (let i = 0; i < 9; i++) { ctx.fillStyle = '#4a2a14'; ctx.beginPath(); ctx.ellipse(0.45 + hash(i) * 0.4, 0.02 - hash(i + 9) * 0.12, 0.04, 0.025, hash(i) * 3, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'postholes': {
      for (let h = 0; h < 9; h++) {
        const cx = ((h % 3) - 1) * 2.4, cz = (Math.floor(h / 3) - 1) * 2.4;
        ctx.strokeStyle = C.alpha; lw(ctx, 2 / s); ctx.setLineDash([0.15, 0.12]); ctx.beginPath(); ctx.ellipse(cx, cz, 0.9, 0.75, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ctx.fillStyle = '#5a3a24'; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 0.9, cz + Math.sin(a) * 0.75, 0.1, 0.07, 0, 0, Math.PI * 2); ctx.fill(); }
      }
      // estaca con etiqueta
      ctx.beginPath(); ctx.rect(-0.05, -1.2, 0.1, 1.2); ink(ctx, '#a8713f', undefined, 2 / s);
      ctx.beginPath(); ctx.roundRect(-0.35, -1.45, 0.7, 0.35, 0.06); ink(ctx, C.alpha, undefined, 2 / s);
      ctx.fillStyle = INK; ctx.font = `700 0.22px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('E3', 0, -1.27);
      break;
    }
    case 'pollen': {
      const cols = ['#6b4a2a', '#8a6a3a', '#5a7a3a', '#a89a4a', '#d8c05a'];
      ctx.beginPath(); ctx.roundRect(-0.2, -1.05, 0.4, 1.05, 0.12); ink(ctx, '#e8f6ff', undefined, 3 / s);
      cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-0.15, -0.2 - i * 0.18, 0.3, 0.17); });
      gloss(ctx, -0.1, -0.7, 0.04, 0.2, 0.7);
      ctx.fillStyle = '#ffe36b'; for (let i = 0; i < 5; i++) { const a = t * 1.5 + i * 1.3; ctx.beginPath(); ctx.arc(Math.cos(a) * 0.45, -0.6 + Math.sin(a * 1.3) * 0.3, 0.04, 0, Math.PI * 2); ctx.fill(); }
      break;
    }
    case 'points': {
      for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-0.5 + i * 0.28, -0.05 - (i % 2) * 0.12); ctx.rotate(-0.4); ctx.beginPath(); ctx.moveTo(0, -0.22); ctx.lineTo(0.08, 0.05); ctx.lineTo(0, 0.12); ctx.lineTo(-0.08, 0.05); ctx.closePath(); ink(ctx, '#9e958a', undefined, 2 / s); ctx.restore(); }
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; circle(ctx, 0.45 + Math.cos(a) * 0.3, Math.sin(a) * 0.2, 0.09, '#8a8a99', 2 / s); }
      const f = Math.sin(t * 10) * 0.04;
      ctx.beginPath(); ctx.moveTo(0.3, 0); ctx.quadraticCurveTo(0.35, -0.3, 0.45, -0.45 - f); ctx.quadraticCurveTo(0.55, -0.3, 0.6, 0); ctx.closePath(); ink(ctx, '#ff9a3c', undefined, 2 / s);
      ctx.fillStyle = '#ffe36b'; ctx.beginPath(); ctx.moveTo(0.38, 0); ctx.quadraticCurveTo(0.45, -0.22 - f, 0.52, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'bones': {
      const bone = (bx: number, bz: number, a: number, L: number) => { ctx.save(); ctx.translate(bx, bz); ctx.rotate(a); ctx.beginPath(); ctx.roundRect(-L / 2, -0.04, L, 0.08, 0.04); ctx.arc(-L / 2, -0.05, 0.06, 0, Math.PI * 2); ctx.arc(-L / 2, 0.05, 0.06, 0, Math.PI * 2); ctx.arc(L / 2, -0.05, 0.06, 0, Math.PI * 2); ctx.arc(L / 2, 0.05, 0.06, 0, Math.PI * 2); ink(ctx, '#fff3d6', undefined, 2 / s); ctx.restore(); };
      bone(-0.3, -0.05, 0.3, 0.45); bone(0.1, 0.05, -0.5, 0.4); bone(0.0, -0.25, 1.2, 0.3);
      ctx.beginPath(); ctx.ellipse(0.4, -0.15, 0.17, 0.12, 0.2, 0, Math.PI * 2); ink(ctx, '#fff3d6', undefined, 2 / s);
      ctx.strokeStyle = INK; lw(ctx, 2 / s); ctx.beginPath(); ctx.moveTo(0.45, -0.25); ctx.quadraticCurveTo(0.55, -0.55, 0.75, -0.6); ctx.moveTo(0.58, -0.45); ctx.lineTo(0.68, -0.38); ctx.stroke();
      // espina de pescado
      ctx.beginPath(); ctx.moveTo(-0.6, 0.2); ctx.lineTo(-0.2, 0.2); for (let i = 0; i < 4; i++) { ctx.moveTo(-0.55 + i * 0.1, 0.12); ctx.lineTo(-0.5 + i * 0.1, 0.28); } ctx.stroke();
      break;
    }
    case 'document': {
      ctx.beginPath(); ctx.moveTo(-0.4, 0); ctx.lineTo(0.4, 0); ctx.lineTo(0.3, -0.7 * K * 2); ctx.lineTo(-0.3, -0.7 * K * 2); ctx.closePath(); ink(ctx, '#4b4570', undefined, 3 / s);
      const jit = Math.sin(t * 13) > 0.85 ? 0.06 : 0;
      ctx.save(); ctx.translate(jit, -1.75 + Math.sin(t * 2) * 0.05);
      ctx.beginPath(); ctx.roundRect(-0.6, -0.8, 1.2, 1.5, 0.12); ink(ctx, 'rgba(255,235,240,0.95)', undefined, 3 / s);
      ctx.fillStyle = C.nullRed; ctx.font = `800 0.2px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('ARCH-7', 0, -0.55);
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i === 2 || i === 4 ? C.nullRed : '#8f8aa8'; ctx.fillRect(-0.45, -0.35 + i * 0.17, 0.4 + hash(i) * 0.5, 0.07); }
      ctx.strokeStyle = C.nullRed; lw(ctx, 3 / s); ctx.beginPath(); ctx.moveTo(-0.55, 0.55); ctx.lineTo(0.55, -0.7); ctx.stroke();
      ctx.restore();
      break;
    }
  }
  ctx.restore();
}

/** Cuadro de excavación bajo cada evidencia. */
export function digSquare(ctx: CanvasRenderingContext2D, x: number, z: number, size: number, color: string) {
  ctx.fillStyle = color + '2a'; ctx.strokeStyle = color; lw(ctx, 2.5); ctx.setLineDash([0.4, 0.25]);
  ctx.beginPath(); ctx.rect(x - size / 2, z - size / 2 * 0.8, size, size * 0.8); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
}

/** Flecha rebotante "!" sobre objetos investigables. */
export function marker(ctx: CanvasRenderingContext2D, x: number, z: number, t: number, color: string, h = 2.6) {
  const y = z - (h + Math.abs(Math.sin(t * 3)) * 0.35) * K;
  ctx.beginPath(); ctx.moveTo(x - 0.45, y - 0.9); ctx.lineTo(x + 0.45, y - 0.9); ctx.lineTo(x, y); ctx.closePath(); ink(ctx, color, undefined, 2.5);
  ctx.fillStyle = INK; ctx.fillRect(x - 0.06, y - 0.8, 0.12, 0.38); ctx.beginPath(); ctx.arc(x, y - 0.3, 0.07, 0, Math.PI * 2); ctx.fill();
}

/** IRIS: orbe holográfico con carita y anillos. */
export function drawIris(ctx: CanvasRenderingContext2D, x: number, z: number, t: number, talking: boolean, lookX = 0, mood: string = 'idle', pointAng: number | null = null) {
  shadow(ctx, x, z + 2.4 * K + 0.6, 0.35, 0.15, 0.15);
  const col = mood === 'alert' ? '#ff5a7a' : C.cyan;
  const g = ctx.createRadialGradient(x, z, 0.05, x, z, 0.9);
  g.addColorStop(0, mood === 'alert' ? 'rgba(255,90,122,0.45)' : mood === 'happy' ? 'rgba(255,230,120,0.5)' : 'rgba(0,229,255,0.45)'); g.addColorStop(1, 'rgba(0,229,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, z, mood === 'happy' ? 1.15 : 0.9, 0, Math.PI * 2); ctx.fill();
  // flecha que señala el camino
  if (pointAng !== null) {
    const r = 0.85 + Math.sin(t * 6) * 0.08;
    ctx.save(); ctx.translate(x + Math.cos(pointAng) * r, z + Math.sin(pointAng) * r * 0.8); ctx.rotate(pointAng);
    ctx.fillStyle = '#FF8A34'; ctx.strokeStyle = INK; lw(ctx, 1.5);
    ctx.beginPath(); ctx.moveTo(0.28, 0); ctx.lineTo(-0.1, -0.2); ctx.lineTo(-0.02, 0); ctx.lineTo(-0.1, 0.2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = C.electric; lw(ctx, 2.5); ctx.beginPath(); ctx.ellipse(x, z, 0.62, 0.2, Math.sin(t * (mood === 'happy' || mood === 'hello' ? 4 : 1)) * 0.4, 0, Math.PI * 2); ctx.stroke();
  const pulse = talking ? Math.abs(Math.sin(t * 14)) * 0.05 : Math.sin(t * 2) * 0.02;
  const sq = mood === 'happy' || mood === 'giggle' || mood === 'trick' ? Math.sin(t * (mood === 'giggle' ? 30 : 12)) * (mood === 'giggle' ? 0.09 : 0.05) : mood === 'alert' ? (Math.random() - 0.5) * 0.04 : 0;
  ctx.save(); ctx.translate(x, z); ctx.scale(1 + sq, 1 - sq); ctx.translate(-x, -z);
  circle(ctx, x, z, 0.38 + pulse, mood === 'alert' ? '#ffd0d8' : '#bff6ff', 3);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, z, 0.3 + pulse, 0, Math.PI * 2); ctx.fill();
  const blink = Math.sin(t * 1.3) > 0.97 ? 0.2 : 1;
  ctx.fillStyle = INK; ctx.strokeStyle = INK;
  const ex = (dx: number) => x + dx + lookX * 0.08;
  if (mood === 'happy' || mood === 'hello' || mood === 'trick' || mood === 'highfive' || mood === 'giggle') {
    lw(ctx, 2.2); ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(ex(-0.1), z + 0.01, 0.05, Math.PI * 1.1, Math.PI * 1.9); ctx.moveTo(ex(0.1) + 0.05, z + 0.01); ctx.arc(ex(0.1), z + 0.01, 0.05, Math.PI * 1.9, Math.PI * 1.1, true); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + lookX * 0.08, z + 0.09, 0.07, 0, Math.PI); ctx.fill();
  } else if (mood === 'sad') {
    ctx.beginPath(); ctx.ellipse(ex(-0.1), z, 0.045, 0.06, 0, 0, Math.PI * 2); ctx.ellipse(ex(0.1), z, 0.045, 0.06, 0, 0, Math.PI * 2); ctx.fill();
    lw(ctx, 1.8); ctx.beginPath(); ctx.arc(x, z + 0.17, 0.06, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else {
    const big = mood === 'alert' ? 1.25 : 1;
    ctx.beginPath(); ctx.ellipse(ex(-0.1), z - 0.02, 0.05 * big, 0.08 * blink * big, 0, 0, Math.PI * 2); ctx.ellipse(ex(0.1), z - 0.02, 0.05 * big, 0.08 * blink * big, 0, 0, Math.PI * 2); ctx.fill();
    if (talking) { ctx.beginPath(); ctx.ellipse(x + lookX * 0.08, z + 0.13, 0.06, 0.03 + pulse, 0, 0, Math.PI * 2); ctx.fill(); }
    else if (mood === 'alert') { ctx.beginPath(); ctx.ellipse(x, z + 0.14, 0.04, 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
  gloss(ctx, x - 0.15, z - 0.17, 0.08, 0.05, 0.8);
  ctx.strokeStyle = C.ice; lw(ctx, 2); ctx.beginPath(); ctx.ellipse(x, z, 0.55, 0.16, -Math.sin(t * 0.8) * 0.6 + 0.4, Math.PI * 0.1, Math.PI * 1.1); ctx.stroke();
  if (mood === 'giggle') { ctx.fillStyle = 'rgba(255,120,150,.55)'; ctx.beginPath(); ctx.ellipse(x - 0.2, z + 0.08, 0.07, 0.04, 0, 0, Math.PI * 2); ctx.ellipse(x + 0.2, z + 0.08, 0.07, 0.04, 0, 0, Math.PI * 2); ctx.fill(); }
  if (mood === 'happy' || mood === 'trick') for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.57; ctx.fillStyle = '#ffe14d'; ctx.font = '900 0.4px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✦', x + Math.cos(a) * 0.95, z + Math.sin(a) * 0.6); }
  if (mood === 'alert') { ctx.fillStyle = '#ff2d55'; ctx.font = '900 0.6px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + 0.55, z - 0.45); }
}

/** Anomalía NULL: fragmentos rojos y negros con distorsión moderada. */
export function drawAnomaly(ctx: CanvasRenderingContext2D, x: number, z: number, t: number, calm: boolean, reduce: boolean) {
  const r = 2.2;
  ctx.fillStyle = 'rgba(226,50,74,0.13)'; ctx.beginPath(); ctx.ellipse(x, z, r, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = C.nullRed; lw(ctx, 3); ctx.setLineDash([0.6, 0.4]); ctx.lineDashOffset = t; ctx.beginPath(); ctx.ellipse(x, z, r, r * 0.75, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.39 + t * (calm ? 0.1 : 0.5), rr = 0.6 + hash(i) * 1.8, hh = 0.8 + hash(i + 5) * 4;
    const jit = !calm && !reduce && Math.sin(t * 13 + i * 7) > 0.92 ? 0.35 : 0;
    const px = x + Math.cos(a) * rr + jit, pz = z + Math.sin(a) * rr * 0.6 - hh * K + Math.sin(t * 1.5 + i) * 0.1;
    ctx.save(); ctx.translate(px, pz); ctx.rotate(t * 0.6 + i);
    ctx.beginPath(); ctx.rect(-0.2, -0.12, 0.3 + hash(i) * 0.5, 0.24); ink(ctx, i % 3 ? C.nullRed : '#2b2a44', undefined, 2);
    ctx.restore();
  }
}

/** Personaje no jugable (holográfico) de la reconstrucción. */
export function drawNpc(ctx: CanvasRenderingContext2D, x: number, z: number, t: number, kind: string, color: string, facing = 1) {
  const bob = Math.abs(Math.sin(t * 4)) * 0.05;
  shadow(ctx, x, z, 0.4, 0.18, 0.15);
  ctx.save(); ctx.translate(x, z - bob); ctx.scale(facing, 1);
  if (kind === 'grind') ctx.rotate(Math.sin(t * 3) * 0.15);
  ctx.beginPath(); ctx.moveTo(-0.32, 0); ctx.lineTo(0.32, 0); ctx.lineTo(0.22, -1.1); ctx.lineTo(-0.22, -1.1); ctx.closePath(); ink(ctx, color, undefined, 2.5);
  circle(ctx, 0, -1.4, 0.32, '#ffe9d6', 2.5);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0.12, -1.42, 0.04, 0, Math.PI * 2); ctx.fill();
  if (kind === 'carry') { ctx.beginPath(); ctx.ellipse(0, -1.95, 0.32, 0.25, 0, 0, Math.PI * 2); ink(ctx, '#d9824a', undefined, 2.5); }
  if (kind === 'hunt') { ctx.strokeStyle = INK; lw(ctx, 3); ctx.beginPath(); ctx.moveTo(0.4, 0.1); ctx.lineTo(0.55, -2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0.48, -2.1); ctx.lineTo(0.62, -1.8); ctx.lineTo(0.48, -1.85); ctx.closePath(); ink(ctx, '#9e958a', undefined, 2); }
  if (kind === 'herd') { ctx.beginPath(); ctx.ellipse(0.9, -0.35, 0.4, 0.28, 0, 0, Math.PI * 2); ink(ctx, '#ffffff', undefined, 2.5); circle(ctx, 1.25, -0.5, 0.15, '#ffffff', 2); }
  ctx.restore();
}

/** Onda del escáner. */
export function drawScanRing(ctx: CanvasRenderingContext2D, x: number, z: number, r: number, alpha: number, color: string) {
  ctx.strokeStyle = color; ctx.globalAlpha = Math.max(0, alpha);
  lw(ctx, 5); ctx.beginPath(); ctx.ellipse(x, z, r, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
  lw(ctx, 2); ctx.beginPath(); ctx.ellipse(x, z, r * 0.85, r * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}
