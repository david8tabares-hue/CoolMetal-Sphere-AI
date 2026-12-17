import {
  CATEGORIES, METHODS, METHOD_LABELS, analyze, categoryBreakdown, dashboard, formatMoney, formatPct,
  addDays, bucketKey, bucketLabel, localToday, prevMonthKey, monthLabel, timeSeries, validateMovement,
} from '/shared/finance.js';

/* ================================================================ estado */
const state = {
  movements: [],
  rev: null,
  currency: 'USD',
  locale: 'es',
  currencies: [],
  engine: '',
  view: 'resumen',
  editing: null,
  gran: 'mes',
  chFrom: '',
  chTo: '',
  charts: {},
  authRequired: false,
};

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const money = (c) => formatMoney(c, state.currency, state.locale);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(state.locale, { day: 'numeric', month: 'short', year: 'numeric' });
};

/* ================================================================== API */
class ApiError extends Error {
  constructor(status, body) { super(body?.error || `Error ${status}`); this.status = status; this.body = body; }
}
async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...opts,
    headers: { ...(opts.body ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/api/login') showLogin();
  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

/* =============================================================== toasts */
function toast(msg, err = false) {
  const el = document.createElement('div');
  el.className = `toast${err ? ' err' : ''}`;
  el.textContent = msg;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), err ? 5000 : 2800);
}

function setSync(text, cls = '') {
  const el = $('#syncLabel');
  el.textContent = text;
  el.className = `sub ${cls}`;
}

/* ================================================================ carga */
async function loadAll() {
  const [s, m] = await Promise.all([api('/api/settings'), api('/api/movements')]);
  state.currency = s.currency;
  state.locale = s.locale;
  state.currencies = s.currencies;
  state.engine = s.engine;
  state.movements = m.movements;
  state.rev = m.rev;
  setSync('Sincronizado con la base de datos', 'ok');
  renderAll();
}

async function refreshIfChanged() {
  if (document.hidden || $('#app').hidden) return;
  try {
    const { rev } = await api('/api/rev');
    if (rev !== state.rev) {
      const m = await api('/api/movements');
      state.movements = m.movements;
      state.rev = m.rev;
      renderAll();
    }
    setSync('Sincronizado con la base de datos', 'ok');
  } catch (e) {
    if (e.status !== 401) setSync('Sin conexión con el servidor', 'err');
  }
}

function renderAll() {
  renderSummary();
  renderHistory();
  if (state.view === 'graficos') renderCharts();
  if (state.view === 'excel') renderExcel();
  $('#curSymbol').textContent = currencySymbol();
}

function currencySymbol() {
  try {
    return new Intl.NumberFormat(state.locale, { style: 'currency', currency: state.currency }).formatToParts(0).find((p) => p.type === 'currency').value;
  } catch { return state.currency; }
}

/* ============================================================== resumen */
const ALERT_ICONS = {
  success: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 8h.01M11 12h1v5h1"/></svg>',
  warning: '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 17h.01"/></svg>',
  danger: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
};

