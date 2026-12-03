/**
 * HUD mínimo: una sola barra de objetivo (capítulo + qué hacer + progreso), minimapa y,
 * solo cuando hace falta, la integridad. Las tarjetas de capítulo cuentan la historia en orden.
 */
import type { Game } from '../core/Game';
import { i18n, t, L } from '../systems/I18n';
import { keyLabel } from '../systems/Settings';
import { Minimap, type MapMarker } from './Minimap';
import { h } from './dom';
import { LEVELS, currentTask } from '../systems/Levels';
import type { PerfMonitor } from '../systems/Perf';
import type { View } from '../render/View';

type L2 = { es: string; en: string };
export interface Chapter { n: number; title: L2; story: L2; goal: L2 }

/** La trama, en orden cronológico. */
export const CHAPTERS: Chapter[] = [
  { n: 1, title: { es: 'La alarma', en: 'The alarm' },
    story: { es: 'NULL alteró la historia de una aldea antigua. La anomalía está en las canchas del colegio.', en: 'NULL altered the history of an ancient village. The anomaly is on the school courts.' },
    goal: { es: 'Ve a las canchas (sigue la flecha)', en: 'Go to the courts (follow the arrow)' } },
  { n: 2, title: { es: 'Las pistas', en: 'The clues' },
    story: { es: 'NULL dispersó las 7 pistas por todo el colegio. Sigue la flecha naranja: te dice a dónde ir.', en: 'NULL scattered the 7 clues all over the school. Follow the orange arrow: it tells you where to go.' },
    goal: { es: 'Encuentra las pistas', en: 'Find the clues' } },
  { n: 3, title: { es: 'La verdad', en: 'The truth' },
    story: { es: 'Con las pistas reunidas, demuestra qué pasó de verdad y desmiente a NULL.', en: 'With the clues gathered, prove what really happened and expose NULL.' },
    goal: { es: 'Une las pistas en el tablero', en: 'Link the clues on the board' } },
  { n: 4, title: { es: 'El desafío de NULL', en: "NULL's challenge" },
    story: { es: 'NULL se resiste y te pone a prueba. Razona bien para vencerlo.', en: 'NULL resists and puts you to the test. Reason well to defeat it.' },
    goal: { es: 'Responde las preguntas', en: 'Answer the questions' } },
  { n: 5, title: { es: 'Epílogo', en: 'Epilogue' },
    story: { es: 'La verdad está restaurada. Así era la aldea.', en: 'The truth is restored. This is what the village was like.' },
    goal: { es: 'Recorre la aldea reconstruida', en: 'Walk through the rebuilt village' } },
];

export class Hud {
  root: HTMLElement;
  private bar!: HTMLElement;
  private barText!: HTMLElement;
  private barChap!: HTMLElement;
  private barKeys!: HTMLElement;
  private barProg!: HTMLElement;
  private minimap = new Minimap();
  private perfEl!: HTMLElement;
  private dialogEl: HTMLElement | null = null;
  private toastBox: HTMLElement;
  private scanEl: HTMLElement;
  private touch: HTMLElement | null = null;
  private integEl!: HTMLElement;
  private integFill!: HTMLElement;
  private integVal = -1;
  private hurtEl!: HTMLElement;
  private barKey = '';
  private mmT = 0;
  private lastChapter: number | undefined;
  moved = false;

  constructor(private game: Game) {
    this.root = h('div', { id: 'hud', class: 'layer hidden' });
    this.toastBox = h('div', { id: 'toast', 'aria-live': 'polite' });
    this.scanEl = h('div', { id: 'scan-fx' });
    document.getElementById('ui')!.append(this.root, this.toastBox, this.scanEl);
    this.rebuild();
    if (game.input.usingTouch) this.buildTouch();
  }

