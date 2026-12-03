/**
 * Tablero de hipótesis — conectar evidencias, hipótesis y procesos con relaciones tipadas.
 * Funciona con ratón, táctil (Pointer Events) y teclado.
 */
import { evaluateBoard, evaluateLink, keyOf } from '../systems/HypothesisEngine';
import { L, t, i18n, type TKey } from '../systems/I18n';
import { LINK_TYPES, type BoardLink, type MissionDef } from '../systems/types';
import type { MissionProgress } from '../systems/GameState';
import { h, Modal, svg } from './dom';

export interface BoardCallbacks {
  onLinksChanged: (links: BoardLink[], lastValid: boolean | null, message: string) => void;
  onSolved: () => void;
  onClose: () => void;
}

const DEFAULT_POS: Record<string, [number, number]> = {
  E1: [3, 4], E2: [3, 21], E3: [3, 38], E7: [3, 55], E4: [3, 72], E5: [3, 87], E6: [74, 4],
  H1: [40, 12], H2: [40, 72], H3: [74, 40], P1: [40, 40], P2: [62, 62],
};

export function openBoard(m: MissionDef, prog: MissionProgress, cb: BoardCallbacks) {
  const modal = new Modal('wide', t('boardTitle'));
  modal.onClose = cb.onClose;
  const board = h('div', { class: 'board', role: 'application', 'aria-label': t('boardTitle') });
  const svgEl = svg('svg', { 'aria-hidden': 'true' });
  const lblSvg = svg('svg', { 'aria-hidden': 'true', style: 'z-index:3;pointer-events:none' });
  board.appendChild(svgEl);
  const side = h('div', { class: 'side panel', style: 'padding:14px;overflow:auto' });
  const fb = h('div', { class: 'fb', role: 'status', 'aria-live': 'polite', style: 'display:none' });
  const pos = new Map<string, [number, number]>();
  const nodes = new Map<string, HTMLElement>();
  let links: BoardLink[] = [...prog.links];

  type NodeInfo = { id: string; kind: string; text: string; locked: boolean };
  const infos: NodeInfo[] = [
    ...m.evidences.map(e => ({ id: e.id, kind: 'evidence', text: L(e.title), locked: !prog.collected.includes(e.id) })),
    ...m.board.nodes.map(n => ({ id: n.id, kind: n.kind, text: i18n.lang === 'es' ? n.es : n.en, locked: false })),
  ];
  const kindLabel: Record<string, TKey> = { evidence: 'evidenceNode', hypothesis: 'hypothesisNode', process: 'processNode', null: 'nullNode' };

  let selected: string | null = null;
  for (const n of infos) {
    const el = h('div', { class: `node ${n.kind} ${n.locked ? 'locked' : ''}`, tabindex: n.locked ? -1 : 0, role: 'button', 'aria-label': `${n.id}: ${n.text}` },
      h('span', { class: 'k' }, `${n.id} · ${t(kindLabel[n.kind])}`), n.locked ? '???' : n.text,
      n.locked ? null : h('span', { class: 'port', title: t('boardHelp') }));
    pos.set(n.id, DEFAULT_POS[n.id] ?? [50, 50]);
    nodes.set(n.id, el); board.appendChild(el);
    if (n.locked) continue;
    // arrastrar nodo
    el.addEventListener('pointerdown', e => {
      if ((e.target as HTMLElement).classList.contains('port')) return startLink(n.id, e);
      const rect = board.getBoundingClientRect(); const p = pos.get(n.id)!;
      const ox = e.clientX - (p[0] / 100) * rect.width, oy = e.clientY - (p[1] / 100) * rect.height;
      el.setPointerCapture(e.pointerId);
      let moved = false;
      const mv = (ev: PointerEvent) => { moved = true; pos.set(n.id, [Math.max(0, Math.min(86, ((ev.clientX - ox) / rect.width) * 100)), Math.max(0, Math.min(90, ((ev.clientY - oy) / rect.height) * 100))]); layout(); };
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (!moved) keyboardSelect(n.id); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); keyboardSelect(n.id); } });
  }

  const keyboardSelect = (id: string) => {
    if (!selected) { selected = id; nodes.get(id)!.classList.add('sel'); showFb(i18n.lang === 'es' ? `Origen: ${id}. Selecciona el destino.` : `Source: ${id}. Select the target.`, true); return; }
    if (selected === id) { nodes.get(id)!.classList.remove('sel'); selected = null; fb.style.display = 'none'; return; }
    const from = selected; nodes.get(from)!.classList.remove('sel'); selected = null;
    pickType(from, id);
  };

  board.appendChild(lblSvg);
  // —— Dibujo de conexiones ——
  let tempLine: SVGElement | null = null;
  const center = (id: string, side: 'out' | 'in' = 'in') => {
    const el = nodes.get(id)!; const p = pos.get(id)!; const r = board.getBoundingClientRect();
    const x = (p[0] / 100) * r.width + (side === 'out' ? el.offsetWidth : el.offsetWidth / 2), y = (p[1] / 100) * r.height + el.offsetHeight / 2;
    return [x, y];
  };
  const layout = () => {
    for (const [id, el] of nodes) { const p = pos.get(id)!; el.style.left = p[0] + '%'; el.style.top = p[1] + '%'; }
    svgEl.innerHTML = ''; lblSvg.innerHTML = '';
    const defs = svg('defs');
    for (const [nm, col] of [['ok', '#3ddc97'], ['bad', '#FF8A34']]) defs.appendChild(svg('marker', { id: 'arr-' + nm, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, svg('path', { d: 'M0,0 L10,5 L0,10 z', fill: col })));
    svgEl.appendChild(defs);
    for (const l of links) {
      if (!nodes.has(l.from) || !nodes.has(l.to)) continue;
      const res = evaluateLink(m, l, i18n.lang);
      const [x1, y1] = center(l.from, 'out'), [x2, y2] = center(l.to);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - 20;
      const path = svg('path', { d: `M${x1},${y1} Q${mx},${my} ${x2},${y2}`, class: `link ${res.valid ? 'ok' : 'bad'}`, 'marker-end': `url(#arr-${res.valid ? 'ok' : 'bad'})` });
      const title = svg('title'); title.textContent = (i18n.lang === 'es' ? 'Clic para eliminar · ' : 'Click to remove · ') + res.message; path.appendChild(title);
      const hit = svg('path', { d: `M${x1},${y1} Q${mx},${my} ${x2},${y2}`, stroke: 'transparent', 'stroke-width': 16, fill: 'none', style: 'pointer-events:stroke;cursor:pointer', class: 'hit' });
      hit.appendChild(title.cloneNode(true));
      const remove = () => { links = links.filter(x => keyOf(x) !== keyOf(l)); commit(null, ''); };
      path.addEventListener('click', remove); hit.addEventListener('click', remove);
      svgEl.appendChild(path); svgEl.appendChild(hit);
      lblSvg.appendChild(svg('text', { x: mx, y: my + 8, class: 'lbl', 'text-anchor': 'middle' }, (res.valid ? '✔ ' : '✖ ') + t(('lt_' + l.type) as TKey)));
    }
    if (tempLine) svgEl.appendChild(tempLine);
  };

  const startLink = (from: string, e: PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    const r = board.getBoundingClientRect(); const [x1, y1] = center(from, 'out');
    tempLine = svg('line', { x1, y1, x2: x1, y2: y1, class: 'link pending' });
    const mv = (ev: PointerEvent) => { tempLine!.setAttribute('x2', String(ev.clientX - r.left)); tempLine!.setAttribute('y2', String(ev.clientY - r.top)); layout(); };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      tempLine = null; layout();
      const target = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest('.node') as HTMLElement | null;
      const to = target ? [...nodes.entries()].find(([, el]) => el === target)?.[0] : null;
      if (to && to !== from && !target!.classList.contains('locked')) pickType(from, to);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  let picker: HTMLElement | null = null;
  const pickType = (from: string, to: string) => {
    picker?.remove();
    const [x, y] = center(to);
    picker = h('div', { class: 'type-picker panel', role: 'menu', 'aria-label': t('relationType') },
      h('div', { class: 'mono', style: 'grid-column:1/-1;font-size:.75em;color:var(--cyan)' }, `${from} → ${to} · ${t('relationType')}`),
      ...LINK_TYPES.map(tp => h('button', { class: 'btn', role: 'menuitem', on: { click: () => { addLink({ from, to, type: tp }); picker?.remove(); picker = null; } } }, t(('lt_' + tp) as TKey))),
      h('button', { class: 'btn ghost', style: 'grid-column:1/-1', on: { click: () => { picker?.remove(); picker = null; } } }, t('cancel')));
    const bw = board.clientWidth, bh = board.clientHeight;
    picker.style.left = Math.min(bw - 300, Math.max(4, x - 145)) + 'px'; picker.style.top = Math.min(bh - 240, Math.max(4, y + 30)) + 'px';
    board.appendChild(picker);
    (picker.querySelector('button') as HTMLElement).focus();
  };

  const addLink = (l: BoardLink) => {
    if (links.some(x => keyOf(x) === keyOf(l))) return;
    links = links.filter(x => !(x.from === l.from && x.to === l.to)); // una relación por par dirigido
    links.push(l);
    const res = evaluateLink(m, l, i18n.lang);
    commit(res.valid, res.valid ? (res.message || (i18n.lang === 'es' ? 'Relación sustentada.' : 'Relationship supported.')) : res.message);
  };

  const showFb = (msg: string, ok: boolean) => { fb.style.display = 'block'; fb.className = `fb ${ok ? 'ok' : ''}`; fb.textContent = msg; };

  const reqBox = h('div');
  const linkList = h('div', { class: 'link-list' });
  const renderReqs = () => {
    const ev = evaluateBoard(m, links, prog.flagged, i18n.lang);
    linkList.innerHTML = '';
    for (const r of ev.links) linkList.appendChild(h('div', { class: 'row', style: 'gap:6px;font-size:.8em;margin-bottom:4px' },
      h('span', { style: `color:${r.valid ? 'var(--ok)' : 'var(--alert)'};min-width:14px` }, r.valid ? '✔' : '✖'),
      h('span', { class: 'mono', style: 'flex:1' }, `${r.link.from} —${t(('lt_' + r.link.type) as TKey)}→ ${r.link.to}`),
      h('button', { class: 'btn ghost', style: 'min-height:28px;padding:2px 8px', 'aria-label': (i18n.lang === 'es' ? 'Eliminar conexión ' : 'Remove link ') + `${r.link.from}-${r.link.to}`, on: { click: () => { links = links.filter(x => keyOf(x) !== keyOf(r.link)); commit(null, ''); } } }, '✕')));
    reqBox.innerHTML = '';
    for (const r of ev.requirements) reqBox.appendChild(h('div', { class: `req ${r.met ? 'met' : ''}` }, h('span', { class: 'st' }, r.met ? '✔' : r.progress), h('span', null, i18n.lang === 'es' ? r.req.es : r.req.en)));
    return ev;
  };

  const commit = (lastValid: boolean | null, msg: string) => {
    layout(); renderReqs();
    if (msg) showFb((lastValid ? '✔ ' : 'Lumi: ') + msg, !!lastValid);
    cb.onLinksChanged(links, lastValid, msg);
  };

  const evalBtn = h('button', { class: 'btn primary', style: 'width:100%;margin-top:12px' }, t('evaluate'));
  evalBtn.onclick = () => {
    const ev = renderReqs();
    if (ev.solved) { showFb(t('boardSolved'), true); setTimeout(() => { modal.close(); cb.onSolved(); }, 900); }
    else {
      const first = ev.requirements.find(r => !r.met)!;
      const q: Record<string, { es: string; en: string }> = {
        R1: { es: '¿Qué hallazgos del Sitio A serían difíciles de explicar si sus habitantes se desplazaran constantemente?', en: 'Which Site A finds would be hard to explain if its inhabitants moved constantly?' },
        R2: { es: '¿Qué evidencia del Sitio B indica ocupaciones breves?', en: 'Which Site B evidence points to brief occupations?' },
        R3: { es: '¿Qué evidencia material es incompatible con la existencia de un palacio?', en: 'Which material evidence is incompatible with the existence of a palace?' },
        R4: { es: '¿Disponer de comida almacenada influye en la decisión de quedarse en un lugar? ¿Y al revés?', en: 'Does having stored food influence the decision to stay in one place? And the other way round?' },
        R5: { es: 'Vuelve a examinar el informe ARCH-7: ¿qué afirmaciones van más allá de lo excavado?', en: 'Re-examine report ARCH-7: which claims go beyond what was excavated?' },
        R6: { es: 'Hay conexiones marcadas con ✖. ¿Qué evidencia respalda DIRECTAMENTE cada una?', en: 'Some connections are marked ✖. What evidence DIRECTLY supports each one?' },
      };
      showFb(`${t('boardNotYet')} Lumi: ${L(q[first.req.id] ?? { es: '', en: '' })}`, false);
    }
  };

  const es = i18n.lang === 'es';
  side.append(
    h('div', { class: 'task-box' }, h('b', null, es ? 'TU TAREA · CÓMO SE USA' : 'YOUR TASK · HOW TO USE'),
      h('ol', null,
        h('li', null, es ? 'Toca una pista (E1, E2…).' : 'Tap a clue (E1, E2…).'),
        h('li', null, es ? 'Toca la hipótesis o proceso con el que se relaciona.' : 'Tap the hypothesis or process it relates to.'),
        h('li', null, es ? 'Elige el tipo: Evidencia (la apoya), Contradicción (la desmiente), Causa…' : 'Pick the type: Evidence (supports), Contradiction (refutes), Cause…'),
        h('li', null, es ? 'Cuando todos los requisitos de abajo estén en verde, pulsa el botón.' : 'When every requirement below is green, press the button.'))),
    h('h3', { style: 'margin-top:0' }, t('requirements')), reqBox, fb, evalBtn,
    h('h3', null, i18n.lang === 'es' ? 'Conexiones' : 'Connections'), linkList,
    h('p', { class: 'muted', style: 'font-size:.78em' }, t('boardHelp')),
    h('p', { class: 'muted', style: 'font-size:.78em' }, t('boardKeyboard')),
  );
  modal.panel.append(
    h('div', { class: 'panel-head' }, h('div', null, h('h2', null, t('boardTitle')), h('div', { class: 'meta' }, `${m.id} · ${L(m.title)}`)),
      h('button', { class: 'btn ghost', 'aria-label': t('close'), on: { click: () => modal.close() } }, '✕')),
    h('div', { class: 'board-wrap' }, board, side));
  const ro = new ResizeObserver(() => layout()); ro.observe(board);
  requestAnimationFrame(() => { layout(); renderReqs(); });
  modal.focusFirst();
  return modal;
}