function renderSummary() {
  const today = localToday();
  const d = dashboard(state.movements, today);
  const hero = $('#hero');
  hero.classList.toggle('neg', d.status === 'negativo');
  hero.classList.toggle('eq', d.status === 'equilibrio' && d.count > 0);
  const pill = $('#statusPill');
  pill.className = `pill ${{ positivo: 'pos', negativo: 'neg', equilibrio: 'eq' }[d.status]}`;
  pill.textContent = d.count === 0 ? 'Sin datos' : { positivo: 'Balance positivo', negativo: 'Números rojos', equilibrio: 'Equilibrio' }[d.status];

  animateNumber($('#kBalance'), d.balanceCents);
  $('#kAvailable').textContent = money(d.availableCents);
  $('#kAvailableHint').textContent = d.futureCount
    ? `No incluye ${d.futureCount} movimiento${d.futureCount > 1 ? 's' : ''} con fecha futura`
    : 'Dinero restante según los movimientos registrados hasta hoy';
  $('#kIncome').textContent = money(d.incomeCents);
  $('#kExpense').textContent = money(d.expenseCents);
  $('#kMonthIncome').textContent = money(d.monthIncomeCents);
  $('#kMonthExpense').textContent = money(d.monthExpenseCents);
  $('#kMonthName').textContent = monthLabel(d.monthKey, true);
  if (d.prevMonthExpenseCents > 0) {
    const ch = (d.monthExpenseCents - d.prevMonthExpenseCents) / d.prevMonthExpenseCents;
    $('#kMonthDelta').textContent = `${ch >= 0 ? '▲' : '▼'} ${formatPct(Math.abs(ch))} vs. ${monthLabel(d.prevMonthKey)}`;
  } else {
    $('#kMonthDelta').textContent = monthLabel(d.monthKey, true);
  }

  $('#kRatio').textContent = d.expenseRatio === null ? (d.expenseCents > 0 ? 'Sin ingresos' : '—') : formatPct(d.expenseRatio, 1);
  $('#kMonthRatio').textContent = d.monthExpenseRatio === null ? '—' : formatPct(d.monthExpenseRatio, 1);
  $('#kSavings').textContent = d.savingsRate === null ? '—' : `${money(Math.max(d.balanceCents, 0))} (${formatPct(Math.max(d.savingsRate, 0))})`;
  const ratio = d.expenseRatio === null ? (d.expenseCents > 0 ? 1 : 0) : d.expenseRatio;
  const bar = $('#ratioBar');
  bar.style.width = `${Math.min(ratio, 1) * 100}%`;
  bar.className = ratio >= 1 ? 'bad' : ratio >= 0.8 ? 'warn' : '';
  $('#ratioMeter').setAttribute('aria-valuenow', Math.round(ratio * 100));

  const alerts = analyze(state.movements, { today, currency: state.currency, locale: state.locale });
  $('#alerts').innerHTML = alerts.map((a) => `
    <li class="alert ${a.level}">
      <span class="a-ic">${ALERT_ICONS[a.level]}</span>
      <div><strong>${esc(a.title)}</strong><p>${esc(a.message)}</p></div>
    </li>`).join('');

  const recent = [...state.movements].sort((a, b) => (b.date.localeCompare(a.date) || b.id - a.id)).slice(0, 5);
  $('#recentList').innerHTML = recent.map((m) => movItem(m, false)).join('');
  if (!recent.length) $('#recentList').insertAdjacentHTML('afterend', '');
  toggleEmpty($('#recentList'), recent.length, 'Aún no hay movimientos. Pulsa + para registrar el primero.');
}

function toggleEmpty(list, n, text) {
  let e = list.nextElementSibling;
  if (!e || !e.classList.contains('empty')) {
    e = document.createElement('div');
    e.className = 'empty';
    list.after(e);
  }
  e.textContent = text;
  e.hidden = n > 0;
}

const animFrames = new WeakMap();
function animateNumber(el, target) {
  const from = Number(el.dataset.val || 0);
  el.dataset.val = target;
  cancelAnimationFrame(animFrames.get(el));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) { el.textContent = money(target); return; }
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min((t - t0) / 600, 1);
    const e = 1 - (1 - p) ** 3;
    el.textContent = money(Math.round(from + (target - from) * e));
    if (p < 1) animFrames.set(el, requestAnimationFrame(step));
  };
  animFrames.set(el, requestAnimationFrame(step));
}

