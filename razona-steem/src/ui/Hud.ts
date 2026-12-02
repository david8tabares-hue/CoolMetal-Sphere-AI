/** Interfaz de exploración: misión, minimapa, herramientas, interacción, IRIS, avisos y controles táctiles. */
import type { Game } from '../core/Game';
import { L, t, i18n } from '../systems/I18n';
import { keyLabel } from '../systems/Settings';
import { Minimap, type MapMarker } from './Minimap';
import { h } from './dom';
import type { PerfMonitor } from '../systems/Perf';
import type { View } from '../render/View';

export class Hud {
  root: HTMLElement;
  private missionBox!: HTMLElement;
  private minimap = new Minimap();
  private interactBox!: HTMLElement;
  private reticle!: HTMLElement;
  private perfEl!: HTMLElement;
  private dialogEl: HTMLElement | null = null;
  private toastBox: HTMLElement;
  private scanEl: HTMLElement;
  private touch: HTMLElement | null = null;
  private lastMissionKey = '';
  private lastStep: number | undefined;
  private hintEl!: HTMLElement;
  private hintKey = '';
  moved = false;
  private integEl!: HTMLElement;
  private integFill!: HTMLElement;
  private integVal = -1;
  private hurtEl!: HTMLElement;
  private mmT = 0;

  constructor(private game: Game) {
    this.root = h('div', { id: 'hud', class: 'layer hidden' });
    this.toastBox = h('div', { id: 'toast', 'aria-live': 'polite' });
    this.scanEl = h('div', { id: 'scan-fx' }, h('div', { class: 'label' }, t('scannerOn')));
    document.getElementById('ui')!.append(this.root, this.toastBox, this.scanEl);
    this.rebuild();
    if (game.input.usingTouch) this.buildTouch();
  }

  rebuild() {
    const k = this.game.settings.keys;
    this.root.innerHTML = '';
    this.missionBox = h('div', { class: 'mission panel', role: 'status' });
    this.missionBox.addEventListener('click', () => {
      const m = this.game.mission; if (!m) return;
      if (m.prog.phase === 5 || m.prog.phase === 6) this.game.openBoard();
      else if (m.prog.phase === 7 && !m.prog.completed) this.game.startChallenge();
    });
    const mm = h('div', { class: 'minimap', title: t('map') + ` (${keyLabel(k.map)})`, on: { click: () => this.game.openMap() } }, this.minimap.canvas);
    // Barra mínima: solo las acciones del juego, con su tecla
    const tool = (label: string, key: string, fn: () => void) => h('button', { class: 'tool', on: { click: fn }, 'aria-label': `${label} (${keyLabel(key)})` }, h('kbd', null, keyLabel(key).replace('␣ Espacio', '␣')), h('span', null, label));
    const tools = h('div', { class: 'tools' },
      tool(t('scan'), k.scan, () => this.game.useScanner()),
      tool(t('board'), k.board, () => this.game.openBoard()),
      tool(t('map'), k.map, () => this.game.openMap()),
      tool(i18n.lang === 'es' ? 'Menú' : 'Menu', k.pause, () => this.game.openPause()));
    this.interactBox = h('div', { class: 'interact panel hidden' });
    this.interactBox.addEventListener('click', () => this.game.nearest && this.game.interact(this.game.nearest));
    this.reticle = h('div', { class: 'reticle hidden' }, h('div', { class: 'ring' }), h('span'));
    this.perfEl = h('div', { class: 'perf' });
    this.integFill = h('i');
    this.integEl = h('div', { class: 'integrity hidden', role: 'meter', 'aria-label': i18n.lang === 'es' ? 'Integridad' : 'Integrity' }, h('span', null, i18n.lang === 'es' ? 'INTEGRIDAD' : 'INTEGRITY'), h('div', { class: 'ibar' }, this.integFill));
    this.hurtEl = h('div', { class: 'hurt' });
    this.root.append(this.integEl, this.hurtEl);
    this.integVal = -1;
    this.hintEl = h('div', { class: 'hint-prompt hidden', 'aria-live': 'polite' });
    this.root.append(this.missionBox, mm, tools, this.interactBox, this.reticle, this.perfEl, this.hintEl);
    this.hintKey = '';
    this.lastMissionKey = '';
    this.scanEl.querySelector('.label')!.textContent = t('scannerOn');
  }

  show(v: boolean) { this.root.classList.toggle('hidden', !v); this.touch?.classList.toggle('hidden', !v); }

