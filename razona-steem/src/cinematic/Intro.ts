/**
 * Introducción cinematográfica 2D (~44 s; versión corta ~30 s para el modo concurso).
 * Usa el mismo campus, personaje, IRIS, anomalía y reconstrucción del juego.
 */
import type { Game } from '../core/Game';
import { COURT, HUB, toWorld } from '../world/CampusLayout';
import { Reconstruction2D } from '../world/Reconstruction2D';
import { drawAnomaly } from '../world/Sprites';
import type { Entity } from '../world/Campus2D';
import { i18n, t } from '../systems/I18n';
import { h } from '../ui/dom';

interface Shot { t0: number; t1: number; from: [number, number, number]; to: [number, number, number] } // x, z, zoom

export class Intro {
  private time = 0;
  private el: HTMLElement;
  private cap: HTMLElement;
  private shots: Shot[];
  private recon: Reconstruction2D;
  private showAnomaly = false;
  private court = toWorld(COURT.cx, COURT.cy);
  private stage = -1;
  private total = 44;
  private speed: number;
  private done = false;
  private keyHandler: (e: KeyboardEvent) => void;
  private clickHandler: () => void = () => {};

  constructor(private game: Game, short: boolean, private onEnd: () => void) {
    this.speed = short ? 1.45 : 1;
    const hub = toWorld(HUB.cx, HUB.cy), c = this.court, p = game.player.pos, ctr = game.campus.center;
    this.shots = [
      { t0: 0, t1: 10, from: [ctr.x - 40, ctr.z + 50, 0.55], to: [ctr.x + 10, ctr.z, 0.75] },
      { t0: 10, t1: 18, from: [hub.x, hub.z, 1.1], to: [c.x, c.z, 1.0] },
      { t0: 18, t1: 26, from: [c.x, c.z - 8, 1.1], to: [c.x, c.z - 4, 1.35] },
      { t0: 26, t1: 33, from: [c.x, c.z - 4, 1.35], to: [p.x, p.z - 1, 2.2] },
      { t0: 33, t1: 40, from: [p.x, p.z - 1, 2.2], to: [p.x, p.z - 1.3, 3.6] },
      { t0: 40, t1: 44, from: [p.x, p.z - 1.3, 3.6], to: [p.x, p.z - 1, 2.4] },
    ];
    game.player.setPosition(p.x, p.z, 0);
    this.recon = new Reconstruction2D(i18n.lang === 'es' ? 'RECONSTRUCCIÓN HISTORY PROTOCOL' : 'HISTORY PROTOCOL RECONSTRUCTION');
    game.v.tint = 'sunset';
    game.audio.setMood('explore');
    this.cap = h('div', { class: 'cap' });
    const skip = h('button', { class: 'btn skip', on: { click: () => this.finish() } }, t('skip'));
    this.el = h('div', { id: 'intro' }, h('div', { class: 'bars' }), this.cap, skip);
    document.getElementById('ui')!.appendChild(this.el);
    this.keyHandler = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.finish(); } };
    window.addEventListener('keydown', this.keyHandler);
    this.clickHandler = () => { if (this.time > 1) this.finish(); };
    game.v.canvas.addEventListener('pointerdown', this.clickHandler);
    skip.focus();
  }

  /** Entidades propias de la intro (reconstrucción y anomalía) para el render común. */
  entities(): Entity[] {
    const list: Entity[] = this.recon.active ? [...this.recon.entities] : [];
    if (this.showAnomaly) list.push({ x: this.court.x, z: this.court.z, r: 8, draw: (ctx, tt) => drawAnomaly(ctx, this.court.x, this.court.z, tt, false, this.game.settings.reduceFlashes) });
    return list;
  }

  private caption(s: string) { this.cap.style.opacity = '0'; setTimeout(() => { this.cap.textContent = s; this.cap.style.opacity = '1'; }, 250); }

  update(dt: number) {
    if (this.done) return;
    this.time += dt * this.speed;
    const T2 = this.time, es = i18n.lang === 'es', g = this.game;
    const shot = this.shots.find(s => T2 >= s.t0 && T2 < s.t1) ?? this.shots[this.shots.length - 1];
    const k0 = Math.min(1, (T2 - shot.t0) / (shot.t1 - shot.t0)), k = k0 * k0 * (3 - 2 * k0);
    g.v.cam.x = shot.from[0] + (shot.to[0] - shot.from[0]) * k;
    g.v.cam.z = shot.from[1] + (shot.to[1] - shot.from[1]) * k;
    g.v.cam.zoom = shot.from[2] + (shot.to[2] - shot.from[2]) * k;
    this.recon.update(dt * this.speed);
    const stage = [0, 5, 10, 14, 18, 22, 26, 33, 36, 40].filter(x => T2 >= x).length - 1;
    if (stage !== this.stage) {
      this.stage = stage;
      if (stage !== 6) this.clearAlert();
      switch (stage) {
        case 0: this.caption('ECUADOR · 2045'); break;
        case 1: this.caption('COLEGIO EDUCAR 2000'); break;
        case 2: this.caption(es ? 'PROYECTO HISTORY PROTOCOL · Centro de investigación histórica' : 'HISTORY PROTOCOL PROJECT · Historical research centre'); g.v.tint = 'day'; break;
        case 3: this.caption(es ? 'Documentos, vestigios, mapas y testimonios se convierten en reconstrucciones' : 'Documents, remains, maps and testimonies become reconstructions'); this.recon.build('full'); g.audio.build(); break;
        case 4: this.caption(es ? 'ANOMALÍA DETECTADA · NULL' : 'ANOMALY DETECTED · NULL'); this.showAnomaly = true; g.audio.glitch(); g.audio.setMood('tension'); this.flash(); break;
        case 5: this.caption(es ? 'Documentos alterados · relaciones causales falsas · evidencias eliminadas' : 'Altered documents · false causal links · deleted evidence'); this.recon.build('partial'); this.recon.t = 5; g.audio.glitch(); this.flash(); break;
        case 6: this.clearAlert(); this.alert(); g.audio.alert(); break;
        case 7: this.clearAlert(); this.caption(es ? 'Investigador seleccionado: unidad RAZONA STEEM' : 'Investigator selected: RAZONA STEEM unit'); g.player.play('scan', 3); g.audio.scan(); break;
        case 8: this.caption(es ? 'STEEM SCANNER sincronizado · LUMI en línea' : 'STEEM SCANNER synced · LUMI online'); g.speak(es ? '¡Hola, investigador! Soy Lumi.' : 'Hello, investigator! I am Lumi.'); break;
        case 9: this.logo(); g.audio.success(); break;
      }
    }
    if (T2 >= this.total) this.finish();
  }

  private flash() {
    if (this.game.settings.reduceFlashes) return;
    const f = h('div', { class: 'flash' }); this.el.appendChild(f);
    f.animate([{ opacity: 0 }, { opacity: 0.35 }, { opacity: 0 }], { duration: 500 }).onfinish = () => f.remove();
  }
  private alertEl: HTMLElement | null = null;
  private alert() {
    const es = i18n.lang === 'es';
    this.cap.textContent = '';
    this.alertEl = h('div', { class: 'alert', role: 'alert' },
      h('div', null, es ? '¡PROTOCOLO DE EMERGENCIA ACTIVADO!' : 'EMERGENCY PROTOCOL ACTIVATED!'),
      h('div', null, es ? 'INTEGRIDAD HISTÓRICA COMPROMETIDA' : 'HISTORICAL INTEGRITY COMPROMISED'),
      h('div', null, es ? 'INVESTIGADOR REQUERIDO' : 'INVESTIGATOR REQUIRED'));
    this.el.appendChild(this.alertEl);
  }
  private clearAlert() { this.alertEl?.remove(); this.alertEl = null; }
  private logo() {
    this.clearAlert();
    this.cap.textContent = '';
    this.el.appendChild(h('div', { class: 'logo-final' }, h('div', { class: 'logo' }, h('div', { class: 'l1' }, 'RAZONA ', h('span', null, 'STEEM')), h('div', { class: 'l2' }, 'HISTORY PROTOCOL'), h('p', { class: 'tag' }, t('tagline')))));
  }

  finish() {
    if (this.done) return;
    this.done = true;
    window.removeEventListener('keydown', this.keyHandler);
    this.game.v.canvas.removeEventListener('pointerdown', this.clickHandler);
    this.el.remove();
    this.recon.clear(); this.showAnomaly = false;
    this.onEnd();
  }
}
