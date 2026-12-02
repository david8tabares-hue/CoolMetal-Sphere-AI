/** Interfaz de exploración: misión, minimapa, herramientas, interacción, IRIS, avisos y controles táctiles. */
import type { Game } from '../core/Game';
import { L, t, i18n, PHASES } from '../systems/I18n';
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
    this.root.append(this.missionBox, mm, tools, this.interactBox, this.reticle, this.perfEl);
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
        const obj = this.objective();
        this.missionBox.append(
          h('div', { class: 'code' }, `EXPEDIENTE ALPHA · ${m.def.id} · ${t('phase')} ${p.phase}/10`),
          h('div', { class: 'title' }, L(m.def.title)),
          h('div', { class: 'obj' }, obj),
          p.phase >= 3 && p.phase <= 6 ? h('div', { class: 'meta', style: 'margin-top:6px' }, `${t('evidenceLbl')}: ${p.collected.length}/${ess.length}${visibleEss.length < ess.length ? ` · ${ess.length - visibleEss.length} ?` : ''}`) : '',
          h('div', { class: 'phasebar', 'aria-hidden': 'true' }, ...PHASES.map((_, i) => h('i', { class: i < p.phase ? 'on' : '' }))));
      } else {
        this.missionBox.append(h('div', { class: 'code' }, 'HISTORY PROTOCOL'), h('div', { class: 'title' }, i18n.lang === 'es' ? 'Exploración libre' : 'Free exploration'),
          h('div', { class: 'obj' }, i18n.lang === 'es' ? 'Visita la Central de Operaciones para elegir una investigación.' : 'Visit the Operations Centre to choose an investigation.'));
      }
    }
    // Interacción
    const it = g.nearest;
    if (it && !g.modal) {
      this.interactBox.classList.remove('hidden');
      this.interactBox.innerHTML = '';
      this.interactBox.append(h('kbd', null, keyLabel(g.settings.keys.interact)), h('span', null, `${it.kind === 'evidence' ? t('examine') : t('interact')}: ${L(it.label)}`));
      this.reticle.classList.remove('hidden');
      (this.reticle.lastChild as HTMLElement).textContent = it.kind === 'evidence' ? it.id : '';
    } else { this.interactBox.classList.add('hidden'); this.reticle.classList.add('hidden'); }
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