  update(dt: number) {
    const g = this.game;
    // Misión actual
    const m = g.mission;
    const key = m ? `${m.def.id}:${m.prog.phase}:${m.prog.collected.length}:${m.prog.revealed.length}:${i18n.lang}` : 'none:' + i18n.lang;
    if (key !== this.lastMissionKey) {
      this.lastMissionKey = key;
      this.missionBox.innerHTML = '';
      if (m) {
        const p = m.prog;
        const ess = m.def.evidences.filter(e => e.essential);
        const visibleEss = ess.filter(e => m.isVisible(e));
        void visibleEss;
        // Lista de 4 pasos siempre visible: qué hice, qué toca ahora y cuánto falta.
        const es = i18n.lang === 'es';
        const step = p.completed ? 4 : p.phase <= 2 ? 0 : p.phase <= 4 ? 1 : p.phase <= 6 ? 2 : 3;
        const steps = [
          es ? 'Llega a la zona de la anomalía' : 'Reach the anomaly zone',
          es ? `Encuentra las pistas · ${p.collected.length}/${ess.length}` : `Find the clues · ${p.collected.length}/${ess.length}`,
          es ? 'Conecta las pistas en el tablero' : 'Connect the clues on the board',
          es ? `Responde el desafío · ${Math.min(p.answers.length, 5)}/5` : `Answer the challenge · ${Math.min(p.answers.length, 5)}/5`,
        ];
        this.missionBox.append(
          h('div', { class: 'code' }, `${es ? 'MISIÓN' : 'MISSION'} 01 · ${L(m.def.title)}`),
          h('ol', { class: 'steps' }, ...steps.map((s, i) => h('li', { class: i < step ? 'done' : i === step ? 'now' : '' }, h('span', { class: 'dot' }, i < step ? '✓' : String(i + 1)), h('span', null, s)))),
          step < 4 ? h('div', { class: 'obj' }, this.objective()) : h('div', { class: 'obj' }, es ? '¡Misión completada!' : 'Mission complete!'));
        this.missionBox.prepend(h('div', { class: 'mdots', 'aria-hidden': 'true' }, ...steps.map((_, i) => h('i', { class: i < step ? 'done' : i === step ? 'now' : '' }))));
        if (this.lastStep === undefined) {
          // esperar a que se cierre cualquier panel (p. ej. «Cómo se juega») antes del momento de misión
          if (this.game.modal || document.querySelector('.modal')) this.lastMissionKey = '';
          else { if (step < 4) this.showObjective(step, steps[step], false); this.lastStep = step; }
        } else {
          if (step > this.lastStep) this.showObjective(step, steps[step] ?? '', true);
          this.lastStep = step;
        }
      } else {
        this.missionBox.append(h('div', { class: 'code' }, 'HISTORY PROTOCOL'), h('div', { class: 'title' }, i18n.lang === 'es' ? 'Exploración libre' : 'Free exploration'),
          h('div', { class: 'obj' }, i18n.lang === 'es' ? 'Visita la Central de Operaciones para elegir una investigación.' : 'Visit the Operations Centre to choose an investigation.'));
      }
    }
    // Interacción
    const it = g.nearest;
    if (it && !g.modal) {
      // (la etiqueta de interacción se dibuja en el lienzo; aquí no se toca el DOM cada fotograma)
    }
    // Minimapa (≈15 Hz)
    this.mmT += dt;
    if (this.mmT > 0.066) {
      this.mmT = 0;
      const markers: MapMarker[] = [];
      for (const i of g.campus.interactables) markers.push({ x: i.pos.x, z: i.pos.z, color: i.kind === 'nullGate' ? '#B0182B' : '#F0F6FF', kind: i.kind === 'nullGate' ? 'locked' : 'terminal' });
      if (m) {
        if (m.prog.phase <= 3) markers.push({ x: m.anomalyPos.x, z: m.anomalyPos.z, color: '#FF8A34', kind: 'target' });
        for (const e of m.evidences) if (e.visible && !m.prog.collected.includes(e.def.id)) markers.push({ x: e.pos.x, z: e.pos.z, color: e.def.manipulated ? '#B0182B' : '#F2A33A', kind: 'evidence' });
      }
      this.minimap.draw(g.player.pos.x, g.player.pos.z, g.player.facing, 0, markers, 1.2);
    }
  }

