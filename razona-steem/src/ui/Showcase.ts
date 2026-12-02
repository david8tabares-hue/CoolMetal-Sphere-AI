/**
 * INTERNATIONAL SHOWCASE — recorrido guiado de 5 minutos con las mecánicas REALES.
 * Usa un estado temporal: nunca sobrescribe el expediente guardado del estudiante.
 */
import type { Game } from '../core/Game';
import { newGameState, newMissionProgress, type GameState } from '../systems/GameState';
import { i18n, t } from '../systems/I18n';
import { toWorld } from '../world/CampusLayout';
import { h } from './dom';
import * as Screens from './Screens';

const STEPS = [
  { at: 0, es: 'Presentación', en: 'Intro' },
  { at: 30, es: 'Exploración 3D', en: '3D exploration' },
  { at: 75, es: 'STEEM SCANNER', en: 'STEEM SCANNER' },
  { at: 120, es: 'Tablero de hipótesis', en: 'Hypothesis board' },
  { at: 180, es: 'Reconstrucción', en: 'Reconstruction' },
  { at: 225, es: 'Aprendizaje adaptativo', en: 'Adaptive learning' },
  { at: 270, es: 'Perfil académico', en: 'Academic profile' },
];

export class Showcase {
  step = 0; time = 0;
  private bar: HTMLElement;
  private clock: HTMLElement;
  private stepsEl: HTMLElement;
  private saved: GameState;

  static start(g: Game) {
    g.showcase?.exit(false);
    g.showcase = new Showcase(g);
  }

  constructor(private g: Game) {
    this.saved = g.state;
    g.state = newGameState(i18n.lang);
    g.state.introSeen = true;
    this.clock = h('span', { class: 'clock' }, '0:00');
    this.stepsEl = h('div', { class: 'steps' });
    this.bar = h('div', { id: 'showcase', class: 'panel' }, h('strong', { class: 'mono', style: 'letter-spacing:.2em;color:var(--cyan)' }, 'SHOWCASE'), this.clock, this.stepsEl,
      h('button', { class: 'btn', on: { click: () => this.advance(true) }, title: i18n.lang === 'es' ? 'Asistencia de demostración: completa el paso actual con la solución de referencia' : 'Demo assist: completes the current step with the reference solution' }, i18n.lang === 'es' ? 'Paso ▸' : 'Step ▸'),
      h('button', { class: 'btn', on: { click: () => { this.exit(false); Showcase.start(g); } } }, '⟳ ' + t('restartDemo')),
      h('button', { class: 'btn ghost', 'aria-label': t('close'), on: { click: () => this.exit(true) } }, '✕'));
    document.getElementById('ui')!.appendChild(this.bar);
    document.body.classList.add('showcase-on');
    this.render();
    g.playIntro(true, () => this.goStep(1));
  }

  private render() {
    this.stepsEl.innerHTML = '';
    STEPS.forEach((s, i) => this.stepsEl.appendChild(h('span', { class: i === this.step ? 'on' : i < this.step ? 'done' : '' }, `${Math.floor(s.at / 60)}:${String(s.at % 60).padStart(2, '0')} ${i18n.lang === 'es' ? s.es : s.en}`)));
  }

  private t0 = performance.now();
  update(_dt: number) {
    this.time = (performance.now() - this.t0) / 1000;
    const s = Math.floor(this.time);
    this.clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 5:00`;
    const g = this.g, m = g.mission;
    if (this.step === 1 && m && Math.hypot(m.anomalyPos.x - g.player.pos.x, m.anomalyPos.z - g.player.pos.z) < 30) this.goStep(2);
    if (this.step === 2 && m && m.prog.revealed.length >= 2 && m.essentialCollected()) this.goStep(3);
  }

  /** Avanza; con `assist` aplica la solución de referencia del paso actual (claramente señalada). */
  advance(assist: boolean) {
    const g = this.g, m = g.mission;
    if (assist && m) {
      if (this.step === 1) { const p = toWorld(652, 600); g.player.setPosition(p.x, p.z, Math.PI); }
      if (this.step === 2) { m.scan(m.anomalyPos); for (const e of m.def.evidences) if (!m.prog.collected.includes(e.id)) m.prog.collected.push(e.id); m.syncVisibility(); }
      if (this.step === 3) {
        g.modal?.close();
        m.prog.links = m.def.board.validLinks.filter((l, i, arr) => arr.findIndex(x => (x.from === l.from && x.to === l.to)) === i).map(({ from, to, type }) => ({ from, to, type }));
        for (const f of m.def.evidences.flatMap(e => e.fragments)) if (f.kind === 'manipulated') m.prog.flagged[f.id] = 'contra';
        m.prog.boardSolved = true;
        g.toast(i18n.lang === 'es' ? 'Asistencia de demo: solución de referencia aplicada' : 'Demo assist: reference solution applied', 'warn');
        this.goStep(4); return;
      }
      if (this.step === 4 || this.step === 5) g.modal?.close();
    }
    this.goStep(this.step + 1);
  }

  goStep(n: number) {
    const g = this.g, es = i18n.lang === 'es';
    if (n >= STEPS.length) { this.render(); return; }
    this.step = n; this.render();
    switch (n) {
      case 1: {
        g.state.missions['A01'] = newMissionProgress();
        const pr = g.state.missions['A01']; pr.phase = 2; pr.collected = ['E1', 'E2', 'E3', 'E4'];
        const sp = toWorld(690, 700); g.player.setPosition(sp.x, sp.z, Math.PI);
        g.startMission('A01');
        g.say([es ? 'Bienvenido al Colegio Educar 2000, reconstruido en 3D a partir de su distribución real. Muévete con WASD (o el joystick) hacia la anomalía naranja en las canchas.' : 'Welcome to Colegio Educar 2000, rebuilt in 3D from its real layout. Move with WASD (or the joystick) toward the orange anomaly on the courts.']);
        break;
      }
      case 2: g.say([es ? 'Activa el STEEM SCANNER con Q. Revelará dos evidencias ocultas. Examínalas con E y guárdalas. Examina también el informe ARCH-7 y marca sus alteraciones.' : 'Activate the STEEM SCANNER with Q. It will reveal two hidden pieces of evidence. Examine them with E and store them. Also examine report ARCH-7 and flag its alterations.']); break;
      case 3: g.say([es ? 'Abre el tablero de hipótesis (Tab). Conecta evidencias con hipótesis: el sistema evalúa cada relación con reglas transparentes.' : 'Open the hypothesis board (Tab). Connect evidence to hypotheses: the system evaluates each link with transparent rules.']); break;
      case 4: g.reconstruct('full'); break;
      case 5: g.say([es ? 'Ahora el motor adaptativo elige preguntas según tu desempeño por habilidad. Si fallas, explica el error, ofrece pistas y una pregunta equivalente.' : 'Now the adaptive engine picks questions based on your per-skill performance. If you miss, it explains the error, offers hints and an equivalent question.'], () => g.startChallenge()); break;
      case 6: g.modal?.close(); g.setModal(Screens.openProfile(g)); break;
    }
  }

  exit(toMenu: boolean) {
    const g = this.g;
    this.bar.remove();
    document.body.classList.remove('showcase-on');
    g.modal?.close();
    g.mission?.dispose(); g.mission = null;
    g.state = this.saved;
    g.showcase = null;
    if (toMenu) g.showMenu();
  }
}
