/**
 * LUMI — guía holográfica que acompaña al jugador.
 *  - Va DELANTE señalando el camino hacia el objetivo cuando está lejos (con estela de luz).
 *  - Muestra globos cortos con la tarea actual cada vez que cambia.
 *  - Reacciona: saluda al empezar, celebra las pistas, se asusta con las criaturas,
 *    avisa cuando un personaje quiere hablar y comenta lo que dicen.
 *  - Con H (o tocándola / botón «Lumi») explica paso a paso qué hacer.
 */
import type { View } from '../render/View';
import { HEIGHT_K as K } from '../render/Toon';

export type LumiMood = 'idle' | 'hello' | 'happy' | 'alert' | 'point' | 'sad';
type V2 = { x: number; z: number };

export class Lumi {
  x = 0; z = 0; h = 3.8;
  mood: LumiMood = 'idle';
  private moodT = 0;
  private t = 0;
  bubble: { text: string; t: number; dur: number } | null = null;
  private lastBubble = '';
  pointAng = 0;
  /** Punto que Lumi señala (personaje con novedades, etc.) durante un rato. */
  private focus: { x: number; z: number; until: number } | null = null;
  leading = false;
  trail: { x: number; z: number; life: number }[] = [];

  setMood(m: LumiMood, dur = 1.6) { this.mood = m; this.moodT = dur; }
  say(text: string, dur = 0) {
    if (!text) return;
    this.bubble = { text, t: 0, dur: dur || Math.max(3.2, Math.min(7, text.length * 0.075)) };
    this.lastBubble = text;
  }
  /** Igual que say() pero no repite el último globo. */
  sayOnce(text: string, dur = 0) { if (text !== this.lastBubble) this.say(text, dur); }
  lookAt(p: V2, secs = 3) { this.focus = { x: p.x, z: p.z, until: this.t + secs }; }

  update(dt: number, player: { x: number; z: number; y: number; facing: number }, target: V2 | null, talking: boolean, reduceMotion: boolean) {
    this.t += dt;
    this.moodT -= dt; if (this.moodT <= 0 && this.mood !== 'idle') this.mood = 'idle';
    if (this.bubble) { this.bubble.t += dt; if (this.bubble.t > this.bubble.dur) this.bubble = null; }
    if (this.focus && this.t > this.focus.until) this.focus = null;

    const side = Math.sin(player.facing) >= 0 ? -1 : 1;
    let tx = player.x + side * 1.1, tz = player.z - 0.4, th = 3.8;
    const td = target ? Math.hypot(target.x - player.x, target.z - player.z) : 0;
    this.leading = false;
    const look = this.focus ?? (target && td > 6 ? target : null);
    if (look) this.pointAng = Math.atan2(look.z - player.z, look.x - player.x);

    if (this.mood === 'hello' && !reduceMotion) {
      // vuelo en espiral alrededor del jugador (saludo)
      const a = this.t * 5, r = 1.3 + Math.sin(this.t * 2) * 0.3;
      tx = player.x + Math.cos(a) * r; tz = player.z + Math.sin(a) * r * 0.6 - 0.3; th = 3.6 + Math.sin(this.t * 7) * 0.4;
    } else if (this.mood === 'happy' && !reduceMotion) {
      // voltereta de alegría encima del jugador
      const a = this.t * 9;
      tx = player.x + Math.cos(a) * 0.9; tz = player.z - 0.3; th = 4.3 + Math.sin(a) * 0.9;
    } else if (this.mood === 'sad') {
      th = 3.1; tx = player.x + side * 0.8;
    } else if (this.focus) {
      // se acerca un poco hacia lo que señala
      const a = Math.atan2(this.focus.z - player.z, this.focus.x - player.x);
      tx = player.x + Math.cos(a) * 2.2; tz = player.z + Math.sin(a) * 2.2 - 0.3; th = 4.1;
    } else if (target && td > 8 && !talking) {
      // va delante marcando el camino
      const a = Math.atan2(target.z - player.z, target.x - player.x);
      const lead = Math.min(3.2, td - 2);
      tx = player.x + Math.cos(a) * lead + Math.cos(a + Math.PI / 2) * Math.sin(this.t * 2.2) * 0.35;
      tz = player.z + Math.sin(a) * lead - 0.2 + Math.sin(a + Math.PI / 2) * Math.sin(this.t * 2.2) * 0.35;
      th = 4.2; this.leading = true;
    }
    const k = 1 - Math.exp(-(this.mood === 'hello' || this.mood === 'happy' ? 8 : 3.5) * dt);
    this.x += (tx - this.x) * k; this.z += (tz - this.z) * k;
    this.h += (th + Math.sin(this.t * 1.6) * 0.15 + player.y - this.h) * k;
    // estela de luz cuando guía
    if ((this.leading || this.mood === 'hello' || this.mood === 'happy') && !reduceMotion) {
      if (this.trail.length < 40) this.trail.push({ x: this.x, z: this.z - this.h * K, life: 0 });
    }
    for (const p of this.trail) p.life += dt;
    this.trail = this.trail.filter(p => p.life < 0.7);
  }

  /** Estela (en mundo, antes de las entidades). */
  drawTrail(ctx: CanvasRenderingContext2D) {
    for (const p of this.trail) {
      const k = p.life / 0.7;
      ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = k < 0.3 ? '#ffffff' : '#7ff3ff';
      ctx.beginPath(); ctx.arc(p.x, p.z, 0.16 * (1 - k) + 0.03, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** Globo de diálogo en pantalla sobre Lumi. */
  drawBubble(ctx: CanvasRenderingContext2D, v: View) {
    const b = this.bubble; if (!b) return;
    const s = v.toScreen(this.x, this.z, this.h + 1.3);
    const a = Math.min(1, b.t * 5, (b.dur - b.t) * 3);
    const pop = b.t < 0.18 ? 0.8 + (b.t / 0.18) * 0.2 : 1;
    ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.font = '600 13px "Inter", system-ui, sans-serif';
    const maxW = Math.min(260, v.W * 0.6);
    const words = b.text.split(' '); const lines: string[] = []; let cur = '';
    for (const w of words) { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; }
    if (cur) lines.push(cur);
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 24, hh = lines.length * 17 + 30;
    let x = Math.max(w / 2 + 8, Math.min(v.W - w / 2 - 8, s.x)), y = Math.max(hh + 8, s.y - 8);
    ctx.translate(x, y); ctx.scale(pop, pop);
    ctx.fillStyle = 'rgba(240,252,255,0.97)'; ctx.strokeStyle = '#00b8d4'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -hh, w, hh, 12); ctx.fill(); ctx.stroke();
    const tailX = Math.max(-w / 2 + 14, Math.min(w / 2 - 14, s.x - x));
    ctx.beginPath(); ctx.moveTo(tailX - 7, -1); ctx.lineTo(tailX, 9); ctx.lineTo(tailX + 7, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0095ad'; ctx.font = '800 10px "Inter", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('LUMI', -w / 2 + 12, -hh + 7);
    ctx.fillStyle = '#10202a'; ctx.font = '600 13px "Inter", system-ui, sans-serif';
    lines.forEach((l, i) => ctx.fillText(l, -w / 2 + 12, -hh + 21 + i * 17));
    ctx.restore();
  }
}