  rebuild() {
    this.root.innerHTML = '';
    const menuBtn = h('button', { class: 'ob-menu', 'aria-label': i18n.lang === 'es' ? 'Menú' : 'Menu', on: { click: () => this.game.openPause() } }, h('i'), h('i'), h('i'));
    this.barChap = h('div', { class: 'ob-chap' });
    this.barText = h('div', { class: 'ob-text' });
    this.barProg = h('div', { class: 'ob-prog' });
    this.barKeys = h('div', { class: 'ob-keys' });
    this.bar = h('div', { class: 'objbar', role: 'status' }, menuBtn, h('div', { class: 'ob-main', on: { click: () => this.barAction() } }, this.barChap, this.barText), this.barProg, this.barKeys);
    const mm = h('div', { class: 'minimap', title: t('map'), on: { click: () => this.game.openMap() } }, this.minimap.canvas);
    this.integFill = h('i');
    this.integEl = h('div', { class: 'integrity hidden', role: 'meter' }, h('span', null, i18n.lang === 'es' ? 'INTEGRIDAD' : 'INTEGRITY'), h('div', { class: 'ibar' }, this.integFill));
    this.hurtEl = h('div', { class: 'hurt' });
    this.perfEl = h('div', { class: 'perf' });
    this.root.append(this.bar, mm, this.integEl, this.hurtEl, this.perfEl);
    this.barKey = ''; this.integVal = -1;
  }

  show(v: boolean) { this.root.classList.toggle('hidden', !v); this.touch?.classList.toggle('hidden', !v); }

  /** Capítulo actual según el avance de la misión. */
  chapterIndex(): number {
    const m = this.game.mission; if (!m) return 0;
    const p = m.prog;
    if (p.completed) return 4;
    if (p.phase <= 2) return 0;
    if (p.phase <= 4) return 1;
    if (p.phase <= 6) return 2;
    return 3;
  }

  private barAction() {
    const m = this.game.mission; if (!m) return;
    if (this.game.levelsOn && !m.prog.completed) { const k = currentTask(this.game)?.task?.kind; if (k === 'board') this.game.openBoard(); else if (k === 'quiz') this.game.openGate(); else if (k === 'challenge' && m.prog.phase === 7) this.game.startChallenge(); else this.game.lumiHelp(); return; }
    if (m.prog.phase === 5 || m.prog.phase === 6) this.game.openBoard();
    else if (m.prog.phase === 7 && !m.prog.completed) this.game.startChallenge();
  }