  private objective(): string {
    const m = this.game.mission!; const p = m.prog; const es = i18n.lang === 'es';
    switch (p.phase) {
      case 1: return es ? 'Escucha el informe de IRIS.' : 'Listen to IRIS\'s briefing.';
      case 2: return es ? 'Sigue la flecha hasta la anomalía' : 'Follow the arrow to the anomaly';
      case 3: case 4: return es ? 'Examina las evidencias (E) · escanea con Q' : 'Examine the evidence (E) · scan with Q';
      case 5: return es ? 'Abre el tablero de hipótesis (Tab o clic aquí ▸)' : 'Open the hypothesis board (Tab or click here ▸)';
      case 6: return es ? 'Conecta evidencias e hipótesis (Tab o clic aquí ▸)' : 'Connect evidence and hypotheses (Tab or click here ▸)';
      case 7: return es ? 'Resuelve el desafío de razonamiento (clic aquí ▸)' : 'Solve the reasoning challenge (click here ▸)';
      case 8: return es ? 'Observa la reconstrucción.' : 'Watch the reconstruction.';
      case 9: return es ? 'Recupera la información del archivo.' : 'Recover the archive information.';
      default: return es ? 'Investigación completada. Recorre la reconstrucción o vuelve a la Central.' : 'Investigation complete. Walk the reconstruction or return to Ops.';
    }
  }

  updatePerf(p: PerfMonitor, r: View) {
    if (!this.game.settings.showFps || this.root.classList.contains('hidden')) { this.perfEl.textContent = ''; return; }
    if (Math.random() < 0.05) {
      p.compute();
      this.perfEl.textContent = `${p.fps.toFixed(0)} FPS · p95 ${p.p95Ms.toFixed(1)} ms · ${r.drawn} sprites · ${r.profile} · ${Math.round(r.scale * 100)}%`;
    }
  }

  dialog(lines: string[], done?: () => void) {
    this.dialogEl?.remove();
    let i = 0;
    const txt = h('div', { class: 'txt' });
    const nextBtn = h('button', { class: 'btn' }, t('next') + ' ▸');
    const bar = h('i', { class: 'timebar' });
    const el = h('div', { id: 'dialog', class: 'panel', role: 'status', 'aria-live': 'polite' }, h('div', { class: 'avatar', 'aria-hidden': 'true' }), h('div', { class: 'who' }, 'IRIS'), txt, h('div', { class: 'nav' }, nextBtn), bar);
    let timer = 0;
    this.dialogEl = el;
    document.getElementById('ui')!.appendChild(el);
    // Los diálogos avanzan solos (tiempo de lectura) y no bloquean el movimiento; Enter o clic los adelanta.
    const show = () => {
      if (!this.game.settings.subtitles) el.style.opacity = '0.0';
      txt.textContent = lines[i];
      this.game.speak(lines[i]);
      const ms = Math.max(3200, lines[i].length * 55);
      clearTimeout(timer); timer = window.setTimeout(() => { if (el.isConnected) advance(); }, ms);
      bar.style.transition = 'none'; bar.style.width = '0%'; void bar.offsetWidth; bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%';
    };
    const advance = () => {
      clearTimeout(timer);
      i++;
      if (i >= lines.length) { el.remove(); window.removeEventListener('keydown', onKey, true); if (this.dialogEl === el) this.dialogEl = null; done?.(); return; }
      show();
    };
    const onKey = (e: KeyboardEvent) => { if (!el.isConnected) { window.removeEventListener('keydown', onKey, true); return; } if (e.key === 'Enter' && !this.game.modal) { e.preventDefault(); e.stopPropagation(); advance(); } };
    nextBtn.onclick = advance;
    window.addEventListener('keydown', onKey, true);
    show();
  }

  setIntegrity(v: number, show: boolean) {
    this.integEl.classList.toggle('hidden', !show);
    const r = Math.round(v);
    if (r === this.integVal) return;
    this.integVal = r;
    this.integFill.style.width = r + '%';
    this.integEl.classList.toggle('low', r < 35);
  }
  hurtFlash() { this.hurtEl.classList.remove('on'); void this.hurtEl.offsetWidth; this.hurtEl.classList.add('on'); }