function movItem(m, actions = true) {
  const initials = m.category.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const sign = m.type === 'ingreso' ? '+' : '−';
  return `
  <li class="mov ${m.type}" data-id="${m.id}">
    <span class="m-ic" aria-hidden="true">${esc(initials)}</span>
    <div class="m-main">
      <div class="m-title">${esc(m.description || m.category)}</div>
      <div class="m-sub">${esc(m.category)} · ${esc(METHOD_LABELS[m.method] || m.method)} · ${fmtDate(m.date)}</div>
    </div>
    <span class="m-amt">${sign}${money(m.cents)}</span>
    ${actions ? `<div class="m-actions">
      <button class="icon-btn edit" type="button" data-edit="${m.id}" title="Editar" aria-label="Editar movimiento"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg></button>
      <button class="icon-btn del" type="button" data-del="${m.id}" title="Eliminar" aria-label="Eliminar movimiento"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
    </div>` : ''}
  </li>`;
}

/* ============================================================ historial */
function fillCategorySelect(sel, type, withAll) {
  const groups = type ? [type] : ['ingreso', 'egreso'];
  const prev = sel.value;
  sel.innerHTML = (withAll ? '<option value="">Todas</option>' : '')
    + groups.map((t) => `<optgroup label="${t === 'ingreso' ? 'Ingresos' : 'Egresos'}">${CATEGORIES[t].map((c) => `<option>${esc(c)}</option>`).join('')}</optgroup>`).join('');
  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}

function filteredMovements() {
  const q = $('#fSearch').value.trim().toLowerCase();
  const type = $('#fType').value;
  const cat = $('#fCategory').value;
  const from = $('#fFrom').value;
  const to = $('#fTo').value;
  const [key, dir] = $('#fSort').value.split('-');
  const list = state.movements.filter((m) => (!q || m.description.toLowerCase().includes(q))
    && (!type || m.type === type)
    && (!cat || m.category === cat)
    && (!from || m.date >= from)
    && (!to || m.date <= to));
  const mul = dir === 'asc' ? 1 : -1;
  list.sort((a, b) => mul * (key === 'amount' ? (a.cents - b.cents || a.id - b.id) : (a.date.localeCompare(b.date) || a.id - b.id)));
  return list;
}

function renderHistory() {
  const list = filteredMovements();
  $('#histList').innerHTML = list.map((m) => movItem(m)).join('');
  const total = state.movements.length;
  $('#fCount').textContent = `${list.length} de ${total} movimiento${total === 1 ? '' : 's'}`;
  let inc = 0; let exp = 0;
  list.forEach((m) => { if (m.type === 'ingreso') inc += m.cents; else exp += m.cents; });
  $('#fTotals').innerHTML = list.length
    ? `<span class="inc">Ingresos ${money(inc)}</span><span class="exp">Egresos ${money(exp)}</span><span>Neto ${money(inc - exp)}</span>`
    : '';
  toggleEmpty($('#histList'), list.length, total ? 'Ningún movimiento coincide con los filtros.' : 'Aún no hay movimientos registrados.');
}

/* ============================================================ gráficos */
function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

function defaultRange(gran) {
  const today = localToday();
  const last = state.movements.reduce((mx, m) => (m.date > mx ? m.date : mx), today);
  const first = state.movements.reduce((mn, m) => (m.date < mn ? m.date : mn), today);
  let from;
  if (gran === 'dia') from = addDays(last, -29);
  else if (gran === 'semana') from = addDays(bucketKey(last, 'semana'), -7 * 11);
  else if (gran === 'mes') { let k = last.slice(0, 7); for (let i = 0; i < 11; i++) k = prevMonthKey(k); from = `${k}-01`; }
  else from = `${first.slice(0, 4)}-01-01`;
  return { from, to: last };
}

function compactMoney(v) {
  try {
    return new Intl.NumberFormat(state.locale, { style: 'currency', currency: state.currency, notation: 'compact', maximumFractionDigits: 1 }).format(v);
  } catch { return String(v); }
}

