/**
 * INTERNATIONAL SHOWCASE — recorrido guiado de ~5 minutos con las mecánicas REALES.
 * Cada paso empieza con una tarjeta que explica al jurado QUÉ demuestra y QUÉ hacer,
 * y un panel fijo muestra la instrucción y el progreso en vivo. Botón "Hacerlo por mí"
 * para avanzar si falta tiempo (lo indica en pantalla). Usa un estado temporal: nunca
 * sobrescribe el expediente guardado del estudiante.
 */
import type { Game } from '../core/Game';
import { newGameState, newMissionProgress, type GameState } from '../systems/GameState';
import { i18n, t } from '../systems/I18n';
import { toWorld } from '../world/CampusLayout';
import { h, Modal } from './dom';
import * as Screens from './Screens';

type L2 = { es: string; en: string };
interface StepDef { title: L2; demo: L2; todo: L2; keys: string[]; target: number }

const STEPS: StepDef[] = [
  { title: { es: 'Presentación', en: 'Intro' }, demo: { es: '', en: '' }, todo: { es: '', en: '' }, keys: [], target: 0 },
  { title: { es: 'Explorar el colegio', en: 'Explore the school' }, target: 30,
    demo: { es: 'El Colegio Educar 2000 reconstruido a partir de su fotografía satelital: los mismos edificios, domos, canchas y caminos, convertidos en un laboratorio de historia del año 2045.', en: 'Colegio Educar 2000 rebuilt from its satellite photo: the same buildings, domes, courts and paths, turned into a history lab in 2045.' },
    todo: { es: 'Camina siguiendo la flecha naranja hasta las canchas.', en: 'Walk following the orange arrow to the courts.' }, keys: ['W A S D', '🖱 clic'] },
  { title: { es: 'Investigar con el escáner', en: 'Investigate with the scanner' }, target: 75,
    demo: { es: 'El estudiante no contesta un cuestionario: busca evidencias y separa los datos de las manipulaciones. Las criaturas NULL representan información falsa que hay que "limpiar".', en: 'Students do not fill in a quiz: they look for evidence and separate facts from manipulation. NULL creatures stand for false information to be "cleaned".' },
    todo: { es: 'Pulsa Q para revelar las pistas ocultas y purificar criaturas. Examina cada pista con E.', en: 'Press Q to reveal hidden clues and purify creatures. Examine each clue with E.' }, keys: ['Q', 'E'] },
  { title: { es: 'Tablero de hipótesis', en: 'Hypothesis board' }, target: 120,
    demo: { es: 'El razonamiento se vuelve visible: el estudiante conecta pistas con hipótesis y cada conexión se evalúa con reglas transparentes, con retroalimentación inmediata.', en: 'Reasoning becomes visible: students link clues to hypotheses and every link is judged by transparent rules with instant feedback.' },
    todo: { es: 'Pulsa Tab, une pistas con hipótesis y pulsa «Evaluar reconstrucción».', en: 'Press Tab, link clues to hypotheses and press "Evaluate reconstruction".' }, keys: ['Tab'] },
  { title: { es: 'Reconstrucción histórica', en: 'Historical reconstruction' }, target: 180,
    demo: { es: 'Un razonamiento correcto reconstruye el pasado. La escena se marca como recreación interpretativa, no como evidencia directa.', en: 'Correct reasoning rebuilds the past. The scene is labelled as an interpretive recreation, not direct evidence.' },
    todo: { es: 'Observa cómo aparece la aldea neolítica sobre las canchas.', en: 'Watch the Neolithic village appear on the courts.' }, keys: [] },
  { title: { es: 'Aprendizaje adaptativo', en: 'Adaptive learning' }, target: 225,
    demo: { es: 'Las preguntas se adaptan a cada habilidad. Si el estudiante se equivoca recibe la explicación, pistas progresivas y una pregunta equivalente. Nunca se evalúa la memoria pura.', en: 'Questions adapt to each skill. Wrong answers get an explanation, progressive hints and an equivalent question. Pure memory is never tested.' },
    todo: { es: 'Responde 3 preguntas. Prueba a fallar una para ver la ayuda.', en: 'Answer 3 questions. Try missing one to see the help.' }, keys: ['1–4'] },
  { title: { es: 'Perfil académico', en: 'Academic profile' }, target: 270,
    demo: { es: 'El docente ve indicadores por habilidad, la precisión inicial frente a la obtenida con ayuda y la evolución del aprendizaje. Todo se guarda solo en el dispositivo.', en: 'Teachers see per-skill indicators, accuracy before vs. after help and learning progression. Everything stays on the device.' },
    todo: { es: 'Revisa el perfil y ciérralo para ver el resumen final.', en: 'Review the profile and close it to see the final summary.' }, keys: [] },
];