  /** Aviso contextual grande: dice exactamente qué tecla pulsar ahora. */
  updateHint() {
    const g = this.game, m = g.mission, es = i18n.lang === 'es', k = g.settings.keys;
    let key = '', text = '';
    const touch = g.input.usingTouch;
    const threat = g.mobs.list.some(mb => (mb.state === 'chase' || mb.state === 'alert') && Math.hypot(mb.x - g.player.pos.x, mb.z - g.player.pos.z) < 9);
    if (!this.moved) { key = touch ? '✋' : 'WASD'; text = touch ? (es ? 'Arrastra el dedo a la izquierda para moverte, o toca el suelo' : 'Drag on the left side to move, or tap the ground') : (es ? 'Muévete con W A S D, las flechas o haciendo clic en el suelo' : 'Move with W A S D, the arrows or by clicking the ground'); }
    else if (threat) { key = touch ? '◎' : keyLabel(k.scan); text = es ? '¡Criatura NULL! Pulsa Q cerca de ella para purificarla' : 'NULL creature! Press Q near it to purify it'; }
    else if (g.nearest) { key = keyLabel(k.interact); text = g.nearest.kind === 'evidence' ? (es ? `Examinar: ${L(g.nearest.label)}` : `Examine: ${L(g.nearest.label)}`) : (es ? `Usar: ${L(g.nearest.label)}` : `Use: ${L(g.nearest.label)}`); }
    else if (m && !m.prog.completed) {
      const p = m.prog;
      if (p.phase <= 2) { key = '➜'; text = es ? 'Sigue la flecha naranja hasta las canchas' : 'Follow the orange arrow to the courts'; }
      else if (p.phase <= 4 && m.def.evidences.some(e => e.hidden && !p.revealed.includes(e.id)) && p.collected.length >= 4) { key = keyLabel(k.scan); text = es ? 'Faltan pistas ocultas: pulsa Q para escanear' : 'Hidden clues remain: press Q to scan'; }
      else if (p.phase <= 4) { key = '➜'; text = es ? 'Sigue la flecha hasta la siguiente pista' : 'Follow the arrow to the next clue'; }
      else if (p.phase === 5 || p.phase === 6) { key = keyLabel(k.board); text = es ? 'Abre el tablero y conecta las pistas' : 'Open the board and connect the clues'; }
      else if (p.phase === 7) { key = '➜'; text = es ? 'Ve al informe ARCH-7 y pulsa E para el desafío' : 'Go to report ARCH-7 and press E for the challenge'; }
    }
    const hk = key + text;
    if (hk === this.hintKey) return;
    this.hintKey = hk;
    this.hintEl.classList.toggle('hidden', !text);
    this.hintEl.innerHTML = '';
    if (text) { this.hintEl.append(h('kbd', null, key), h('span', null, text)); this.hintEl.classList.remove('pop'); void this.hintEl.offsetWidth; this.hintEl.classList.add('pop'); }
  }

  /** Anuncio grande al completar un paso. */
  /**
   * Momento de misión: el objetivo aparece grande en el centro y, tras unos segundos,
   * se encoge y vuela hasta su recuadro de la esquina (animación FLIP).
   */
  showObjective(step: number, text: string, justCompleted: boolean) {
    const es = i18n.lang === 'es', done = step >= 4;
    document.querySelectorAll('.objcard').forEach(e => e.remove());
    const keys = [[es ? 'Flecha naranja' : 'Orange arrow'], ['E', 'Q'], ['Tab'], ['1–4']][Math.min(step, 3)] ?? [];
    const el = h('div', { class: `objcard ${justCompleted ? 'complete' : ''}` },
      justCompleted ? h('div', { class: 'oc-done' }, h('span', { class: 'oc-check' }, '✓'), done ? (es ? '¡MISIÓN COMPLETADA!' : 'MISSION COMPLETE!') : (es ? `¡PASO ${step} COMPLETADO!` : `STEP ${step} COMPLETE!`)) : h('div', { class: 'oc-eyebrow' }, es ? 'MISIÓN 01 · EL ASENTAMIENTO DESAPARECIDO' : 'MISSION 01 · THE VANISHED SETTLEMENT'),
      !done ? h('div', { class: 'oc-step' }, `${es ? 'PASO' : 'STEP'} ${step + 1} / 4`) : '',
      h('div', { class: 'oc-title' }, done ? (es ? 'Recorre la reconstrucción histórica' : 'Explore the historical reconstruction') : text.replace(/ · \d+\/\d+$/, '')),
      !done ? h('div', { class: 'oc-keys' }, ...keys.map(k => h('kbd', null, k))) : '');
    document.getElementById('ui')!.appendChild(el);
    if (justCompleted) this.game.audio.success(); else this.game.audio.reveal();
    const hold = this.game.settings.reduceMotion ? 1600 : 2600;
    if (!justCompleted) { document.body.classList.add('cine'); setTimeout(() => document.body.classList.remove('cine'), hold + 500); }
    setTimeout(() => {
      if (!el.isConnected) return;
      const tr = this.missionBox.getBoundingClientRect(), r = el.getBoundingClientRect();
      const tx = tr.left + tr.width / 2 - (r.left + r.width / 2), ty = tr.top + tr.height / 2 - (r.top + r.height / 2);
      const sc = Math.max(0.15, Math.min(tr.width / r.width, tr.height / r.height));
      const anim = el.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${sc})`, opacity: 0.25 },
      ], { duration: this.game.settings.reduceMotion ? 1 : 650, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
      anim.onfinish = () => { el.remove(); this.missionBox.classList.remove('absorb'); void this.missionBox.offsetWidth; this.missionBox.classList.add('absorb'); };
    }, hold);
  }

  /** La pista recogida vuela hasta el recuadro de misión. */
  flyToMission(x: number, y: number, label: string) {
    const el = h('div', { class: 'flychip' }, h('span', { class: 'fc-ico' }, '◆'), label);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.getElementById('ui')!.appendChild(el);
    const tr = this.missionBox.getBoundingClientRect();
    const tx = tr.left + tr.width / 2 - x, ty = tr.top + tr.height / 2 - y;
    const a = el.animate([
      { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%, -120%) scale(1.05)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -120%) scale(1)', opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(.3)`, opacity: 0.2 },
    ], { duration: this.game.settings.reduceMotion ? 1 : 1300, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    a.onfinish = () => { el.remove(); this.missionBox.classList.remove('absorb'); void this.missionBox.offsetWidth; this.missionBox.classList.add('absorb'); };
  }