function baseOptions({ horizontal = false, index = true } = {}) {
  const text = cssVar('--text-2');
  const grid = cssVar('--grid');
  const valueAxis = { grid: { color: grid, drawTicks: false }, border: { display: false }, ticks: { color: text, padding: 6, callback: (v) => compactMoney(v), maxTicksLimit: 5 } };
  const catAxis = { grid: { display: false }, border: { color: grid }, ticks: { color: text, autoSkipPadding: 10, maxRotation: 0 } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 450 },
    indexAxis: horizontal ? 'y' : 'x',
    interaction: index ? { mode: 'index', intersect: false, axis: horizontal ? 'y' : 'x' } : { mode: 'nearest', intersect: true },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: cssVar('--surface'), titleColor: cssVar('--text'), bodyColor: cssVar('--text-2'),
        borderColor: cssVar('--border'), borderWidth: 1, padding: 10, boxPadding: 4, usePointStyle: true,
        callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${money(Math.round(ctx.parsed[horizontal ? 'x' : 'y'] * 100))}` },
      },
    },
    scales: horizontal ? { x: valueAxis, y: catAxis } : { x: catAxis, y: valueAxis },
  };
}

function makeChart(id, config) {
  state.charts[id]?.destroy();
  const canvas = document.getElementById(id);
  canvas.parentElement.querySelector('.no-data')?.remove();
  state.charts[id] = new Chart(canvas, config);
}

function noData(id, msg = 'Sin datos en este periodo') {
  state.charts[id]?.destroy();
  delete state.charts[id];
  const box = document.getElementById(id).parentElement;
  if (!box.querySelector('.no-data')) box.insertAdjacentHTML('beforeend', `<div class="no-data">${esc(msg)}</div>`);
}

function table(el, headers, rows) {
  $(el).innerHTML = `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function renderCharts() {
  if (typeof Chart === 'undefined') return;
  if (!state.chFrom || !state.chTo) Object.assign(state, (({ from, to }) => ({ chFrom: from, chTo: to }))(defaultRange(state.gran)));
  $('#chFrom').value = state.chFrom;
  $('#chTo').value = state.chTo;
  $$('#granSeg button').forEach((b) => b.classList.toggle('on', b.dataset.gran === state.gran));

  const from = state.chFrom <= state.chTo ? state.chFrom : state.chTo;
  const to = state.chFrom <= state.chTo ? state.chTo : state.chFrom;
  const series = timeSeries(state.movements, state.gran, from, to);
  const inRange = state.movements.filter((m) => m.date >= from && m.date <= to);
  $('#chRangeInfo').textContent = `${fmtDate(from)} – ${fmtDate(to)} · ${inRange.length} movimiento${inRange.length === 1 ? '' : 's'} · ${series.length} periodo${series.length === 1 ? '' : 's'}`;

  const inc = cssVar('--inc'); const exp = cssVar('--series-exp'); const acc = cssVar('--accent'); const prev = cssVar('--series-prev'); const surf = cssVar('--surface');
  const labels = series.map((s) => s.label);
  const u = (c) => c / 100;
  const bar = { borderRadius: 4, borderSkipped: 'start', maxBarThickness: 26, borderWidth: 0 };

  // 1. Ingresos vs egresos
  if (!inRange.length) noData('chIncExp');
  else {
    makeChart('chIncExp', {
      type: 'bar',
      data: { labels, datasets: [
        { label: 'Ingresos', data: series.map((s) => u(s.incomeCents)), backgroundColor: inc, ...bar },
        { label: 'Egresos', data: series.map((s) => u(s.expenseCents)), backgroundColor: exp, ...bar },
      ] },
      options: { ...baseOptions(), datasets: { bar: { categoryPercentage: 0.7, barPercentage: 0.9 } } },
    });
  }
  table('#tIncExp', ['Periodo', 'Ingresos', 'Egresos'], series.map((s) => [s.label, money(s.incomeCents), money(s.expenseCents)]));

  // 2. Balance acumulado
  if (!series.length || !state.movements.some((m) => m.date <= to)) noData('chBalance');
  else {
    const o = baseOptions();
    makeChart('chBalance', {
      type: 'line',
      data: { labels, datasets: [{
        label: 'Balance acumulado', data: series.map((s) => u(s.cumulativeCents)), borderColor: acc, borderWidth: 2,
        pointRadius: series.length > 40 ? 0 : 4, pointHoverRadius: 6, pointBackgroundColor: acc, pointBorderColor: surf, pointBorderWidth: 2,
        fill: { target: 'origin', above: `${acc}22`, below: `${cssVar('--exp')}22` }, tension: 0.25,
      }] },
      options: o,
    });
  }
  table('#tBalance', ['Periodo', 'Neto', 'Balance acumulado'], series.map((s) => [s.label, money(s.netCents), money(s.cumulativeCents)]));

  // 3. Distribución por categoría (barras horizontales ordenadas: más legible que un pastel)
  const cats = categoryBreakdown(inRange, 'egreso');
  $('#catBox').style.height = `${Math.max(120, cats.length * 30 + 30)}px`;
  if (!cats.length) noData('chCats', 'Sin gastos en este periodo');
  else {
    const o = baseOptions({ horizontal: true });
    o.plugins.tooltip.callbacks.label = (ctx) => ` ${money(cats[ctx.dataIndex].cents)} · ${formatPct(cats[ctx.dataIndex].share, 1)}`;
    makeChart('chCats', {
      type: 'bar',
      data: { labels: cats.map((c) => `${c.category} · ${formatPct(c.share)}`), datasets: [{ label: 'Gasto', data: cats.map((c) => u(c.cents)), backgroundColor: exp, ...bar, maxBarThickness: 18 }] },
      options: o,
    });
  }
  table('#tCats', ['Categoría', 'Gasto', '%', 'Nº'], cats.map((c) => [c.category, money(c.cents), formatPct(c.share, 1), c.count]));

  // 4. Comparación: último periodo frente al anterior, por categoría
  const curKey = bucketKey(to, state.gran);
  const prevKey = series.length >= 2 ? series[series.length - 2].key : null;
  const curMovs = state.movements.filter((m) => m.date <= to && bucketKey(m.date, state.gran) === curKey);
  const prevMovs = prevKey ? state.movements.filter((m) => bucketKey(m.date, state.gran) === prevKey) : [];
  const curL = bucketLabel(curKey, state.gran);
  const prevL = prevKey ? bucketLabel(prevKey, state.gran) : 'Anterior';
  $('#cmpCurLabel').textContent = curL;
  $('#cmpPrevLabel').textContent = prevL;
  const cmpCats = CATEGORIES.egreso.map((c) => ({
    category: c,
    cur: curMovs.filter((m) => m.type === 'egreso' && m.category === c).reduce((s, m) => s + m.cents, 0),
    prev: prevMovs.filter((m) => m.type === 'egreso' && m.category === c).reduce((s, m) => s + m.cents, 0),
  })).filter((r) => r.cur || r.prev).sort((a, b) => b.cur - a.cur || b.prev - a.prev);
  const totCur = cmpCats.reduce((s, r) => s + r.cur, 0);
  const totPrev = cmpCats.reduce((s, r) => s + r.prev, 0);
  $('#cmpInfo').textContent = prevKey
    ? `Gasto ${curL}: ${money(totCur)} · ${prevL}: ${money(totPrev)}${totPrev ? ` (${totCur >= totPrev ? '+' : '−'}${formatPct(Math.abs(totCur - totPrev) / totPrev)})` : ''}`
    : 'Amplía el rango para comparar con el periodo anterior.';
  $('#cmpBox').style.height = `${Math.max(120, cmpCats.length * 40 + 30)}px`;
  if (!cmpCats.length) noData('chCompare', 'Sin gastos para comparar');
  else {
    makeChart('chCompare', {
      type: 'bar',
      data: { labels: cmpCats.map((r) => r.category), datasets: [
        { label: prevL, data: cmpCats.map((r) => u(r.prev)), backgroundColor: prev, ...bar, maxBarThickness: 14 },
        { label: curL, data: cmpCats.map((r) => u(r.cur)), backgroundColor: exp, ...bar, maxBarThickness: 14 },
      ] },
      options: { ...baseOptions({ horizontal: true }), datasets: { bar: { categoryPercentage: 0.75, barPercentage: 0.9 } } },
    });
  }
  table('#tCompare', ['Categoría', prevL, curL], cmpCats.map((r) => [r.category, money(r.prev), money(r.cur)]));

  // 5. Ahorro por periodo (positivo verde / negativo rojo)
  if (!inRange.length) noData('chSavings');
  else {
    const o = baseOptions();
    o.plugins.tooltip.callbacks.label = (ctx) => {
      const s = series[ctx.dataIndex];
      return ` Ahorro: ${money(s.netCents)}${s.savingsRate !== null ? ` (${formatPct(s.savingsRate)} de los ingresos)` : ''}`;
    };
    makeChart('chSavings', {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Ahorro', data: series.map((s) => u(s.netCents)), backgroundColor: series.map((s) => (s.netCents >= 0 ? inc : exp)), ...bar, borderSkipped: false }] },
      options: o,
    });
  }
  table('#tSavings', ['Periodo', 'Ahorro', '% ahorro'], series.map((s) => [s.label, money(s.netCents), formatPct(s.savingsRate)]));
}

/* ================================================================ excel */
async function renderExcel() {
  $('#sEngine').textContent = state.engine === 'postgres' ? 'PostgreSQL (nube)' : 'SQLite (archivo local del servidor)';
  $('#sCurrency').innerHTML = state.currencies.map((c) => `<option ${c === state.currency ? 'selected' : ''}>${c}</option>`).join('');
  $('#embedCode').textContent = `<iframe src="${location.origin}/?embed=1" style="width:420px;height:820px;border:0;border-radius:24px" title="Mis finanzas"></iframe>`;
  try {
    const s = await api('/api/excel/status');
    $('#xFile').textContent = s.file;
    $('#xState').textContent = s.error ? `Error: ${s.error}` : s.upToDate ? '✔ Al día con la base de datos' : 'Actualizando…';
    $('#xState').style.color = s.error ? 'var(--exp)' : s.upToDate ? 'var(--inc)' : '';
    $('#xTime').textContent = s.generatedAt ? new Date(s.generatedAt).toLocaleString(state.locale) : '—';
    $('#xRows').textContent = s.rows ?? '—';
    $('#xCharts').textContent = s.charts ?? '—';
  } catch (e) {
    $('#xState').textContent = e.message;
  }
}

async function downloadExcel() {
  const btn = $('#xDownload');
  btn.disabled = true;
  try {
    const res = await fetch('/api/excel', { credentials: 'same-origin' });
    if (res.status === 401) { showLogin(); return; }
    if (!res.ok) throw new Error('No se pudo generar el Excel');
    const blob = await res.blob();
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || 'finanzas.xlsx';
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Excel descargado');
    renderExcel();
  } catch (e) {
    toast(e.message, true);
  } finally {
    btn.disabled = false;
  }
}

/* ========================================================== formulario */
const form = $('#movForm');
const dlg = $('#formDlg');

function setFormType(type) {
  form.type.value = type;
  fillCategorySelect($('#mCategory'), type, false);
}

function openForm(m = null) {
  state.editing = m;
  form.reset();
  clearErrors();
  $('#formTitle').textContent = m ? 'Editar movimiento' : 'Nuevo movimiento';
  $('#mSave').textContent = m ? 'Guardar cambios' : 'Guardar';
  $('#mDelete').hidden = !m;
  setFormType(m ? m.type : 'egreso');
  if (m) {
    $('#mCategory').value = m.category;
    $('#mAmount').value = (m.cents / 100).toFixed(2).replace('.', ',');
    $('#mDesc').value = m.description;
    $('#mDate').value = m.date;
    form.querySelector(`input[name="method"][value="${m.method}"]`).checked = true;
  } else {
    $('#mDate').value = localToday();
    form.querySelector('input[name="method"][value="efectivo"]').checked = true;
  }
  dlg.showModal();
  setTimeout(() => $('#mAmount').focus(), 50);
}

function clearErrors() {
  $$('.ferr', form).forEach((e) => { e.textContent = ''; });
  $$('.field', form).forEach((f) => f.classList.remove('invalid'));
  $('#formError').hidden = true;
}

function showErrors(errors) {
  for (const [k, msg] of Object.entries(errors)) {
    const e = form.querySelector(`[data-err="${k}"]`);
    if (e) { e.textContent = msg; e.closest('.field')?.classList.add('invalid'); }
  }
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  clearErrors();
  const data = {
    type: form.type.value,
    amount: $('#mAmount').value,
    category: $('#mCategory').value,
    description: $('#mDesc').value,
    date: $('#mDate').value,
    method: form.querySelector('input[name="method"]:checked')?.value || '',
  };
  const v = validateMovement(data);
  if (!v.ok) { showErrors(v.errors); return; }
  const btn = $('#mSave');
  btn.disabled = true;
  try {
    const body = v.value;
    const r = state.editing
      ? await api(`/api/movements/${state.editing.id}`, { method: 'PUT', body })
      : await api('/api/movements', { method: 'POST', body });
    dlg.close();
    toast(`${state.editing ? 'Movimiento actualizado' : 'Movimiento guardado'}${r.excel?.synced ? ' · Excel actualizado' : ''}`);
    if (r.excel && !r.excel.synced) toast(`Guardado, pero el Excel no se pudo actualizar: ${r.excel.error}`, true);
    await reloadMovements();
  } catch (e) {
    if (e.body?.fields) showErrors(e.body.fields);
    $('#formError').textContent = e.message;
    $('#formError').hidden = false;
  } finally {
    btn.disabled = false;
  }
});