export class Showcase {
  step = 0;
  private panel: HTMLElement;
  private clock: HTMLElement;
  private body: HTMLElement;
  private saved: GameState;
  private t0 = performance.now();
  private stepStart = 0;
  private completed = false;
  private es = () => i18n.lang === 'es';
  private Lx = (x: L2) => (this.es() ? x.es : x.en);

  static start(g: Game) {
    g.showcase?.exit(false);
    g.showcase = new Showcase(g);
  }

  constructor(private g: Game) {
    this.saved = g.state;
    g.state = newGameState(i18n.lang);
    g.state.introSeen = true;
    this.clock = h('span', { class: 'sc-clock' }, '0:00');
    this.body = h('div', { class: 'sc-body' });
    this.panel = h('div', { id: 'showcase', class: 'panel' },
      h('div', { class: 'sc-top' }, h('span', { class: 'sc-tag' }, 'INTERNATIONAL SHOWCASE'), this.clock,
        h('button', { class: 'btn ghost sc-mini', on: { click: () => { this.exit(false); Showcase.start(g); } }, title: t('restartDemo') }, '⟳'),
        h('button', { class: 'btn ghost sc-mini', 'aria-label': t('close'), on: { click: () => this.exit(true) } }, '✕')),
      this.body);
    document.getElementById('ui')!.appendChild(this.panel);
    document.body.classList.add('showcase-on');
    this.renderPanel();
    g.playIntro(true, () => this.goStep(1));
  }

  private checks(): { label: string; done: boolean }[] {
    const g = this.g, m = g.mission, p = m?.prog, es = this.es();
    if (!m || !p) return [];
    switch (this.step) {
      case 1: return [{ label: es ? 'Llegar a las canchas' : 'Reach the courts', done: p.phase >= 3 }];
      case 2: {
        const hidden = m.def.evidences.filter(e => e.hidden).length;
        return [
          { label: (es ? 'Pistas ocultas reveladas ' : 'Hidden clues revealed ') + `${p.revealed.length}/${hidden}`, done: p.revealed.length >= hidden },
          { label: (es ? 'Pistas examinadas ' : 'Clues examined ') + `${p.collected.length}/${m.def.evidences.length}`, done: m.essentialCollected() },
        ];
      }
      case 3: return [{ label: es ? 'Explicación coherente en el tablero' : 'Coherent explanation on the board', done: p.boardSolved }];
      case 4: return [{ label: es ? 'Reconstrucción visible' : 'Reconstruction visible', done: p.reconstruction === 'full' }];
      case 5: return [{ label: (es ? 'Preguntas respondidas ' : 'Questions answered ') + `${Math.min(3, p.answers.length)}/3`, done: p.answers.length >= 3 }];
      case 6: return [{ label: es ? 'Perfil revisado' : 'Profile reviewed', done: this.completed }];
    }
    return [];
  }

