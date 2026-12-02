/**
 * Interfaz de investigación: examinar (rotar/ampliar) el objeto en 3D, leer fragmentos,
 * marcarlos (dato clave / contradicción), guardar la evidencia y comparar fuentes.
 */
import * as THREE from 'three';
import { evidenceModel } from '../world/Props';
import { L, t, i18n } from '../systems/I18n';
import type { EvidenceDef, MissionDef } from '../systems/types';
import type { MissionProgress } from '../systems/GameState';
import { h, Modal } from './dom';

/** Un único renderer pequeño reutilizado por todos los visores (evita crear contextos WebGL). */
class Viewer {
  renderer: THREE.WebGLRenderer | null = null;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 4 / 3, 0.01, 50);
  obj: THREE.Object3D | null = null;
  rotX = 0.3; rotY = 0.6; dist = 2.2; raf = 0;
  constructor() {
    this.scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x203040, 1.6));
    const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(2, 3, 2); this.scene.add(d);
    const rim = new THREE.DirectionalLight(0x00e5ff, 1.5); rim.position.set(-2, 1, -2); this.scene.add(rim);
  }
  mount(container: HTMLElement, kind: string) {
    if (!this.renderer) {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    }
    const r = this.renderer;
    container.prepend(r.domElement);
    r.domElement.style.width = '100%'; r.domElement.style.height = '100%'; r.domElement.style.display = 'block';
    if (this.obj) this.scene.remove(this.obj);
    this.obj = evidenceModel(kind);
    const box = new THREE.Box3().setFromObject(this.obj); const c = box.getCenter(new THREE.Vector3()); const s = box.getSize(new THREE.Vector3()).length();
    this.obj.position.sub(c);
    const pivot = new THREE.Group(); pivot.add(this.obj); this.scene.add(pivot); this.obj = pivot;
    this.dist = Math.max(0.9, s * 1.5); this.rotX = 0.35; this.rotY = 0.6;
    let drag = false, lx = 0, ly = 0;
    const el = r.domElement;
    el.onpointerdown = e => { drag = true; lx = e.clientX; ly = e.clientY; el.setPointerCapture(e.pointerId); };
    el.onpointermove = e => { if (!drag) return; this.rotY += (e.clientX - lx) * 0.01; this.rotX = THREE.MathUtils.clamp(this.rotX + (e.clientY - ly) * 0.01, -1.3, 1.3); lx = e.clientX; ly = e.clientY; };
    el.onpointerup = () => { drag = false; };
    el.onwheel = e => { e.preventDefault(); this.dist = THREE.MathUtils.clamp(this.dist * (1 + Math.sign(e.deltaY) * 0.1), s * 0.5, s * 4); };
    el.tabIndex = 0; el.setAttribute('aria-label', t('rotateHelp'));
    el.onkeydown = e => { if (e.key === 'ArrowLeft') this.rotY -= 0.2; if (e.key === 'ArrowRight') this.rotY += 0.2; if (e.key === 'ArrowUp') this.rotX -= 0.2; if (e.key === 'ArrowDown') this.rotX += 0.2; if (e.key === '+') this.dist *= 0.9; if (e.key === '-') this.dist *= 1.1; };
    cancelAnimationFrame(this.raf);
    const loop = () => {
      if (!el.isConnected) return;
      const w = container.clientWidth, hh = container.clientHeight;
      if (w && hh && (el.width !== Math.floor(w * Math.min(2, devicePixelRatio)))) { r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(w, hh, false); this.camera.aspect = w / hh; this.camera.updateProjectionMatrix(); }
      if (!drag) this.rotY += 0.004;
      this.obj!.rotation.set(this.rotX, this.rotY, 0);
      this.camera.position.set(0, 0, this.dist); this.camera.lookAt(0, 0, 0);
      r.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }
}
export const viewer = new Viewer();

export interface EvidenceCallbacks {
  onCollect: (id: string) => void;
  onFlag: (fragId: string, mark: 'key' | 'contra' | null) => void;
  onClose: () => void;
  onMisflag?: (fragId: string) => void;
}