form.addEventListener('change', (ev) => {
  if (ev.target.name === 'type') setFormType(ev.target.value);
});
$$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
$('#mDelete').addEventListener('click', async () => {
  const m = state.editing;
  dlg.close();
  await confirmDelete(m);
});

async function reloadMovements() {
  const m = await api('/api/movements');
  state.movements = m.movements;
  state.rev = m.rev;
  renderAll();
}

function confirmDelete(m) {
  return new Promise((resolve) => {
    const c = $('#confirmDlg');
    $('#confirmText').textContent = `${m.type === 'ingreso' ? 'Ingreso' : 'Egreso'} de ${money(m.cents)} · ${m.description || m.category} (${fmtDate(m.date)}). Esta acción no se puede deshacer.`;
    c.returnValue = '';
    c.showModal();
    c.addEventListener('close', async () => {
      if (c.returnValue === 'ok') {
        try {
          const r = await api(`/api/movements/${m.id}`, { method: 'DELETE' });
          toast(`Movimiento eliminado${r.excel?.synced ? ' · Excel actualizado' : ''}`);
          await reloadMovements();
        } catch (e) { toast(e.message, true); }
      }
      resolve();
    }, { once: true });
  });
}

/* ========================================================= navegación */
function go(view) {
  state.view = view;
  $$('.view').forEach((v) => { v.hidden = v.dataset.view !== view; });
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === view));
  $('#app').scrollTop = 0;
  if (view === 'graficos') requestAnimationFrame(renderCharts);
  if (view === 'excel') renderExcel();
}