  banner(step: number) {
    const es = i18n.lang === 'es';
    const next = [es ? 'Encuentra las pistas' : 'Find the clues', es ? 'Conecta las pistas en el tablero' : 'Connect the clues on the board', es ? 'Responde el desafío' : 'Answer the challenge', es ? 'Recorre la reconstrucción' : 'Explore the reconstruction'][step - 1] ?? '';
    const el = h('div', { class: 'banner' }, h('div', { class: 'b1' }, step >= 4 ? (es ? '¡MISIÓN COMPLETADA!' : 'MISSION COMPLETE!') : (es ? `¡PASO ${step} COMPLETADO!` : `STEP ${step} COMPLETE!`)), h('div', { class: 'b2' }, (es ? 'Ahora: ' : 'Next: ') + next));
    document.getElementById('ui')!.appendChild(el);
    this.game.audio.success();
    setTimeout(() => el.remove(), 2600);
  }

  toast(msg: string, kind: 'info' | 'good' | 'warn') {
    const el = h('div', { class: `toast panel ${kind}` }, msg);
    this.toastBox.appendChild(el);
    while (this.toastBox.children.length > 3) this.toastBox.firstChild!.remove();
    setTimeout(() => el.remove(), 3200);
  }

  scanFx() {
    this.scanEl.classList.add('on');
    setTimeout(() => this.scanEl.classList.remove('on'), this.game.settings.reduceFlashes ? 600 : 1400);
  }

  private buildTouch() {
    const g = this.game;
    const stick = h('div', { class: 'stick hidden' }, h('div', { class: 'knob' }));
    document.addEventListener('joy', (e: any) => {
      const j = e.detail;
      stick.classList.toggle('hidden', !j.active);
      if (j.active) { stick.style.left = j.ox + 'px'; stick.style.top = j.oy + 'px'; (stick.firstChild as HTMLElement).style.transform = `translate(${j.x * 32}px, ${j.y * 32}px)`; }
    });
    const b = (label: string, fn: () => void) => h('button', { on: { click: (e: Event) => { e.stopPropagation(); g.audio.unlock(); fn(); } } }, label);
    let running = false;
    const runBtn = b(i18n.lang === 'es' ? 'Correr' : 'Run', () => { running = !running; g.input.setTouchHeld('run', running); runBtn.style.borderColor = running ? 'var(--cyan)' : ''; });
    this.touch = h('div', { id: 'touch', class: 'hidden' }, stick,
      h('div', { class: 'tbtns' }, b('◎ Q', () => g.input.tap('scan')), b('E', () => g.input.tap('interact')), b('⤒', () => g.input.tap('jump')), runBtn, b('⌄', () => g.input.tap('crouch')), b('⌗', () => g.input.tap('board'))),
      h('div', { class: 'ttop' }, b(t('map'), () => g.input.tap('map')), b(t('files'), () => g.input.tap('files')), b('II', () => g.input.tap('pause'))));
    document.getElementById('ui')!.appendChild(this.touch);
  }
}