export function openEvidencePanel(m: MissionDef, ev: EvidenceDef, prog: MissionProgress, cb: EvidenceCallbacks) {
  const modal = new Modal('', L(ev.title));
  modal.onClose = cb.onClose;
  const isNull = !!ev.manipulated;
  const collected = prog.collected.includes(ev.id);
  const viewerBox = h('div', { class: 'viewer' }, h('span', { class: 'hint' }, t('rotateHelp')));
  const fragList = h('div');
  const status = h('div', { class: 'meta', style: 'margin-top:8px' });

  const renderFrags = () => {
    fragList.innerHTML = '';
    for (const f of ev.fragments) {
      const mark = prog.flagged[f.id];
      const showCorr = mark === 'contra' && f.kind === 'manipulated' && f.correction;
      const btn = h('button', { class: `fragment ${mark ?? ''} ${isNull ? 'null-text' : ''}`, 'aria-pressed': String(!!mark) },
        mark ? h('span', { class: 'mark', style: `color:${mark === 'key' ? 'var(--ok)' : 'var(--alert)'}` }, mark === 'key' ? '✔ ' + t('markKey') : '⚠ ' + t('markContra')) : null,
        i18n.lang === 'es' ? f.es : f.en,
        showCorr ? h('span', { class: 'corr' }, '↳ ' + L(f.correction!)) : null,
      );
      btn.onclick = () => pickMark(f.id, btn);
      fragList.appendChild(btn);
    }
  };
  let picker: HTMLElement | null = null;
  const pickMark = (fid: string, anchor: HTMLElement) => {
    picker?.remove();
    const set = (v: 'key' | 'contra' | null) => {
      const frag = ev.fragments.find(f => f.id === fid)!;
      if (v === 'contra' && frag.kind !== 'manipulated') cb.onMisflag?.(fid);
      cb.onFlag(fid, v); picker?.remove(); picker = null; renderFrags();
    };
    picker = h('div', { class: 'row', style: 'margin:-4px 0 10px' },
      h('button', { class: 'btn', on: { click: () => set('key') } }, '✔ ' + t('markKey')),
      h('button', { class: 'btn danger', on: { click: () => set('contra') } }, '⚠ ' + t('markContra')),
      h('button', { class: 'btn ghost', on: { click: () => set(null) } }, t('clearMark')));
    anchor.after(picker);
    (picker.firstChild as HTMLElement).focus();
  };
  renderFrags();

  const collectBtn = h('button', { class: 'btn primary', disabled: collected }, collected ? '✔ ' + t('collected') : t('collect'));
  collectBtn.onclick = () => { cb.onCollect(ev.id); collectBtn.textContent = '✔ ' + t('collected'); collectBtn.setAttribute('disabled', ''); };

  // Comparar con otra evidencia recogida
  const others = m.evidences.filter(e => e.id !== ev.id && prog.collected.includes(e.id));
  const compareSel = h('select', { 'aria-label': t('compareWith') }, h('option', { value: '' }, t('compareWith')), ...others.map(o => h('option', { value: o.id }, `${o.id} · ${L(o.title)}`)));
  const compareBox = h('div');
  compareSel.onchange = () => {
    const o = m.evidences.find(e => e.id === compareSel.value);
    compareBox.innerHTML = '';
    if (!o) return;
    compareBox.appendChild(h('div', { class: 'compare-grid', style: 'margin-top:10px' },
      h('div', { class: 'panel', style: 'padding:10px' }, h('h3', { style: 'margin-top:0' }, `${ev.id} · ${L(ev.title)}`), ...ev.fragments.map(f => h('p', { style: 'margin:4px 0;font-size:.88em' }, '• ' + (i18n.lang === 'es' ? f.es : f.en)))),
      h('div', { class: 'panel', style: 'padding:10px' }, h('h3', { style: 'margin-top:0' }, `${o.id} · ${L(o.title)}`), ...o.fragments.map(f => h('p', { style: 'margin:4px 0;font-size:.88em' }, '• ' + (i18n.lang === 'es' ? f.es : f.en)))),
    ));
  };

  modal.panel.append(
    h('div', { class: 'panel-head' },
      h('div', null, h('h2', null, `${ev.id} · ${L(ev.title)}`),
        h('div', { class: 'meta' }, `${i18n.lang === 'es' ? 'Sitio' : 'Site'} ${ev.site}`, isNull ? h('span', { class: 'tag', style: 'color:var(--null)' }, 'NULL') : null)),
      h('button', { class: 'btn ghost', 'aria-label': t('close'), on: { click: () => modal.close() } }, '✕')),
    isNull ? h('div', { class: 'notice null', style: 'margin-bottom:12px' }, i18n.lang === 'es' ? 'Este documento fue alterado por NULL dentro de la simulación. Identifica qué afirmaciones no están respaldadas por la evidencia material.' : 'NULL altered this document inside the simulation. Identify which claims are not supported by the material evidence.') : '',
    h('div', { class: 'evidence-layout' },
      viewerBox,
      h('div', null,
        h('p', { class: 'muted', style: 'margin-top:0;font-size:.85em' }, t('fragmentsHelp')),
        fragList, status,
        h('div', { class: 'row', style: 'margin-top:12px' }, collectBtn, others.length ? compareSel : null),
        compareBox)),
    h('p', { class: 'muted', style: 'font-size:.78em;margin-bottom:0' }, L(m.fictionNotice)),
  );
  viewer.mount(viewerBox, ev.model);
  modal.focusFirst();
  return modal;
}