  update(dt: number) {
    const g = this.game, m = g.mission, es = i18n.lang === 'es', k = g.settings.keys, touch = g.input.usingTouch;
    if (m) {
      const ci = this.chapterIndex(), ch = CHAPTERS[ci], p = m.prog;
      const threat = g.mobs.list.some(mb => (mb.state === 'chase' || mb.state === 'alert') && Math.hypot(mb.x - g.player.pos.x, mb.z - g.player.pos.z) < 9);
      let text = ch.goal[i18n.lang], prog = '', keys: [string, string][] = [];
      if (ci === 0) keys = [[touch ? '✋' : 'WASD', es ? 'moverse' : 'move']];
      if (ci === 1) {
        prog = `${p.collected.length}/${m.def.evidences.length}`;
        const nc = g.nextClue();
        if (nc) {
          const place = nc.e.def.place ? L(nc.e.def.place) : '';
          if (nc.hidden) {
            if (nc.d > 10) { text = es ? `Pista oculta en ${place} → ve allí` : `Hidden clue at ${place} → go there`; keys = [['➜', es ? 'sigue la flecha' : 'follow arrow']]; }
            else { text = es ? 'Pulsa el escáner junto al «?» para revelar la pista' : 'Use the scanner next to the «?» to reveal the clue'; keys = [[touch ? (es ? 'Escáner' : 'Scan') : keyLabel(k.scan), es ? 'escanear' : 'scan']]; }
          } else if (nc.d > 4) { text = es ? `Ve a: ${place}` : `Go to: ${place}`; keys = [['➜', es ? 'sigue la flecha' : 'follow arrow']]; }
          else { text = es ? `Examina «${L(nc.e.def.title)}»` : `Examine «${L(nc.e.def.title)}»`; keys = [[touch ? (es ? 'Usar' : 'Use') : keyLabel(k.interact), es ? 'examinar' : 'examine']]; }
        }
      }
      if (ci === 2) {
        const fl = g.reportFlags();
        if (fl < 3) { text = es ? 'Marca las 3 frases FALSAS del informe ARCH-7' : 'Flag the 3 FALSE statements in the ARCH-7 report'; prog = `${fl}/3`; keys = [[touch ? (es ? 'Usar' : 'Use') : keyLabel(k.interact), es ? 'abrir informe' : 'open report']]; }
        else keys = [[touch ? (es ? 'Tablero' : 'Board') : keyLabel(k.board), es ? 'abrir tablero' : 'open board']];
      }
      if (ci === 3) { prog = `${Math.min(p.answers.length, 5)}/5`; keys = [['▸', es ? 'clic aquí' : 'click here']]; }
      let chapLabel = '';
      const ct = g.levelsOn && !p.completed ? currentTask(g) : null;
      if (ct?.task) {
        // modo niveles: «NIVEL n/9 · título» + la tarea actual (en orden) + progreso del nivel
        const tk = ct.task, I = touch ? (es ? 'Usar' : 'Use') : keyLabel(k.interact), S = touch ? (es ? 'Escáner' : 'Scan') : keyLabel(k.scan);
        chapLabel = `${es ? 'NIVEL' : 'LEVEL'} ${ct.level.n}/${LEVELS.length} · ${ct.level.title[i18n.lang].toUpperCase()}`;
        text = tk.text[i18n.lang]; prog = `${ct.done}/${ct.level.tasks.length}`;
        const tg = g.objectiveTarget(), d = tg ? Math.hypot(tg.x - g.player.pos.x, tg.z - g.player.pos.z) : 0;
        const far = tg && d > (tk.kind === 'reveal' ? 6 : 4);
        if (far) keys = [['➜', es ? 'sigue la flecha' : 'follow arrow']];
        else if (tk.kind === 'reveal') keys = [[S, es ? 'escanear' : 'scan']];
        else if (tk.kind === 'board') keys = [[touch ? (es ? 'Tablero' : 'Board') : keyLabel(k.board), es ? 'abrir tablero' : 'open board']];
        else if (tk.kind === 'talk') keys = [[I, es ? 'hablar' : 'talk']];
        else if (tk.kind === 'quiz') keys = [[I, es ? 'responder' : 'answer']];
        else if (tk.kind === 'go') keys = [['➜', es ? 'sigue a Lumi' : 'follow Lumi']];
        else keys = [[I, tk.kind === 'collect' ? (es ? 'examinar' : 'examine') : (es ? 'abrir' : 'open')]];
        if (tk.kind === 'flags') prog = `${g.reportFlags()}/3`;
        if (tk.kind === 'challenge') prog = `${Math.min(p.answers.length, 5)}/5`;
      }
      if (threat) { text = es ? '¡Criatura NULL! Purifícala con el escáner' : 'NULL creature! Purify it with the scanner'; keys = [[keyLabel(k.scan), es ? 'escanear' : 'scan']]; }
      if (!touch && !threat) keys.push([keyLabel(k.help), 'Lumi']);
      const key = `${chapLabel}|${ci}|${text}|${prog}|${keys.join()}|${i18n.lang}|${threat}`;
      if (key !== this.barKey) {
        this.barKey = key;
        this.barChap.textContent = chapLabel ? chapLabel : ci < 4 ? `${es ? 'CAPÍTULO' : 'CHAPTER'} ${ch.n} · ${ch.title[i18n.lang].toUpperCase()}` : ch.title[i18n.lang].toUpperCase();
        if (this.barText.textContent !== text && !threat && g.mode === 'play') setTimeout(() => g.lumi.sayOnce(text), 900); // Lumi lo repite junto al jugador
        this.barText.textContent = text;
        this.barProg.textContent = prog; this.barProg.classList.toggle('hidden', !prog);
        this.barKeys.innerHTML = ''; this.barKeys.append(...keys.map(([a, b]) => h('span', null, h('kbd', null, a), b)));
        this.bar.classList.toggle('alert', threat);
        this.bar.classList.toggle('clickable', !g.levelsOn && (ci === 2 || ci === 3));
      }
      // nueva etapa de la historia → tarjeta de capítulo (espera a que no haya paneles abiertos)
      if (ci !== this.lastChapter && !g.modal && !document.querySelector('.modal') && g.mode === 'play') {
        if ((this.lastChapter === undefined || ci > this.lastChapter) && !g.levelsOn) this.chapterCard(ci, this.lastChapter !== undefined);
        this.lastChapter = ci;
      }
    } else if (this.barKey !== 'free' + i18n.lang) {
      this.barKey = 'free' + i18n.lang;
      this.barChap.textContent = 'HISTORY PROTOCOL'; this.barText.textContent = es ? 'Exploración libre' : 'Free exploration'; this.barProg.textContent = ''; this.barKeys.innerHTML = '';
    }
    // minimapa (≈15 Hz)
    this.mmT += dt;
    if (this.mmT > 0.066) {
      this.mmT = 0;
      const markers: MapMarker[] = [];
      if (m) {
        if (m.prog.phase <= 3) markers.push({ x: m.anomalyPos.x, z: m.anomalyPos.z, color: '#FF8A34', kind: 'target' });
        for (const e of m.evidences) if (e.visible && !m.prog.collected.includes(e.def.id)) markers.push({ x: e.pos.x, z: e.pos.z, color: '#F2A33A', kind: 'evidence' });
      }
      this.minimap.draw(g.player.pos.x, g.player.pos.z, g.player.facing, 0, markers, 1.2);
    }
  }

