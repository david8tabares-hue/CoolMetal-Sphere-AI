/** Mapa holográfico: vista completa del campus 2D (misma geometría del juego) con zoom, arrastre y viaje rápido. */
import type { Game } from '../core/Game';
import { SECTORS, toWorld, m, type SectorId } from '../world/CampusLayout';
import { L, t, i18n } from '../systems/I18n';
import { T } from '../render/Toon';
import { h } from './dom';

export const SECTOR_NAMES: Record<SectorId, { es: string; en: string }> = {
  S01: { es: '01 · Central de Operaciones', en: '01 · Operations Centre' },
  S02: { es: '02 · Laboratorio Alpha', en: '02 · Laboratory Alpha' },
  S03: { es: '03 · Laboratorio Beta', en: '03 · Laboratory Beta' },
  S04: { es: '04 · Laboratorio Omega', en: '04 · Laboratory Omega' },
  S05: { es: '05 · Archivo Histórico', en: '05 · Historical Archive' },
  S06: { es: '06 · Centro de Entrenamiento', en: '06 · Training Centre' },
  S07: { es: '07 · Núcleo NULL', en: '07 · NULL Core' },
};

export class MapView {
  private ui: HTMLElement | null = null;
  private labels: { el: HTMLElement; x: number; z: number; h: number }[] = [];
  private saved = { x: 0, z: 0, zoom: 1.6 };
  private handlers: [EventTarget, string, any][] = [];

  constructor(private game: Game) {}

  open() {
    const g = this.game, v = g.v;
    this.saved = { ...v.cam };
    v.tint = 'holo';
    v.cam.x = g.campus.center.x + 6; v.cam.z = g.campus.center.z;
    v.cam.zoom = Math.min(window.innerWidth / (190 * 16), window.innerHeight / (190 * 16)) * 1.15;
    const unlocked = (s: SectorId) => !(SECTORS.find(x => x.id === s)!.lockedUntil && g.state.rewards.codes.length < 3);
    const travel = (s: SectorId) => { if (g.fastTravel(s)) { g.toast(`${t('fastTravel')}: ${L(SECTOR_NAMES[s])}`, 'good'); g.closeMap(); } };
    const labelsBox = h('div', { class: 'labels' });
    this.labels = [];
    for (const s of SECTORS) {
      const w = toWorld(s.cx, s.cy), ok = unlocked(s.id);
      const el = h('button', { class: `mlabel ${ok ? '' : 'locked'}`, style: `border-color:${s.color}`, on: { click: () => (ok ? travel(s.id) : g.toast(t('nullLocked'), 'warn')) } }, (ok ? '' : '🔒 ') + L(SECTOR_NAMES[s.id]));
      labelsBox.appendChild(el); this.labels.push({ el, x: w.x, z: w.z, h: 6 });
    }
    const you = h('div', { class: 'mlabel you' }, '▼ ' + t('you'));
    labelsBox.appendChild(you); this.labels.push({ el: you, x: g.player.pos.x, z: g.player.pos.z, h: 3 });
    if (g.mission && g.mission.prog.phase <= 3) {
      const tg = h('div', { class: 'mlabel target' }, '⚠ ' + (i18n.lang === 'es' ? 'Anomalía' : 'Anomaly'));
      labelsBox.appendChild(tg); this.labels.push({ el: tg, x: g.mission.anomalyPos.x, z: g.mission.anomalyPos.z, h: 5 });
    }
    if (g.mission) for (const e of g.mission.evidences) if (e.visible && !g.mission.prog.collected.includes(e.def.id)) {
      const el = h('div', { class: 'mlabel ev' }, '◆ ' + e.def.id);
      labelsBox.appendChild(el); this.labels.push({ el, x: e.pos.x, z: e.pos.z, h: 2 });
    }
    const legend = h('div', { class: 'legend-box panel' }, h('h3', { style: 'margin-top:0' }, t('fastTravel')),
      ...SECTORS.map(s => h('button', { class: 'btn', disabled: !unlocked(s.id), on: { click: () => travel(s.id) } }, h('span', null, L(SECTOR_NAMES[s.id])), h('span', { style: `color:${s.color}` }, unlocked(s.id) ? '●' : '🔒'))),
      h('button', { class: 'btn primary', style: 'width:100%;margin-top:8px', on: { click: () => g.closeMap() } }, t('close') + ' (M / Esc)'));
    this.ui = h('div', { id: 'map-ui' }, labelsBox, h('div', { class: 'head panel' }, h('h2', null, i18n.lang === 'es' ? 'MAPA HOLOGRÁFICO' : 'HOLOGRAPHIC MAP'), h('div', { class: 'meta' }, i18n.lang === 'es' ? 'Arrastra para mover · rueda para ampliar · clic en un sector para viajar' : 'Drag to pan · wheel to zoom · click a sector to travel')), legend);
    document.getElementById('ui')!.appendChild(this.ui);
    const canvas = v.canvas;
    let drag = false, lx = 0, ly = 0;
    const on = (tg: EventTarget, ev: string, fn: any, opt?: any) => { tg.addEventListener(ev, fn, opt); this.handlers.push([tg, ev, fn]); };
    on(canvas, 'pointerdown', (e: PointerEvent) => { drag = true; lx = e.clientX; ly = e.clientY; });
    on(window, 'pointermove', (e: PointerEvent) => { if (!drag) return; v.cam.x -= (e.clientX - lx) / v.ppm; v.cam.z -= (e.clientY - ly) / v.ppm; lx = e.clientX; ly = e.clientY; });
    on(window, 'pointerup', () => { drag = false; });
    on(canvas, 'wheel', (e: WheelEvent) => { v.cam.zoom = Math.max(0.25, Math.min(2, v.cam.zoom * (1 - Math.sign(e.deltaY) * 0.1))); }, { passive: true });
  }

  close() {
    this.ui?.remove(); this.ui = null;
    for (const [tg, ev, fn] of this.handlers) tg.removeEventListener(ev, fn);
    this.handlers = [];
    const v = this.game.v; v.tint = 'day'; v.cam.zoom = this.saved.zoom;
    v.cam.x = this.game.player.pos.x; v.cam.z = this.game.player.pos.z;
    this.game.input.consumeClick();
  }

  update(_dt: number) {
    const v = this.game.v;
    this.game.input.consumeClick();
    for (const l of this.labels) {
      const s = v.toScreen(l.x, l.z, l.h);
      l.el.style.left = s.x + 'px'; l.el.style.top = s.y + 'px';
    }
  }

  /** Anillos de sector y baliza del jugador sobre el mundo (unidades de mundo). */
  drawWorld(ctx: CanvasRenderingContext2D) {
    const tt = this.game.elapsed;
    for (const s of SECTORS) {
      const w = toWorld(s.cx, s.cy), r = m(s.radius) * 0.55;
      ctx.strokeStyle = s.color; ctx.lineWidth = 4 * T.px; ctx.setLineDash([1.5, 1]); ctx.lineDashOffset = -tt * 3;
      ctx.beginPath(); ctx.ellipse(w.x, w.z, r, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    const p = this.game.player.pos;
    ctx.fillStyle = 'rgba(240,246,255,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.z, 2 + Math.sin(tt * 4) * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}
