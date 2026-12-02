/**
 * Gráficos SVG accesibles. Paleta validada (CVD/contraste) contra la superficie #0e1828:
 * serie 1 #16A3C2 (inicial, línea continua) · serie 2 #D9892B (tras ayuda, línea discontinua).
 */
import { svg, h } from './dom';

export const SERIES = ['#16A3C2', '#D9892B'];

export function radarChart(labels: string[], series: { name: string; values: number[] }[], max = 1) {
  const S = 360, C = S / 2, R = 120, n = labels.length;
  const root = svg('svg', { viewBox: `-50 0 ${S + 100} ${S}`, class: 'chart', role: 'img', 'aria-label': series.map(s => s.name).join(' / ') });
  const pt = (i: number, v: number) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; return [C + Math.cos(a) * R * v, C + Math.sin(a) * R * v]; };
  for (const lv of [0.25, 0.5, 0.75, 1]) root.appendChild(svg('polygon', { points: labels.map((_, i) => pt(i, lv).join(',')).join(' '), fill: 'none', stroke: 'rgba(240,246,255,0.12)', 'stroke-width': 1 }));
  labels.forEach((l, i) => {
    const [x, y] = pt(i, 1); root.appendChild(svg('line', { x1: C, y1: C, x2: x, y2: y, stroke: 'rgba(240,246,255,0.1)' }));
    const [lx, ly] = pt(i, 1.2);
    const words = l.split(' ');
    const text = svg('text', { x: lx, y: ly - (words.length - 1) * 6, 'text-anchor': lx < C - 10 ? 'end' : lx > C + 10 ? 'start' : 'middle', fill: '#c9d6e8', 'font-size': 10.5 });
    words.forEach((w, k) => { const ts = svg('tspan', { x: lx, dy: k ? 12 : 0 }); ts.textContent = w; text.appendChild(ts); });
    root.appendChild(text);
  });
  series.forEach((s, si) => {
    const pts = s.values.map((v, i) => pt(i, Math.max(0, Math.min(1, v / max))));
    root.appendChild(svg('polygon', { points: pts.map(p => p.join(',')).join(' '), fill: SERIES[si] + '22', stroke: SERIES[si], 'stroke-width': 2, 'stroke-dasharray': si ? '6 4' : undefined }));
    pts.forEach((p, i) => {
      const c = svg('circle', { cx: p[0], cy: p[1], r: 4, fill: SERIES[si], stroke: '#0e1828', 'stroke-width': 2 });
      const tt = svg('title'); tt.textContent = `${s.name} · ${labels[i]}: ${Math.round((s.values[i] / max) * 100)}%`; c.appendChild(tt);
      root.appendChild(c);
    });
  });
  return root;
}

export function lineChart(points: { label: string; a: number | null; b: number | null }[], names: [string, string]) {
  const W = 520, H = 220, P = { l: 40, r: 12, t: 12, b: 30 };
  const root = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', style: 'max-width:560px', role: 'img', 'aria-label': names.join(' / ') });
  const x = (i: number) => P.l + (points.length <= 1 ? (W - P.l - P.r) / 2 : (i / (points.length - 1)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - v) * (H - P.t - P.b);
  for (const v of [0, 0.5, 1]) {
    root.appendChild(svg('line', { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), stroke: 'rgba(240,246,255,0.1)' }));
    const tx = svg('text', { x: P.l - 6, y: y(v) + 4, 'text-anchor': 'end', fill: '#8fa3bf', 'font-size': 10 }); tx.textContent = `${v * 100}%`; root.appendChild(tx);
  }
  (['a', 'b'] as const).forEach((k, si) => {
    const pts = points.map((p, i) => (p[k] === null ? null : [x(i), y(p[k]!)])).filter(Boolean) as number[][];
    if (pts.length > 1) root.appendChild(svg('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: SERIES[si], 'stroke-width': 2, 'stroke-dasharray': si ? '6 4' : undefined }));
    points.forEach((p, i) => {
      if (p[k] === null) return;
      const c = svg('circle', { cx: x(i), cy: y(p[k]!), r: 5, fill: SERIES[si], stroke: '#0e1828', 'stroke-width': 2 });
      const tt = svg('title'); tt.textContent = `${names[si]} · ${p.label}: ${Math.round(p[k]! * 100)}%`; c.appendChild(tt); root.appendChild(c);
    });
  });
  points.forEach((p, i) => { if (points.length > 8 && i % Math.ceil(points.length / 8)) return; const tx = svg('text', { x: x(i), y: H - 10, 'text-anchor': 'middle', fill: '#8fa3bf', 'font-size': 10 }); tx.textContent = p.label; root.appendChild(tx); });
  return root;
}

export function legend(names: string[]) {
  return h('div', { class: 'legend' }, ...names.map((n, i) => h('span', null, h('i', { style: `background:${SERIES[i]};${i ? 'background:repeating-linear-gradient(90deg,' + SERIES[i] + ' 0 6px,transparent 6px 9px)' : ''}` }), n)));
}

export function dataTable(head: string[], rows: (string | number)[][]) {
  return h('details', { style: 'margin-top:8px' }, h('summary', { class: 'muted', style: 'cursor:pointer;font-size:.8em' }, 'Tabla de datos / Data table'),
    h('table', { style: 'width:100%;border-collapse:collapse;font-size:.82em;margin-top:6px' },
      h('thead', null, h('tr', null, ...head.map(c => h('th', { style: 'text-align:left;border-bottom:1px solid var(--line);padding:4px' }, c)))),
      h('tbody', null, ...rows.map(r => h('tr', null, ...r.map(c => h('td', { style: 'padding:4px;border-bottom:1px solid rgba(240,246,255,.06)' }, String(c))))))));
}