/* ============================================================= sesión */
function showLogin() {
  $('#app').hidden = true; $('#tabs').hidden = true; $('#fab').hidden = true;
  $('#login').hidden = false;
  setSync('Acceso protegido');
  $('#loginPass').focus();
}
function showApp() {
  $('#login').hidden = true;
  $('#app').hidden = false; $('#tabs').hidden = false; $('#fab').hidden = false;
  $('#logoutBtn').hidden = !state.authRequired;
}

$('#loginForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    await api('/api/login', { method: 'POST', body: { password: $('#loginPass').value } });
    $('#loginError').hidden = true;
    showApp();
    await loadAll();
  } catch (e) {
    $('#loginError').textContent = e.message;
    $('#loginError').hidden = false;
  }
});
$('#logoutBtn').addEventListener('click', async () => { await api('/api/logout', { method: 'POST' }); showLogin(); });

/* ============================================================ eventos */
$('#themeBtn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  localStorage.setItem('fin-theme', t);
  if (state.view === 'graficos') renderCharts();
});
$('#fab').addEventListener('click', () => openForm());
$$('#tabs button').forEach((b) => b.addEventListener('click', () => go(b.dataset.tab)));
document.addEventListener('click', (ev) => {
  const g = ev.target.closest('[data-goto]'); if (g) go(g.dataset.goto);
  const e = ev.target.closest('[data-edit]');
  if (e) openForm(state.movements.find((m) => m.id === Number(e.dataset.edit)));
  const d = ev.target.closest('[data-del]');
  if (d) confirmDelete(state.movements.find((m) => m.id === Number(d.dataset.del)));
});