  /** Tarjeta de capítulo: aparece grande, cuenta la historia en una frase y se encoge hacia la barra. */
  chapterCard(ci: number, afterComplete: boolean) {
    const es = i18n.lang === 'es', ch = CHAPTERS[ci];
    document.querySelectorAll('.chapcard').forEach(e => e.remove());
    const el = h('div', { class: 'chapcard' },
      afterComplete ? h('div', { class: 'cc-done' }, '✓ ', es ? 'Capítulo completado' : 'Chapter complete') : '',
      h('div', { class: 'cc-n' }, ci < 4 ? `${es ? 'CAPÍTULO' : 'CHAPTER'} ${ch.n}` : ''),
      h('div', { class: 'cc-title' }, ch.title[i18n.lang]),
      h('p', { class: 'cc-story' }, ch.story[i18n.lang]));
    document.getElementById('ui')!.appendChild(el);
    afterComplete ? this.game.audio.success() : this.game.audio.reveal();
    const hold = this.game.settings.reduceMotion ? 2200 : 3400;
    document.body.classList.add('cine');
    setTimeout(() => {
      document.body.classList.remove('cine');
      if (!el.isConnected) return;
      const tr = this.bar.getBoundingClientRect(), r = el.getBoundingClientRect();
      const tx = tr.left + tr.width / 2 - (r.left + r.width / 2), ty = tr.top + tr.height / 2 - (r.top + r.height / 2);
      const sc = Math.max(0.12, Math.min(tr.width / r.width, tr.height / r.height));
      const a = el.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(${sc})`, opacity: 0.2 },
      ], { duration: this.game.settings.reduceMotion ? 1 : 650, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' });
      a.onfinish = () => { el.remove(); this.pulseBar(); if (ci === 3 && !this.game.showcase && !this.game.modal) this.game.startChallenge(); };
    }, hold);
  }

  private pulseBar() { this.bar.classList.remove('absorb'); void this.bar.offsetWidth; this.bar.classList.add('absorb'); }

  updatePerf(p: PerfMonitor, r: View) {
    if (!this.game.settings.showFps || this.root.classList.contains('hidden')) { if (this.perfEl.textContent) this.perfEl.textContent = ''; return; }
    if (Math.random() < 0.05) { p.compute(); this.perfEl.textContent = `${p.fps.toFixed(0)} FPS · ${r.profile}`; }
  }

  /** Subtítulo de IRIS: una línea abajo, avanza sola; clic o Enter la adelantan. */
  dialog(lines: string[], done?: () => void, who?: { name: string; role: string; id: string }) {
    this.dialogEl?.remove();
    let i = 0, timer = 0;
    const txt = h('span', { class: 'txt' });
    const el = h('div', { id: 'dialog', role: 'status', 'aria-live': 'polite', class: who ? 'npc npc-' + who.id : '' },
      who ? h('span', { class: 'who' }, who.name, h('small', null, who.role)) : h('span', { class: 'who' }, 'LUMI'), txt);
    this.dialogEl = el;
    document.getElementById('ui')!.appendChild(el);
    const show = () => {
      if (!this.game.settings.subtitles) el.style.opacity = '0';
      txt.textContent = lines[i];
      if (!who) this.game.speak(lines[i]);
      clearTimeout(timer); timer = window.setTimeout(() => { if (el.isConnected) advance(); }, Math.max(3000, lines[i].length * 55));
    };
    const advance = () => {
      clearTimeout(timer); i++;
      if (i >= lines.length) { el.remove(); window.removeEventListener('keydown', onKey, true); if (this.dialogEl === el) this.dialogEl = null; done?.(); return; }
      show();
    };
    const onKey = (e: KeyboardEvent) => { if (!el.isConnected) { window.removeEventListener('keydown', onKey, true); return; } if (e.key === 'Enter' && !this.game.modal) { e.preventDefault(); e.stopPropagation(); advance(); } };
    el.onclick = advance;
    window.addEventListener('keydown', onKey, true);
    show();
  }

  private lumiEl: HTMLElement | null = null;
  /** Menú de conversación con Lumi: no bloquea el juego; 1–6 o clic para elegir, Esc o H para cerrar. */
  lumiMenu(opts: { icon: string; label: string; fn: () => void }[]) {
    if (this.lumiEl) { this.closeLumiMenu(); return; }
    const es = i18n.lang === 'es';
    const close = () => this.closeLumiMenu();
    const el = h('div', { id: 'lumimenu', role: 'menu', 'aria-label': 'Lumi' },
      h('div', { class: 'lm-head' }, h('span', { class: 'lm-orb' }), h('div', null, h('b', null, 'LUMI'), h('span', null, es ? '¿En qué te ayudo?' : 'How can I help?')),
        h('button', { class: 'lm-x', 'aria-label': es ? 'Cerrar' : 'Close', on: { click: close } }, '✕')),
      h('div', { class: 'lm-opts' }, ...opts.map((o, i) => h('button', { class: 'lm-opt', role: 'menuitem', style: `animation-delay:${i * 45}ms`, on: { click: (e: Event) => { e.stopPropagation(); close(); o.fn(); } } },
        h('span', { class: 'lm-ico' }, o.icon), h('span', null, o.label), this.game.input.usingTouch ? null : h('kbd', null, String(i + 1))))));
    const onKey = (e: KeyboardEvent) => {
      if (!el.isConnected) { window.removeEventListener('keydown', onKey, true); return; }
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= opts.length) { e.preventDefault(); e.stopPropagation(); close(); opts[n - 1].fn(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    };
    window.addEventListener('keydown', onKey, true);
    (el as any)._off = () => window.removeEventListener('keydown', onKey, true);
    document.getElementById('ui')!.appendChild(el);
    this.lumiEl = el;
  }
  closeLumiMenu() { if (!this.lumiEl) return; (this.lumiEl as any)._off?.(); const el = this.lumiEl; this.lumiEl = null; el.classList.add('out'); setTimeout(() => el.remove(), 180); }

  setIntegrity(v: number, show: boolean) {
    // solo se ve cuando importa: hay criaturas y has recibido daño
    this.integEl.classList.toggle('hidden', !show || v >= 99.5);
    const r = Math.round(v);
    if (r === this.integVal) return;
    this.integVal = r;
    this.integFill.style.width = r + '%';
    this.integEl.classList.toggle('low', r < 35);
  }
  hurtFlash() { this.hurtEl.classList.remove('on'); void this.hurtEl.offsetWidth; this.hurtEl.classList.add('on'); }

  /** (Compatibilidad) La barra de objetivo ya incluye las teclas; no hay avisos aparte. */
  updateHint() { /* sin avisos duplicados */ }

  /** La pista recogida vuela hasta la barra de objetivo. */
  flyToMission(x: number, y: number, label: string) {
    const el = h('div', { class: 'flychip' }, h('span', { class: 'fc-ico' }, '◆'), label);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    document.getElementById('ui')!.appendChild(el);
    const tr = this.barProg.getBoundingClientRect().width ? this.barProg.getBoundingClientRect() : this.bar.getBoundingClientRect();
    const tx = tr.left + tr.width / 2 - x, ty = tr.top + tr.height / 2 - y;
    const a = el.animate([
      { transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%, -120%) scale(1.05)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -120%) scale(1)', opacity: 1, offset: 0.5 },
      { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(.3)`, opacity: 0.2 },
    ], { duration: this.game.settings.reduceMotion ? 1 : 1200, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    a.onfinish = () => { el.remove(); this.pulseBar(); };
  }

  toast(msg: string, kind: 'info' | 'good' | 'warn') {
    // el mismo aviso repetido no se apila: se reinicia el existente
    for (const c of Array.from(this.toastBox.children)) if (c.textContent === msg) c.remove();
    const el = h('div', { class: `toast panel ${kind}` }, msg);
    this.toastBox.appendChild(el);
    while (this.toastBox.children.length > 2) this.toastBox.firstChild!.remove();
    setTimeout(() => el.remove(), 2800);
  }

  scanFx() {
    this.scanEl.classList.add('on');
    setTimeout(() => this.scanEl.classList.remove('on'), this.game.settings.reduceFlashes ? 600 : 1200);
  }

  private buildTouch() {
    const g = this.game;
    const stick = h('div', { class: 'stick hidden' }, h('div', { class: 'knob' }));
    document.addEventListener('joy', (e: any) => {
      const j = e.detail;
      stick.classList.toggle('hidden', !j.active);
      if (j.active) { stick.style.left = j.ox + 'px'; stick.style.top = j.oy + 'px'; (stick.firstChild as HTMLElement).style.transform = `translate(${j.x * 32}px, ${j.y * 32}px)`; }
    });
    // pointerdown (no click): iOS no genera «click» mientras otro dedo está en el joystick.
    const b = (label: string, cls: string, fn: () => void) => {
      let lastPD = 0;
      const el = h('button', { class: cls, on: {
        pointerdown: (e: Event) => { e.preventDefault(); e.stopPropagation(); lastPD = performance.now(); el.classList.add('press'); setTimeout(() => el.classList.remove('press'), 160); g.audio.unlock(); fn(); },
        click: (e: Event) => { e.stopPropagation(); if (performance.now() - lastPD > 600) { g.audio.unlock(); fn(); } },
      } }, label);
      return el;
    };
    const es = i18n.lang === 'es';
    this.touch = h('div', { id: 'touch', class: 'hidden' }, stick,
      h('div', { class: 'tbtns' },
        b(es ? 'Usar' : 'Use', 'big', () => g.input.tap('interact')),
        b(es ? 'Escáner' : 'Scan', 'big scan', () => g.input.tap('scan')),
        b(es ? 'Tablero' : 'Board', '', () => g.input.tap('board')),
        b('✦ Lumi', 'lumi', () => g.input.tap('help'))));
    document.getElementById('ui')!.appendChild(this.touch);
  }
}
