/**
 * Prólogo narrado (3 escenas, a ritmo del jugador): quién eres, qué pasó y qué debes hacer.
 * La cámara recorre el colegio real mientras se cuenta la historia.
 */
import type { Game } from '../core/Game';
import { HUB, toWorld } from '../world/CampusLayout';
import { i18n } from '../systems/I18n';
import { h } from '../ui/dom';

interface Beat { x: number; z: number; zoom: number; title: { es: string; en: string }; text: { es: string; en: string } }

export class Prologue {
  private i = -1;
  private el: HTMLElement;
  private beats: Beat[];
  private keyH: (e: KeyboardEvent) => void;

  constructor(private g: Game, private done: () => void) {
    const hub = toWorld(HUB.cx, HUB.cy), a = g.mission!.anomalyPos, p = g.player.pos;
    this.beats = [
      { x: hub.x, z: hub.z - 4, zoom: 1.25,
        title: { es: 'Año 2045', en: 'Year 2045' },
        text: { es: 'En el Colegio Educar 2000 funciona HISTORY PROTOCOL: una inteligencia artificial que reconstruye el pasado a partir de evidencias reales.', en: 'At Colegio Educar 2000 runs HISTORY PROTOCOL: an AI that rebuilds the past from real evidence.' } },
      { x: a.x, z: a.z - 2, zoom: 1.35,
        title: { es: 'Esta mañana', en: 'This morning' },
        text: { es: 'Un virus llamado NULL alteró la reconstrucción de una aldea de hace miles de años. Ahora el archivo dice algo falso: que allí existió un gran imperio.', en: 'A virus called NULL altered the reconstruction of a village from thousands of years ago. Now the archive says something false: that a great empire stood there.' } },
      { x: p.x, z: p.z - 1.2, zoom: 2.6,
        title: { es: 'Tu misión', en: 'Your mission' },
        text: { es: 'Eres investigador de RAZONA STEEM. Con Lumi y tu escáner, encuentra las pistas y demuestra qué pasó de verdad.', en: 'You are a RAZONA STEEM investigator. With Lumi and your scanner, find the clues and prove what really happened.' } },
    ];
    this.el = h('div', { class: 'prologue' });
    document.getElementById('ui')!.appendChild(this.el);
    document.body.classList.add('cine');
    this.keyH = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.next(); } if (e.key === 'Escape') { e.preventDefault(); this.finish(); } };
    window.addEventListener('keydown', this.keyH, true);
    this.next();
  }

  private next() {
    this.i++;
    if (this.i >= this.beats.length) { this.finish(); return; }
    const b = this.beats[this.i], es = i18n.lang === 'es', last = this.i === this.beats.length - 1;
    this.el.innerHTML = '';
    this.el.append(h('div', { class: 'pr-card' },
      h('div', { class: 'pr-dots' }, ...this.beats.map((_, k) => h('i', { class: k <= this.i ? 'on' : '' }))),
      h('div', { class: 'pr-title' }, b.title[i18n.lang]),
      h('p', { class: 'pr-text' }, b.text[i18n.lang]),
      h('div', { class: 'pr-actions' },
        h('button', { class: 'btn ghost', on: { click: () => this.finish() } }, es ? 'Omitir' : 'Skip'),
        h('button', { class: 'btn primary', autofocus: true, on: { click: () => this.next() } }, last ? (es ? '¡Comenzar! ▸' : 'Start! ▸') : (es ? 'Siguiente ▸' : 'Next ▸')))));
    (this.el.querySelector('.btn.primary') as HTMLElement)?.focus();
    this.g.audio.reveal();
    if (this.i === 2) this.g.player.play('scan', 1.6);
  }

  update(dt: number) {
    const b = this.beats[Math.max(0, this.i)], c = this.g.v.cam, k = 1 - Math.exp(-2.2 * dt);
    c.x += (b.x - c.x) * k; c.z += (b.z - c.z) * k; c.zoom += (b.zoom - c.zoom) * k;
  }

  finish() {
    if (!this.el.isConnected) return;
    window.removeEventListener('keydown', this.keyH, true);
    this.el.remove();
    document.body.classList.remove('cine');
    this.done();
  }
}