['#fSearch', '#fType', '#fCategory', '#fFrom', '#fTo', '#fSort'].forEach((s) => $(s).addEventListener('input', () => {
  if (s === '#fType') fillCategorySelect($('#fCategory'), $('#fType').value, true);
  renderHistory();
}));
$('#fClear').addEventListener('click', () => {
  ['#fSearch', '#fFrom', '#fTo'].forEach((s) => { $(s).value = ''; });
  $('#fType').value = ''; $('#fSort').value = 'date-desc';
  fillCategorySelect($('#fCategory'), '', true); $('#fCategory').value = '';
  renderHistory();
});

$$('#granSeg button').forEach((b) => b.addEventListener('click', () => {
  state.gran = b.dataset.gran;
  Object.assign(state, (({ from, to }) => ({ chFrom: from, chTo: to }))(defaultRange(state.gran)));
  renderCharts();
}));
$('#chFrom').addEventListener('change', (e) => { if (e.target.value) { state.chFrom = e.target.value; renderCharts(); } });
$('#chTo').addEventListener('change', (e) => { if (e.target.value) { state.chTo = e.target.value; renderCharts(); } });

$('#xDownload').addEventListener('click', downloadExcel);
$('#sCurrency').addEventListener('change', async (e) => {
  try {
    const r = await api('/api/settings', { method: 'PUT', body: { currency: e.target.value } });
    state.currency = r.currency;
    toast(`Moneda: ${r.currency}${r.excel?.synced ? ' · Excel actualizado' : ''}`);
    renderAll();
  } catch (err) { toast(err.message, true); }
});
$('#copyEmbed').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#embedCode').textContent); toast('Código copiado'); } catch { toast('No se pudo copiar; selecciónalo manualmente', true); }
});

document.addEventListener('visibilitychange', refreshIfChanged);
setInterval(refreshIfChanged, 15000);

/* ============================================================== inicio */
$('#mMethods').innerHTML = METHODS.map((m) => `<label><input type="radio" name="method" value="${m}"><span>${METHOD_LABELS[m]}</span></label>`).join('');
fillCategorySelect($('#fCategory'), '', true);

(async function boot() {
  try {
    const s = await api('/api/session');
    state.authRequired = s.authRequired;
    if (s.authRequired && !s.authenticated) { showLogin(); return; }
    showApp();
    await loadAll();
  } catch (e) {
    if (e.status !== 401) { setSync('No se pudo conectar con el servidor', 'err'); toast(e.message, true); }
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('/sw.js').catch(() => {});
})();
