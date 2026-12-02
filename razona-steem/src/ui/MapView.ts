/** Mapa holográfico 3D: usa la escena real del campus vista desde una cámara orbital. */
import * as THREE from 'three';
import type { Game } from '../core/Game';
import { SECTORS, toWorld, m, type SectorId } from '../world/CampusLayout';
import { L, t, i18n } from '../systems/I18n';
import { h } from './dom';

const SECTOR_NAMES: Record<SectorId, { es: string; en: string }> = {
  S01: { es: '01 · Central de Operaciones', en: '01 · Operations Centre' },
  S02: { es: '02 · Laboratorio Alpha', en: '02 · Laboratory Alpha' },
  S03: { es: '03 · Laboratorio Beta', en: '03 · Laboratory Beta' },
  S04: { es: '04 · Laboratorio Omega', en: '04 · Laboratory Omega' },
  S05: { es: '05 · Archivo Histórico', en: '05 · Historical Archive' },
  S06: { es: '06 · Centro de Entrenamiento', en: '06 · Training Centre' },
  S07: { es: '07 · Núcleo NULL', en: '07 · NULL Core' },
};
export { SECTOR_NAMES };

export class MapView {
  private ui: HTMLElement | null = null;
  private labels: { el: HTMLElement; pos: THREE.Vector3 }[] = [];
  private yaw = 0.3; private pitch = 1.05; private dist = 150;
  private group = new THREE.Group();
  private youBeam: THREE.Mesh;

  constructor(private game: Game) {
    for (const s of SECTORS) {
      const w = toWorld(s.cx, s.cy);
      const ring = new THREE.Mesh(new THREE.RingGeometry(m(s.radius) * 0.55, m(s.radius) * 0.55 + 0.6, 48), new THREE.MeshBasicMaterial({ color: s.color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(w.x, 0.5, w.z); this.group.add(ring);
    }
    this.youBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xf0f6ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.youBeam.position.y = 20; this.group.add(this.youBeam);
    this.group.visible = false;
    game.r.scene.add(this.group);
  }

  open() {
    const g = this.game;
    g.r.setTimeOfDay('night');
    this.group.visible = true;
    this.youBeam.position.set(g.player.pos.x, 20, g.player.pos.z);
    const unlocked = (s: SectorId) => !(SECTORS.find(x => x.id === s)!.lockedUntil && g.state.rewards.codes.length < 3);
    const travel = (s: SectorId) => { if (g.fastTravel(s)) { g.toast(`${t('fastTravel')}: ${L(SECTOR_NAMES[s])}`, 'good'); g.closeMap(); } };
    const labelsBox = h('div', { class: 'labels' });
    this.labels = [];
    for (const s of SECTORS) {
      const w = toWorld(s.cx, s.cy);
      const ok = unlocked(s.id);
      const el = h('button', { class: `mlabel ${ok ? '' : 'locked'}`, style: `border-left:3px solid ${s.color}`, on: { click: () => ok ? travel(s.id) : g.toast(t('nullLocked'), 'warn') } }, (ok ? '' : '🔒 ') + L(SECTOR_NAMES[s.id]));
      labelsBox.appendChild(el); this.labels.push({ el, pos: new THREE.Vector3(w.x, 6, w.z) });
    }
    const you = h('div', { class: 'mlabel you' }, '▼ ' + t('you'));
    labelsBox.appendChild(you); this.labels.push({ el: you, pos: new THREE.Vector3(g.player.pos.x, 4, g.player.pos.z) });
    if (g.mission && g.mission.prog.phase <= 3) {
      const tg = h('div', { class: 'mlabel target' }, '⚠ ' + (i18n.lang === 'es' ? 'Anomalía' : 'Anomaly'));
      labelsBox.appendChild(tg); this.labels.push({ el: tg, pos: g.mission.anomalyPos.clone().setY(8) });
    }
    if (g.mission) for (const e of g.mission.evidences) if (e.group.visible && !g.mission.prog.collected.includes(e.def.id)) {
      const el = h('div', { class: 'mlabel', style: 'border-color:var(--alpha);color:var(--alpha)' }, '◆ ' + e.def.id);
      labelsBox.appendChild(el); this.labels.push({ el, pos: e.group.position.clone().setY(3) });
    }
    const legend = h('div', { class: 'legend-box panel' }, h('h3', { style: 'margin-top:0' }, t('fastTravel')),
      ...SECTORS.map(s => h('button', { class: 'btn', disabled: !unlocked(s.id), on: { click: () => travel(s.id) } }, h('span', null, L(SECTOR_NAMES[s.id])), h('span', { style: `color:${s.color}` }, unlocked(s.id) ? '●' : '🔒'))),
      h('button', { class: 'btn primary', style: 'width:100%;margin-top:8px', on: { click: () => g.closeMap() } }, t('close') + ' (M / Esc)'));
    this.ui = h('div', { id: 'map-ui' }, labelsBox, h('div', { class: 'head panel' }, h('h2', null, (i18n.lang === 'es' ? 'MAPA HOLOGRÁFICO' : 'HOLOGRAPHIC MAP')), h('div', { class: 'meta' }, t('mapHelp'))), legend);
    document.getElementById('ui')!.appendChild(this.ui);
    // rotación / zoom
    const canvas = g.r.canvas;
    let drag = false, lx = 0, ly = 0;
    this.onDown = (e: PointerEvent) => { drag = true; lx = e.clientX; ly = e.clientY; };
    this.onMove = (e: PointerEvent) => { if (!drag) return; this.yaw -= (e.clientX - lx) * 0.005; this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - ly) * 0.004, 0.35, 1.45); lx = e.clientX; ly = e.clientY; };
    this.onUp = () => { drag = false; };
    this.onWheel = (e: WheelEvent) => { this.dist = THREE.MathUtils.clamp(this.dist * (1 + Math.sign(e.deltaY) * 0.1), 50, 260); };
    canvas.addEventListener('pointerdown', this.onDown); window.addEventListener('pointermove', this.onMove); window.addEventListener('pointerup', this.onUp); canvas.addEventListener('wheel', this.onWheel, { passive: true });
  }
  private onDown: any; private onMove: any; private onUp: any; private onWheel: any;

  close() {
    this.ui?.remove(); this.ui = null; this.group.visible = false;
    const c = this.game.r.canvas;
    c.removeEventListener('pointerdown', this.onDown); window.removeEventListener('pointermove', this.onMove); window.removeEventListener('pointerup', this.onUp); c.removeEventListener('wheel', this.onWheel);
    this.game.r.setTimeOfDay('day');
  }

  update(_dt: number) {
    const cam = this.game.r.camera;
    const c = new THREE.Vector3(0, 0, 8);
    cam.position.set(c.x + Math.sin(this.yaw) * Math.cos(this.pitch) * this.dist, Math.sin(this.pitch) * this.dist, c.z + Math.cos(this.yaw) * Math.cos(this.pitch) * this.dist);
    cam.lookAt(c);
    cam.updateMatrixWorld();
    const W = window.innerWidth, H = window.innerHeight;
    for (const l of this.labels) {
      const p = l.pos.clone().project(cam);
      const vis = p.z < 1;
      l.el.style.display = vis ? '' : 'none';
      l.el.style.left = ((p.x + 1) / 2) * W + 'px'; l.el.style.top = ((1 - p.y) / 2) * H + 'px';
    }
    this.youBeam.rotation.y += 0.02;
  }
}