  private lastPanelKey = '';
  private renderPanel() {
    const s = STEPS[this.step], es = this.es();
    const ch = this.checks();
    const key = this.step + ch.map(c => c.label + c.done).join('|') + i18n.lang;
    if (key === this.lastPanelKey) return;
    this.lastPanelKey = key;
    this.body.innerHTML = '';
    if (this.step === 0) { this.body.append(h('div', { class: 'sc-title' }, es ? 'Presentación cinematográfica…' : 'Cinematic intro…')); return; }
    this.body.append(
      h('div', { class: 'sc-progress' }, ...STEPS.slice(1).map((_, i) => h('i', { class: i + 1 < this.step ? 'done' : i + 1 === this.step ? 'on' : '' }))),
      h('div', { class: 'sc-title' }, h('b', null, `${es ? 'PASO' : 'STEP'} ${this.step}/6 · `), this.Lx(s.title)),
      h('div', { class: 'sc-todo' }, ...s.keys.map(k => h('kbd', null, k)), h('span', null, this.Lx(s.todo))),
      h('ul', { class: 'sc-checks' }, ...ch.map(c => h('li', { class: c.done ? 'done' : '' }, c.done ? '✓ ' : '○ ', c.label))),
      h('div', { class: 'sc-actions' },
        h('button', { class: 'btn', on: { click: () => this.advance(true) }, title: es ? 'Completa este paso con la solución de referencia (se indica en pantalla)' : 'Completes this step with the reference solution (shown on screen)' }, es ? 'Hacerlo por mí' : 'Do it for me'),
        h('button', { class: 'btn primary', on: { click: () => this.advance(false) } }, es ? 'Siguiente paso ▸' : 'Next step ▸')));
  }

