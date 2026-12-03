/**
 * Interfaz de investigación: examinar (rotar/ampliar) el objeto en 3D, leer fragmentos,
 * marcarlos (dato clave / contradicción), guardar la evidencia y comparar fuentes.
 */
import { drawEvidence } from '../world/Sprites';
import { T } from '../render/Toon';
import { L, t, i18n } from '../systems/I18n';
import type { EvidenceDef, MissionDef } from '../systems/types';
import type { MissionProgress } from '../systems/GameState';
import { h, Modal } from './dom';

/** Visor 2D de la evidencia: arrastrar = rotar, rueda / +/− = ampliar, flechas = rotar con teclado. */
class Viewer {
  raf = 0;
  mount(container: HTMLElement, kind: string) {
    const canvas = h('canvas', { tabindex: 0, 'aria-label': t('rotateHelp'), style: 'width:100%;height:100%;display:block;touch-action:none' });
    container.prepend(canvas);
    const ctx = canvas.getContext('2d')!;
    let rot = 0, zoom = 1, drag = false, lx = 0, auto = true;
    canvas.onpointerdown = e => { drag = true; auto = false; lx = e.clientX; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = e => { if (drag) { rot += (e.clientX - lx) * 0.01; lx = e.clientX; } };
    canvas.onpointerup = () => { drag = false; };
    canvas.onwheel = e => { e.preventDefault(); zoom = Math.max(0.6, Math.min(3, zoom * (1 - Math.sign(e.deltaY) * 0.1))); };
    canvas.onkeydown = e => { if (e.key === 'ArrowLeft') rot -= 0.2; if (e.key === 'ArrowRight') rot += 0.2; if (e.key === '+') zoom = Math.min(3, zoom * 1.1); if (e.key === '-') zoom = Math.max(0.6, zoom / 1.1); auto = false; };
    cancelAnimationFrame(this.raf);
    const t0 = performance.now();
    const loop = () => {
      if (!canvas.isConnected) return;
      const dpr = Math.min(2, devicePixelRatio), w = container.clientWidth, hh = container.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(hh * dpr); }
      const tt = (performance.now() - t0) / 1000;
      if (auto) rot = Math.sin(tt * 0.6) * 0.25;
      const unit = Math.min(w, hh) / (kind === 'postholes' ? 9 : kind === 'document' ? 3.4 : 2.4) * zoom;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(unit * dpr, 0, 0, unit * dpr, (w / 2) * dpr, (hh * (kind === 'document' ? 0.85 : kind === 'postholes' ? 0.55 : 0.68)) * dpr);
      T.px = 1 / unit;
      drawEvidence(ctx, kind, 0, 0, 1, tt, rot);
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

  const es = i18n.lang === 'es';
  const nFalse = ev.fragments.filter(f => f.kind === 'manipulated').length;
  const taskBox = h('div', { class: 'task-box' });
  const renderTask = () => {
    const found = ev.fragments.filter(f => f.kind === 'manipulated' && prog.flagged[f.id] === 'contra').length;
    taskBox.innerHTML = '';
    if (isNull) {
      taskBox.classList.toggle('done', found >= nFalse);
      taskBox.append(h('span', { class: 'count' }, `${found}/${nFalse}`), h('b', null, es ? 'TU TAREA' : 'YOUR TASK'),
        found >= nFalse ? (es ? '¡Encontraste todas las frases falsas! Cierra y abre el tablero.' : 'You found all the false statements! Close and open the board.')
          : h('ol', null,
            h('li', null, es ? `Lee las ${ev.fragments.length} frases del informe.` : `Read the report's ${ev.fragments.length} statements.`),
            h('li', null, es ? `Hay ${nFalse} FALSAS: afirman algo que ninguna pista material muestra.` : `${nFalse} are FALSE: they claim something no material clue shows.`),
            h('li', null, es ? 'Toca cada frase falsa y pulsa «⚠ Contradicción».' : 'Tap each false one and press «⚠ Contradiction».')));
    } else {
      taskBox.classList.add('done');
      taskBox.append(h('span', { class: 'count' }, `${Math.min(prog.collected.length + (collected ? 0 : 1), m.evidences.length)}/${m.evidences.length}`), h('b', null, es ? 'PISTA GUARDADA ✔' : 'CLUE SAVED ✔'),
        h('ol', null,
          h('li', null, es ? 'Lee qué dice cada frase: es lo que esta pista demuestra.' : 'Read each sentence: it is what this clue proves.'),
          h('li', null, es ? '(Opcional) Toca la frase más importante y márcala «✔ Dato clave».' : '(Optional) Tap the most important one and mark it «✔ Key fact».'),
          h('li', null, es ? 'Pulsa «Seguir investigando»: la flecha de Lumi te lleva a la siguiente.' : 'Press «Keep investigating»: Lumi’s arrow leads to the next one.')));
    }
  };
  const renderFrags = () => {
    renderTask();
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

  // La evidencia se guarda sola al examinarla: menos clics, más investigación.
  if (!collected) setTimeout(() => cb.onCollect(ev.id), 250);
  const collectBtn = h('span', { class: 'saved-chip' }, '✔ ' + t('collected'));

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
        taskBox,
        h('p', { class: 'muted', style: 'margin-top:0;font-size:.85em' }, t('fragmentsHelp')),
        fragList, status,
        h('div', { class: 'row', style: 'margin-top:12px' }, collectBtn, others.length ? compareSel : null, h('button', { class: 'btn primary', style: 'margin-left:auto', on: { click: () => modal.close() } }, i18n.lang === 'es' ? 'Seguir investigando' : 'Keep investigating')),
        compareBox)),
    h('p', { class: 'muted', style: 'font-size:.78em;margin-bottom:0' }, L(m.fictionNotice)),
  );
  viewer.mount(viewerBox, ev.model);
  modal.focusFirst();
  return modal;
}
