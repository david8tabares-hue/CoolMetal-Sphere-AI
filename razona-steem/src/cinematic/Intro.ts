/**
 * Introducción cinematográfica (~44 s; versión corta ~30 s para el modo concurso).
 * Usa los mismos modelos y escenarios del juego, renderizados en tiempo real.
 */
import * as THREE from 'three';
import type { Game } from '../core/Game';
import { COURT, HUB, toWorld } from '../world/CampusLayout';
import { Reconstruction } from '../world/Reconstruction';
import { createAnomaly } from '../world/Props';
import { i18n, t } from '../systems/I18n';
import { h } from '../ui/dom';

interface Shot { t0: number; t1: number; from: [number, number, number]; to: [number, number, number]; lookFrom: [number, number, number]; lookTo: [number, number, number] }

export class Intro {
  static current: Intro | null = null;
  private time = 0;
  private el: HTMLElement;
  private cap: HTMLElement;
  private shots: Shot[];
  private recon: Reconstruction;
  private anomaly: ReturnType<typeof createAnomaly>;
  private stage = -1;
  private total: number;
  private speed: number;
  private done = false;

  constructor(private game: Game, short: boolean, private onEnd: () => void) {
    Intro.current = this;
    this.speed = short ? 1.45 : 1;
    this.total = 44;
    const hub = toWorld(HUB.cx, HUB.cy), court = toWorld(COURT.cx, COURT.cy);
    const p = game.player.pos;
    this.shots = [
      { t0: 0, t1: 10, from: [-120, 70, 120], to: [40, 55, 110], lookFrom: [0, 0, 0], lookTo: [10, 0, 0] },
      { t0: 10, t1: 18, from: [hub.x + 40, 22, hub.z + 30], to: [court.x + 30, 18, court.z + 28], lookFrom: [hub.x, 4, hub.z], lookTo: [court.x, 2, court.z] },
      { t0: 18, t1: 26, from: [court.x + 30, 16, court.z - 4], to: [court.x + 22, 11, court.z - 16], lookFrom: [court.x, 2, court.z], lookTo: [court.x, 3, court.z - 12] },
      { t0: 26, t1: 33, from: [court.x + 22, 11, court.z - 16], to: [p.x + 18, 10, p.z - 12], lookFrom: [court.x, 3, court.z], lookTo: [p.x, 1.4, p.z] },
      { t0: 33, t1: 40, from: [p.x + 6, 3, p.z - 6], to: [p.x + 1.6, 1.7, p.z - 2.2], lookFrom: [p.x, 1.3, p.z], lookTo: [p.x, 1.2, p.z] },
      { t0: 40, t1: 44, from: [p.x + 1.6, 1.7, p.z - 2.2], to: [p.x + 4, 6, p.z - 9], lookFrom: [p.x, 1.2, p.z], lookTo: [p.x, 3, p.z] },
    ];
    game.player.setPosition(p.x, p.z, -Math.PI * 0.75);
    this.recon = new Reconstruction(new THREE.Vector3(court.x, 0.12, court.z), -THREE.MathUtils.degToRad(COURT.rot), i18n.lang === 'es' ? 'RECONSTRUCCIÓN HISTORY PROTOCOL' : 'HISTORY PROTOCOL RECONSTRUCTION');
    game.r.scene.add(this.recon.group);
    this.anomaly = createAnomaly();
    this.anomaly.group.position.set(court.x, 0, court.z); this.anomaly.group.visible = false;
    game.r.scene.add(this.anomaly.group);
    game.r.setTimeOfDay('sunset');
    game.audio.setMood('explore');
    this.cap = h('div', { class: 'cap' });
    const skip = h('button', { class: 'btn skip', on: { click: () => this.finish() } }, t('skip'));
    this.el = h('div', { id: 'intro' }, h('div', { class: 'bars' }), this.cap, skip);
    document.getElementById('ui')!.appendChild(this.el);
    this.keyHandler = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.finish(); } };
    window.addEventListener('keydown', this.keyHandler);
    skip.focus();
  }
  private keyHandler: (e: KeyboardEvent) => void;

  private caption(s: string) { this.cap.style.opacity = '0'; setTimeout(() => { this.cap.textContent = s; this.cap.style.opacity = '1'; }, 250); }

  update(dt: number) {
    if (this.done) return;
    this.time += dt * this.speed;
    const T = this.time, es = i18n.lang === 'es', g = this.game;
    const shot = this.shots.find(s => T >= s.t0 && T < s.t1) ?? this.shots[this.shots.length - 1];
    const k = THREE.MathUtils.smoothstep(Math.min(1, (T - shot.t0) / (shot.t1 - shot.t0)), 0, 1);
    const lerp3 = (a: number[], b: number[]) => new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
    g.r.camera.position.copy(lerp3(shot.from, shot.to));
    g.r.camera.lookAt(lerp3(shot.lookFrom, shot.lookTo));
    this.recon.update(dt * this.speed);
    this.anomaly.update(this.time, false);
    const stage = [0, 5, 10, 14, 18, 22, 26, 33, 36, 40].filter(x => T >= x).length - 1;
    if (stage !== this.stage) {
      this.stage = stage;
      switch (stage) {
        case 0: this.caption(es ? 'ECUADOR · 2045' : 'ECUADOR · 2045'); break;
        case 1: this.caption(es ? 'COLEGIO EDUCAR 2000' : 'COLEGIO EDUCAR 2000'); break;
        case 2: this.caption(es ? 'PROYECTO HISTORY PROTOCOL · Centro de investigación histórica' : 'HISTORY PROTOCOL PROJECT · Historical research centre'); g.r.setTimeOfDay('day'); break;
        case 3: this.caption(es ? 'Documentos, vestigios, mapas y testimonios se convierten en reconstrucciones 3D' : 'Documents, remains, maps and testimonies become 3D reconstructions'); this.recon.build('full'); g.audio.build(); break;
        case 4: this.caption(es ? 'ANOMALÍA DETECTADA · NULL' : 'ANOMALY DETECTED · NULL'); this.anomaly.group.visible = true; g.audio.glitch(); g.audio.setMood('tension'); this.flash(); break;
        case 5: this.caption(es ? 'Documentos alterados · relaciones causales falsas · evidencias eliminadas' : 'Altered documents · false causal links · deleted evidence'); this.recon.build('partial'); g.audio.glitch(); this.flash(); break;
        case 6: this.clearAlert(); this.alert(); g.audio.alert(); break;
        case 7: this.clearAlert(); this.caption(es ? 'Investigador seleccionado: unidad RAZONA STEEM' : 'Investigator selected: RAZONA STEEM unit'); g.player.play('scan', 3); g.audio.scan(); break;
        case 8: this.caption(es ? 'STEEM SCANNER sincronizado · IRIS en línea' : 'STEEM SCANNER synced · IRIS online'); g.speak(es ? 'Hola, investigador. Soy IRIS.' : 'Hello, investigator. I am IRIS.'); break;
        case 9: this.logo(); g.audio.success(); break;
      }
    }
    if (T >= this.total) this.finish();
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
      h('div', null, es ? 'PROTOCOLO DE EMERGENCIA ACTIVADO' : 'EMERGENCY PROTOCOL ACTIVATED'),
      h('div', null, es ? 'INTEGRIDAD HISTÓRICA COMPROMETIDA' : 'HISTORICAL INTEGRITY COMPROMISED'),
      h('div', null, es ? 'INVESTIGADOR REQUERIDO' : 'INVESTIGATOR REQUIRED'));
    this.el.appendChild(this.alertEl);
  }
  private clearAlert() { this.alertEl?.remove(); }
  private logo() {
    this.clearAlert();
    this.cap.textContent = '';
    this.el.appendChild(h('div', { class: 'logo-final' }, h('div', { class: 'logo' }, h('div', { class: 'l1' }, 'RAZONA STEEM'), h('div', { class: 'bar' }), h('div', { class: 'l2' }, 'HISTORY PROTOCOL'), h('p', { class: 'muted', style: 'letter-spacing:.1em;margin-top:1.4em' }, t('tagline')))));
  }

  finish() {
    if (this.done) return;
    this.done = true; Intro.current = null;
    window.removeEventListener('keydown', this.keyHandler);
    this.el.remove();
    this.recon.group.removeFromParent();
    this.anomaly.group.removeFromParent();
    this.onEnd();
  }
}