  update(_dt: number) {
    const s = Math.floor((performance.now() - this.t0) / 1000);
    const target = STEPS[Math.min(this.step + 1, STEPS.length - 1)].target;
    this.clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 5:00`;
    this.clock.classList.toggle('late', s > target + 20 && this.step < 6);
    this.renderPanel();
    // avance automático cuando el paso se cumple
    const ch = this.checks();
    if (!this.g.modal && ch.length && ch.every(c => c.done) && performance.now() - this.stepStart > 1500) {
      if (this.step === 1 || this.step === 2) { this.g.toast(this.es() ? '✓ Paso completado' : '✓ Step complete', 'good'); this.goStep(this.step + 1); }
    }
  }

  /** Avanza; con `assist` aplica la solución de referencia del paso actual (y lo dice). */
  advance(assist: boolean) {
    const g = this.g, m = g.mission;
    if (!m) { this.goStep(this.step + 1); return; }
    {
      if (this.step === 1 && m.prog.phase < 3) { const p = toWorld(652, 600); g.player.setPosition(p.x, p.z, Math.PI); g.v.cam.x = p.x; g.v.cam.z = p.z; m.prog.phase = 3; }
      if (this.step === 2) { m.scan(m.anomalyPos); for (const e of m.def.evidences) if (!m.prog.collected.includes(e.id)) m.prog.collected.push(e.id); for (const f of m.def.evidences.flatMap(e => e.fragments)) if (f.kind === 'manipulated') m.prog.flagged[f.id] = 'contra'; m.syncVisibility(); m.prog.phase = Math.max(m.prog.phase, 5); }
      if (this.step === 3) {
        g.modal?.close();
        if (!m.prog.boardSolved) {
          m.prog.links = m.def.board.validLinks.filter((l, i, arr) => arr.findIndex(x => x.from === l.from && x.to === l.to) === i).map(({ from, to, type }) => ({ from, to, type }));
          for (const f of m.def.evidences.flatMap(e => e.fragments)) if (f.kind === 'manipulated') m.prog.flagged[f.id] = 'contra';
          m.prog.boardSolved = true;
        }
      }
      if (this.step === 5) g.modal?.close();
      if (this.step === 6) { g.modal?.close(); this.finale(); return; }
      if (assist) g.toast(this.es() ? 'Asistencia de demostración: paso completado con la solución de referencia' : 'Demo assist: step completed with the reference solution', 'warn');
    }
    this.goStep(this.step + 1);
  }

  /** Tarjeta de paso: explica al jurado qué demuestra y qué hacer. */
  goStep(n: number) {
    if (n > 6) { this.finale(); return; }
    this.step = n; this.stepStart = performance.now(); this.renderPanel();
    const s = STEPS[n], es = this.es();
    const card = new Modal('narrow sc-card', this.Lx(s.title));
    card.panel.append(
      h('div', { class: 'sc-card-n' }, `${es ? 'PASO' : 'STEP'} ${n} / 6`),
      h('h2', null, this.Lx(s.title)),
      h('div', { class: 'sc-card-label' }, es ? 'QUÉ DEMUESTRA' : 'WHAT IT SHOWS'),
      h('p', null, this.Lx(s.demo)),
      s.todo ? h('div', { class: 'sc-card-label' }, es ? 'QUÉ HACER' : 'WHAT TO DO') : '',
      h('div', { class: 'sc-todo big' }, ...s.keys.map(k => h('kbd', null, k)), h('span', null, this.Lx(s.todo))),
      h('div', { class: 'row', style: 'margin-top:16px;justify-content:flex-end' },
        h('button', { class: 'btn', on: { click: () => { card.close(); this.advance(true); } } }, es ? 'Hacerlo automáticamente' : 'Do it automatically'),
        h('button', { class: 'btn primary', autofocus: true, on: { click: () => card.close() } }, es ? 'Empezar ▸' : 'Start ▸')));
    card.onClose = () => { this.g.clearModal(); this.begin(n); };
    this.g.setModal(card); card.focusFirst();
  }

  private begin(n: number) {
    const g = this.g;
    switch (n) {
      case 1: {
        g.state.missions['A01'] = newMissionProgress();
        const pr = g.state.missions['A01']; pr.phase = 2; pr.collected = ['E1', 'E2', 'E3', 'E4'];
        const sp = toWorld(690, 700); g.player.setPosition(sp.x, sp.z, Math.PI);
        g.startMission('A01');
        break;
      }
      case 3: g.openBoard(); break;
      case 4: if (g.mission && g.mission.prog.reconstruction !== 'full') g.reconstruct('full'); break;
      case 5: g.startChallenge(); break;
      case 6: { const m = Screens.openProfile(g); const prev = m.onClose; m.onClose = () => { prev?.(); this.completed = true; this.finale(); }; g.setModal(m); break; }
    }
  }

  /** Resumen final para el jurado. */
  private finale() {
    const es = this.es();
    const card = new Modal('sc-card', 'RAZONA STEEM');
    const items = es
      ? ['Colegio real reconstruido como escenario educativo', 'Evalúa razonamiento, no memoria', 'Tablero de evidencias con reglas transparentes', 'Aprendizaje adaptativo con ayudas y preguntas equivalentes', 'Bilingüe, accesible y sin recopilar datos personales', 'Funciona en el navegador, sin instalación']
      : ['Real school rebuilt as a learning environment', 'Assesses reasoning, not memory', 'Evidence board with transparent rules', 'Adaptive learning with hints and equivalent questions', 'Bilingual, accessible, no personal data collected', 'Runs in the browser, no installation'];
    card.panel.append(
      h('div', { class: 'sc-card-n' }, es ? 'DEMOSTRACIÓN COMPLETADA' : 'DEMO COMPLETE'),
      h('h2', null, t('tagline')),
      h('ul', { class: 'sc-final' }, ...items.map(x => h('li', null, '✓ ', x))),
      h('div', { class: 'row', style: 'margin-top:16px;justify-content:flex-end' },
        h('button', { class: 'btn', on: { click: () => { card.close(); this.exit(true); } } }, es ? 'Salir al menú' : 'Exit to menu'),
        h('button', { class: 'btn primary', on: { click: () => { card.close(); this.exit(false); Showcase.start(this.g); } } }, '⟳ ' + t('restartDemo'))));
    card.onClose = () => this.g.clearModal();
    this.g.setModal(card); card.focusFirst();
  }

  exit(toMenu: boolean) {
    const g = this.g;
    this.panel.remove();
    document.body.classList.remove('showcase-on');
    g.modal?.close();
    g.mission?.dispose(); g.mission = null;
    g.mobs.reset();
    g.state = this.saved;
    g.showcase = null;
    if (toMenu) g.showMenu();
  }
}
