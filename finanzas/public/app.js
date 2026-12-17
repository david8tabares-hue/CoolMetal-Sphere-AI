/* Control Financiero Personal — cliente.
   Toda la información vive en el servidor (base de datos). El navegador solo
   guarda la preferencia de tema claro/oscuro. */
'use strict';

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const state = {
    catalog: null,
    settings: { currency: 'USD' },
    summary: null,
    view: 'dashboard',
    stats: { granularity: 'month', preset: '12m', from: '', to: '' },
    charts: {},
    movements: [],
  };

  // ───────────────────────── Utilidades ─────────────────────────
  const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const pad = (n) => String(n).padStart(2, '0');
  const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoLocal(new Date());

  let moneyFmt = null;
  function money(cents) {
    if (!moneyFmt) {
      const locale = state.catalog?.currencyLocales?.[state.settings.currency] || 'es';
      moneyFmt = new Intl.NumberFormat(locale, { style: 'currency', currency: state.settings.currency });
    }
    return moneyFmt.format(cents / 100);
  }
  const compactMoney = (value) => {
    const locale = state.catalog?.currencyLocales?.[state.settings.currency] || 'es';
    return new Intl.NumberFormat(locale, { style: 'currency', currency: state.settings.currency, notation: 'compact', maximumFractionDigits: 1 }).format(value);
  };
  const pct = (n) => (n === null || n === undefined ? '—' : `${String(Math.round(n * 10) / 10).replace('.', ',')}%`);

  function fmtDate(iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('es', opts);
  }
  function periodLabel(key, g) {
    if (g === 'year') return key;
    if (g === 'month') { const [y, m] = key.split('-'); return `${MONTHS_SHORT[Number(m) - 1]} ${y}`; }
    const [y, m, d] = key.split('-').map(Number);
    const base = `${d} ${MONTHS_SHORT[m - 1]}`;
    return g === 'week' ? `Sem. ${base}` : base + (y !== new Date().getFullYear() ? ` ${y}` : '');
  }
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) if (c !== null && c !== undefined) node.append(c);
    return node;
  }

  function toast(message, type = 'ok') {
    const t = el('div', { class: `toast ${type === 'err' ? 'err' : ''}`, text: message });
    $('#toasts').append(t);
    setTimeout(() => t.remove(), 4200);
  }

  // ───────────────────────── API ─────────────────────────
  async function api(path, { method = 'GET', body, raw } = {}) {
    const opts = { method, headers: {}, credentials: 'same-origin' };
    if (raw) { opts.body = raw; opts.headers['Content-Type'] = 'application/octet-stream'; }
    else if (body !== undefined) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
    const res = await fetch(`/api${path}`, opts);
    if (res.status === 401 && path !== '/login') { showLogin(); throw new Error('Sesión no iniciada'); }
    const data = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
    if (!res.ok) {
      const err = new Error(data?.error || `Error ${res.status}`);
      err.data = data;
      throw err;
    }
    return data;
  }

  // ───────────────────────── Login ─────────────────────────
  function showLogin() {
    $('#app').hidden = true;
    $('#login').hidden = false;
    $('#login input[name=password]').focus();
  }
  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#login-error').textContent = '';
    try {
      await api('/login', { method: 'POST', body: { password: e.target.password.value } });
      e.target.reset();
      $('#login').hidden = true;
      await start();
    } catch (err) {
      $('#login-error').textContent = err.message;
    }
  });
  $('#logout-btn').addEventListener('click', async () => {
    await api('/logout', { method: 'POST' });
    showLogin();
  });

  // ───────────────────────── Tema ─────────────────────────
  $('#theme-toggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('fin-theme', next); } catch { /* sin almacenamiento */ }
    renderCharts();
  });

  // ───────────────────────── Navegación ─────────────────────────
  const VIEWS = {
    dashboard: ['Dashboard', 'Tu situación financiera de un vistazo'],
    historial: ['Movimientos', 'Historial completo de ingresos y egresos'],
    estadisticas: ['Estadísticas', 'Gráficos y evolución de tus finanzas'],
    excel: ['Excel', 'Tu información organizada en un libro de Excel'],
  };
  function route() {
    // Atajo de la app instalada (mantener pulsado el icono → "Nuevo movimiento").
    if (location.hash === '#nuevo') {
      history.replaceState(null, '', '#dashboard');
      setTimeout(() => openForm(), 50);
    }
    const view = (location.hash || '#dashboard').slice(1);
    state.view = VIEWS[view] ? view : 'dashboard';
    $$('.view').forEach((v) => { v.hidden = v.dataset.view !== state.view; });
    $$('[data-view]').forEach((a) => { if (a.tagName === 'A') a.classList.toggle('active', a.dataset.view === state.view); });
    $('#view-title').textContent = VIEWS[state.view][0];
    $('#view-subtitle').textContent = VIEWS[state.view][1];
    refreshView();
  }
  window.addEventListener('hashchange', route);

  async function refreshView() {
    try {
      if (state.view === 'dashboard') await loadSummary();
      else if (state.view === 'historial') await loadMovements();
      else if (state.view === 'estadisticas') await loadStats();
      else if (state.view === 'excel') await loadExcelStatus();
    } catch (err) {
      if (err.message !== 'Sesión no iniciada') toast(err.message, 'err');
    }
  }

  // ───────────────────────── Dashboard ─────────────────────────
  const STATUS = {
    positivo: ['✓', 'Balance positivo', 'Tus ingresos superan a tus egresos.'],
    equilibrio: ['=', 'Punto de equilibrio', 'Tus egresos son iguales a tus ingresos.'],
    negativo: ['!', 'Números rojos', 'Tus egresos superan tus ingresos.'],
    sin_datos: ['·', 'Empieza a registrar', 'Añade tu primer ingreso o gasto con “Nuevo movimiento”.'],
  };
  const ALERT_ICON = { good: '✓', warning: '!', critical: '✕', info: 'i' };

  async function loadSummary() {
    state.summary = await api(`/summary?today=${today()}`);
    renderDashboard();
    updateSyncBadge(state.summary.excel);
  }

  function setMoney(id, cents, signColor = false) {
    const node = $(id);
    node.textContent = money(cents);
    if (signColor) {
      node.classList.toggle('pos', cents > 0);
      node.classList.toggle('neg', cents < 0);
    }
  }

  function renderDashboard() {
    const s = state.summary;
    const { totals: t, month: m, previousMonth: p } = s;
    const [ico, title, text] = STATUS[t.status];
    const banner = $('#status-banner');
    banner.className = `status-banner ${t.status}`;
    banner.replaceChildren(el('span', { class: 'ico', 'aria-hidden': 'true', text: ico }),
      el('div', {}, el('strong', { text: title }), el('span', { class: 'muted', text })));

    setMoney('#k-income', t.income);
    setMoney('#k-expense', t.expense);
    setMoney('#k-balance', t.balance, true);
    setMoney('#k-available', t.available, true);
    setMoney('#k-m-income', m.income);
    setMoney('#k-m-expense', m.expense);
    setMoney('#k-savings', m.savings);
    $('#k-income-note').textContent = `${t.count} movimiento${t.count === 1 ? '' : 's'} registrados`;
    $('#k-expense-note').textContent = t.income ? `${pct(t.expenseRatio)} de los ingresos` : 'Sin ingresos registrados';
    $('#k-balance-note').textContent = t.status === 'negativo' ? 'Números rojos' : t.status === 'positivo' ? 'Balance positivo' : t.status === 'equilibrio' ? 'Punto de equilibrio' : 'Sin movimientos';
    $('#k-m-income-note').textContent = capital(m.label);
    $('#k-m-expense-note').textContent = p.expense
      ? `${m.expense >= p.expense ? '▲' : '▼'} ${pct(Math.abs((m.expense - p.expense) / p.expense) * 100)} vs. ${p.label.split(' ')[0]}`
      : capital(m.label);
    $('#k-savings-note').textContent = m.income ? `${pct(m.savingsRate)} de los ingresos del mes` : 'Sin ingresos este mes';

    const ratio = t.expenseRatio;
    $('#k-ratio').textContent = ratio === null ? '—' : pct(ratio);
    const bar = $('#k-ratio-bar');
    bar.style.width = `${Math.min(ratio ?? 0, 100)}%`;
    bar.className = ratio >= 100 ? 'bad' : ratio >= 80 ? 'warn' : '';
    $('#k-ratio-note').textContent = ratio === null ? 'Registra ingresos para calcularlo' : 'de tus ingresos totales consumido';

    $('#alerts').replaceChildren(...s.alerts.map((a) => el('li', { class: `alert ${a.level}` },
      el('span', { class: 'ico', 'aria-hidden': 'true', text: ALERT_ICON[a.level] }),
      el('div', {}, el('b', { text: a.title }), el('p', { text: a.message })))));

    $('#dash-month-label').textContent = capital(m.label);

    // Últimos movimientos: los 6 más recientes.
    api('/movements?sort=date&order=desc').then(({ movements }) => {
      const recent = movements.slice(0, 6);
      $('#recent').replaceChildren(...(recent.length ? recent.map(recentItem)
        : [el('li', { class: 'empty', text: 'Todavía no hay movimientos.' })]));
    }).catch(() => {});

    renderCharts();
  }

  function recentItem(m) {
    const inc = m.type === 'ingreso';
    return el('li', {},
      el('span', { class: `dot ${inc ? 'in' : 'out'}`, 'aria-hidden': 'true', text: inc ? '↑' : '↓' }),
      el('div', { class: 'meta' }, el('b', { text: m.description || m.category }),
        el('span', { text: `${m.category} · ${fmtDate(m.date)}` })),
      el('span', { class: `amt ${inc ? 'pos' : 'neg'}`, text: `${inc ? '+' : '−'}${money(m.amount_cents)}` }));
  }

  // ───────────────────────── Gráficos ─────────────────────────
  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    return {
      income: v('--series-income'), expense: v('--series-expense'), balance: v('--series-balance'),
      savings: v('--series-savings'), grid: v('--grid'), text: v('--text-2'), surface: v('--surface'),
      tooltipBg: v('--text'), tooltipText: v('--surface'),
    };
  }

  function baseOptions(c, { horizontal = false, legend = true } = {}) {
    const valueAxis = {
      grid: { color: c.grid, drawTicks: false }, border: { display: false },
      ticks: { color: c.text, padding: 6, callback: (v) => compactMoney(v) },
    };
    const catAxis = { grid: { display: false }, border: { color: c.grid }, ticks: { color: c.text, maxRotation: 0, autoSkipPadding: 12 } };
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 500, easing: 'easeOutCubic' },
      indexAxis: horizontal ? 'y' : 'x',
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: legend, position: 'top', align: 'end', labels: { color: c.text, boxWidth: 10, boxHeight: 10, useBorderRadius: true, borderRadius: 3 } },
        tooltip: {
          backgroundColor: c.tooltipBg, titleColor: c.tooltipText, bodyColor: c.tooltipText,
          padding: 10, cornerRadius: 8, boxPadding: 4,
          callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${money(Math.round((horizontal ? ctx.parsed.x : ctx.parsed.y) * 100))}` },
        },
      },
      scales: horizontal ? { x: valueAxis, y: catAxis } : { x: catAxis, y: valueAxis },
    };
  }

  function drawChart(id, config) {
    state.charts[id]?.destroy();
    const canvas = document.getElementById(id);
    if (!canvas || !window.Chart) return;
    state.charts[id] = new window.Chart(canvas, config);
  }

  const toUnits = (cents) => cents / 100;
  const barStyle = (color) => ({ backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 34, categoryPercentage: 0.7, barPercentage: 0.9 });
  const lineStyle = (color) => ({ borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 3, pointHoverRadius: 5, tension: 0.25, pointBackgroundColor: color });

  function renderCharts() {
    const c = themeColors();
    if (state.view === 'dashboard' && state.summary) {
      const months = state.summary.monthly.slice(-12);
      drawChart('c-dash-flow', {
        type: 'bar',
        data: {
          labels: months.map((x) => periodLabel(x.period, 'month')),
          datasets: [
            { label: 'Ingresos', data: months.map((x) => toUnits(x.income)), ...barStyle(c.income) },
            { label: 'Egresos', data: months.map((x) => toUnits(x.expense)), ...barStyle(c.expense) },
          ],
        },
        options: baseOptions(c),
      });
      const cats = state.summary.monthCategories;
      $('#dash-cats-empty').hidden = cats.length > 0;
      $('#c-dash-cats').parentElement.hidden = cats.length === 0;
      drawCategoryChart('c-dash-cats', cats, c);
    }
    if (state.view === 'estadisticas' && state.stats.data) renderStatsCharts(c);
  }

  function drawCategoryChart(id, cats, c) {
    const opts = baseOptions(c, { horizontal: true, legend: false });
    opts.interaction = { mode: 'nearest', axis: 'y', intersect: false };
    opts.plugins.tooltip.callbacks.label = (ctx) => {
      const row = cats[ctx.dataIndex];
      return ` ${money(row.total)} · ${pct(row.share)} del gasto · ${row.count} mov.`;
    };
    drawChart(id, {
      type: 'bar',
      data: {
        labels: cats.map((x) => x.category),
        datasets: [{ label: 'Gasto', data: cats.map((x) => toUnits(x.total)), ...barStyle(c.expense), maxBarThickness: 22, categoryPercentage: 0.8 }],
      },
      options: opts,
    });
  }

  // ───────────────────────── Estadísticas ─────────────────────────
  function presetRange(preset) {
    const now = new Date();
    const to = isoLocal(now);
    if (preset === '30d') { const d = new Date(now); d.setDate(d.getDate() - 29); return [isoLocal(d), to]; }
    if (preset === '90d') { const d = new Date(now); d.setMonth(d.getMonth() - 3); return [isoLocal(d), to]; }
    if (preset === '12m') { const d = new Date(now.getFullYear(), now.getMonth() - 11, 1); return [isoLocal(d), to]; }
    if (preset === 'ytd') return [`${now.getFullYear()}-01-01`, to];
    return ['', ''];
  }

  function syncStatsControls() {
    const st = state.stats;
    if (st.preset !== 'custom') [st.from, st.to] = presetRange(st.preset);
    $('#range-preset').value = st.preset;
    $('#s-from').value = st.from;
    $('#s-to').value = st.to;
    $$('#granularity button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.g === st.granularity)));
  }

  $('#granularity').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-g]');
    if (!b) return;
    state.stats.granularity = b.dataset.g;
    loadStats();
  });
  $('#range-preset').addEventListener('change', (e) => { state.stats.preset = e.target.value; loadStats(); });
  ['#s-from', '#s-to'].forEach((id) => $(id).addEventListener('change', () => {
    state.stats.preset = 'custom';
    state.stats.from = $('#s-from').value;
    state.stats.to = $('#s-to').value;
    loadStats();
  }));

  async function loadStats() {
    syncStatsControls();
    const { granularity, from, to } = state.stats;
    const qs = new URLSearchParams({ today: today(), granularity, from, to });
    const data = await api(`/summary?${qs}`);
    state.stats.data = data;
    state.summary = data;
    const pt = data.period.totals;
    setMoney('#p-income', pt.income);
    setMoney('#p-expense', pt.expense);
    setMoney('#p-balance', pt.balance, true);
    $('#p-rate').textContent = pt.income ? `${pct((pt.balance / pt.income) * 100)} de los ingresos` : 'Sin ingresos en el periodo';

    const rows = data.period.series;
    $('#period-empty').hidden = rows.length > 0;
    $('#period-table tbody').replaceChildren(...[...rows].reverse().map((r) => el('tr', {},
      el('td', { text: periodLabel(r.period, granularity) }),
      el('td', { class: 'num pos', text: money(r.income) }),
      el('td', { class: 'num neg', text: money(r.expense) }),
      el('td', { class: `num ${r.balance < 0 ? 'neg' : ''}`, text: money(r.balance) }),
      el('td', { class: 'num', text: pct(r.savingsRate) }),
      el('td', { class: `num ${r.cumulative < 0 ? 'neg' : ''}`, text: money(r.cumulative) }))));
    renderCharts();
    updateSyncBadge(data.excel);
  }

  function renderStatsCharts(c) {
    const { period } = state.stats.data;
    const g = period.granularity;
    const labels = period.series.map((r) => periodLabel(r.period, g));
    drawChart('c-flow', {
      type: 'bar',
      data: { labels, datasets: [
        { label: 'Ingresos', data: period.series.map((r) => toUnits(r.income)), ...barStyle(c.income) },
        { label: 'Egresos', data: period.series.map((r) => toUnits(r.expense)), ...barStyle(c.expense) },
      ] },
      options: baseOptions(c),
    });
    drawChart('c-balance', {
      type: 'line',
      data: { labels, datasets: [{ label: 'Balance acumulado', data: period.series.map((r) => toUnits(r.cumulative)), ...lineStyle(c.balance), fill: { target: 'origin', above: hexAlpha(c.balance, 0.1), below: hexAlpha(c.expense, 0.12) } }] },
      options: baseOptions(c, { legend: false }),
    });
    drawCategoryChart('c-cats', period.categories, c);

    const months = period.monthly;
    const current = state.stats.data.month.key;
    const monthOpts = baseOptions(c, { legend: false });
    drawChart('c-months', {
      type: 'bar',
      data: {
        labels: months.map((r) => periodLabel(r.period, 'month')),
        datasets: [{ label: 'Gastos', data: months.map((r) => toUnits(r.expense)), ...barStyle(c.expense),
          backgroundColor: months.map((r) => (r.period === current ? c.expense : hexAlpha(c.expense, 0.45))) }],
      },
      options: monthOpts,
    });

    const savOpts = baseOptions(c, { legend: false });
    savOpts.plugins.tooltip.callbacks.label = (ctx) => {
      const r = period.series[ctx.dataIndex];
      return ` Ahorro: ${money(r.balance)}${r.savingsRate !== null ? ` (${pct(r.savingsRate)} de los ingresos)` : ''}`;
    };
    drawChart('c-savings', {
      type: 'bar',
      data: { labels, datasets: [{ label: 'Ahorro', data: period.series.map((r) => toUnits(r.balance)), ...barStyle(c.savings),
        backgroundColor: period.series.map((r) => (r.balance >= 0 ? c.savings : c.expense)) }] },
      options: savOpts,
    });
  }

  function hexAlpha(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  // ───────────────────────── Historial ─────────────────────────
  const filters = $('#filters');
  let filterTimer = null;
  filters.addEventListener('input', () => { clearTimeout(filterTimer); filterTimer = setTimeout(loadMovements, 200); });
  filters.addEventListener('reset', () => setTimeout(() => { fillFilterCategories(); loadMovements(); }, 0));
  filters.type.addEventListener('change', fillFilterCategories);

  function fillFilterCategories() {
    const type = filters.type.value;
    const current = filters.category.value;
    const cats = type ? state.catalog.categories[type] : [...state.catalog.categories.ingreso, ...state.catalog.categories.egreso];
    filters.category.replaceChildren(el('option', { value: '', text: 'Todas' }), ...cats.map((c) => el('option', { value: c, text: c })));
    if (cats.includes(current)) filters.category.value = current;
  }

  async function loadMovements() {
    const [sort, order] = filters.sort.value.split(':');
    const qs = new URLSearchParams({
      q: filters.q.value, type: filters.type.value, category: filters.category.value,
      from: filters.from.value, to: filters.to.value, sort, order,
    });
    const { movements, totals, count } = await api(`/movements?${qs}`);
    state.movements = movements;
    $('#mov-empty').hidden = movements.length > 0;
    $('#mov-table tbody').replaceChildren(...movements.map(movementRow));
    $('#filter-totals').replaceChildren(
      el('span', {}, `${count} movimiento${count === 1 ? '' : 's'}`),
      el('span', {}, 'Ingresos: ', el('b', { class: 'pos', text: money(totals.income) })),
      el('span', {}, 'Egresos: ', el('b', { class: 'neg', text: money(totals.expense) })),
      el('span', {}, 'Balance: ', el('b', { class: totals.balance < 0 ? 'neg' : 'pos', text: money(totals.balance) })));
  }

  function movementRow(m) {
    const inc = m.type === 'ingreso';
    return el('tr', {},
      el('td', { class: 'c-id id-cell', text: `#${m.id}` }),
      el('td', { class: 'c-date', text: fmtDate(m.date) }),
      el('td', { class: 'c-type' }, el('span', { class: `pill ${inc ? 'in' : 'out'}`, text: inc ? 'Ingreso' : 'Egreso' })),
      el('td', { class: 'c-cat', text: m.category }),
      el('td', { class: 'c-desc desc', title: m.description, text: m.description || '—' }),
      el('td', { class: 'c-method', text: state.catalog.paymentMethods[m.payment_method] || m.payment_method }),
      el('td', { class: `c-amt num ${inc ? 'pos' : 'neg'}`, text: `${inc ? '+' : '−'}${money(m.amount_cents)}` }),
      el('td', { class: 'c-act' }, el('div', { class: 'row-actions' },
        el('button', { class: 'btn btn-sm btn-ghost', type: 'button', 'aria-label': `Editar movimiento ${m.id}`, onclick: () => openForm(m), text: 'Editar' }),
        el('button', { class: 'btn btn-sm btn-danger-ghost', type: 'button', 'aria-label': `Eliminar movimiento ${m.id}`, onclick: () => confirmDelete(m), text: 'Eliminar' }))));
  }

  // ───────────────────────── Formulario ─────────────────────────
  const dialog = $('#mov-dialog');
  const form = $('#mov-form');

  function fillFormCategories(selected) {
    const type = form.type.value;
    const cats = state.catalog.categories[type];
    form.category.replaceChildren(...cats.map((c) => el('option', { value: c, text: c })));
    form.category.value = cats.includes(selected) ? selected : cats[0];
  }
  $$('input[name=type]', form).forEach((r) => r.addEventListener('change', () => fillFormCategories()));

  function clearFormErrors() {
    $$('.field-error', form).forEach((e) => { e.textContent = ''; });
    $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
    $('#mov-error').textContent = '';
  }

  function openForm(m = null) {
    form.reset();
    clearFormErrors();
    form.id.value = m?.id ?? '';
    $(`input[name=type][value=${m?.type || 'egreso'}]`, form).checked = true;
    fillFormCategories(m?.category);
    form.amount.value = m ? (m.amount_cents / 100).toFixed(2) : '';
    form.date.value = m?.date || today();
    form.description.value = m?.description || '';
    $(`input[name=payment_method][value=${m?.payment_method || 'efectivo'}]`, form).checked = true;
    $('#mov-title').textContent = m ? `Editar movimiento #${m.id}` : 'Nuevo movimiento';
    $('#mov-delete').hidden = !m;
    dialog.showModal();
    setTimeout(() => form.amount.focus(), 30);
  }
  $$('[data-action=new]').forEach((b) => b.addEventListener('click', () => openForm()));
  $$('[data-close]', dialog).forEach((b) => b.addEventListener('click', () => dialog.close()));
  $('#mov-delete').addEventListener('click', () => {
    const m = state.movements.find((x) => String(x.id) === form.id.value) || { id: Number(form.id.value) };
    dialog.close();
    confirmDelete(m);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors();
    const payload = {
      type: form.type.value,
      amount: form.amount.value.trim(),
      category: form.category.value,
      description: form.description.value.trim(),
      payment_method: form.payment_method.value,
      date: form.date.value,
    };
    const id = form.id.value;
    const btn = $('#mov-save');
    btn.disabled = true;
    try {
      const res = await api(id ? `/movements/${id}` : '/movements', { method: id ? 'PUT' : 'POST', body: payload });
      dialog.close();
      toast(id ? 'Movimiento actualizado · Excel sincronizado' : 'Movimiento guardado · Excel sincronizado');
      afterChange(res.excel);
    } catch (err) {
      const errors = err.data?.errors;
      if (errors) {
        for (const [k, msg] of Object.entries(errors)) {
          const slot = $(`.field-error[data-for="${k}"]`, form);
          if (slot) slot.textContent = msg; else $('#mov-error').textContent = msg;
          form.elements[k]?.setAttribute?.('aria-invalid', 'true');
        }
      } else {
        $('#mov-error').textContent = err.message;
      }
    } finally {
      btn.disabled = false;
    }
  });

  // ───────────────────────── Eliminar ─────────────────────────
  const confirmDialog = $('#confirm-dialog');
  function confirmDelete(m) {
    const desc = m.amount_cents
      ? `${m.type === 'ingreso' ? 'Ingreso' : 'Egreso'} de ${money(m.amount_cents)} · ${m.category}${m.description ? ` · “${m.description}”` : ''} (${fmtDate(m.date)}). Los balances y el Excel se recalcularán.`
      : `Movimiento #${m.id}. Los balances y el Excel se recalcularán.`;
    $('#confirm-text').textContent = desc;
    confirmDialog.returnValue = '';
    confirmDialog.showModal();
    confirmDialog.addEventListener('close', async function onClose() {
      confirmDialog.removeEventListener('close', onClose);
      if (confirmDialog.returnValue !== 'ok') return;
      try {
        const res = await api(`/movements/${m.id}`, { method: 'DELETE' });
        toast('Movimiento eliminado · Excel sincronizado');
        afterChange(res.excel);
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  }

  function afterChange(excelStatus) {
    updateSyncBadge(excelStatus);
    refreshView();
  }

  // ───────────────────────── Excel ─────────────────────────
  function updateSyncBadge(status) {
    if (!status) return;
    const b = $('#sync-badge');
    b.className = `sync-badge ${status.ok ? 'ok' : status.ok === false ? 'err' : ''}`;
    b.textContent = status.ok
      ? `Excel sincronizado · ${new Date(status.updatedAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`
      : status.ok === false ? 'Error al actualizar Excel' : 'Excel…';
  }

  async function loadExcelStatus() {
    const status = await api('/excel/status');
    updateSyncBadge(status);
    $('#x-updated').textContent = status.updatedAt ? new Date(status.updatedAt).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'medium' }) : '—';
    $('#x-count').textContent = String(status.count ?? '—');
    $('#x-engine').textContent = state.catalog.engine === 'postgres' ? 'PostgreSQL (nube)' : 'SQLite (archivo local)';
    $('#x-state').textContent = status.ok ? 'Sincronizado con la base de datos' : status.ok === false ? `Error: ${status.error}` : 'Pendiente';
    $('#currency').value = state.settings.currency;
  }

  $('#download-excel').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await fetch(`/api/excel?today=${today()}`, { credentials: 'same-origin' });
      if (res.status === 401) return showLogin();
      if (!res.ok) throw new Error('No se pudo generar el Excel.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = el('a', { href: url, download: `finanzas-${today()}.xlsx` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast('Excel descargado');
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      btn.disabled = false;
    }
  });

  $('#import-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const file = f.file.files[0];
    const errList = $('#import-errors');
    errList.replaceChildren();
    if (!file) return;
    const mode = f.mode.value;
    if (mode === 'replace' && !window.confirm('Se borrarán TODOS los movimientos actuales y se sustituirán por los del archivo. ¿Continuar?')) return;
    const btn = $('button[type=submit]', f);
    btn.disabled = true;
    try {
      const res = await api(`/import?mode=${mode}`, { method: 'POST', raw: file });
      toast(`${res.inserted} movimiento(s) importados · Excel sincronizado`);
      f.reset();
      afterChange(res.excel);
    } catch (err) {
      errList.replaceChildren(el('li', { text: err.message }), ...(err.data?.details || []).map((d) => el('li', { text: d })));
    } finally {
      btn.disabled = false;
    }
  });

  $('#currency').addEventListener('change', async (e) => {
    try {
      const res = await api('/settings', { method: 'PUT', body: { currency: e.target.value } });
      state.settings = res.settings;
      moneyFmt = null;
      toast(`Moneda: ${res.settings.currency} · Excel actualizado`);
      afterChange(res.excel);
    } catch (err) {
      toast(err.message, 'err');
    }
  });

  // ───────────────────────── Arranque ─────────────────────────
  async function start() {
    const auth = await api('/auth');
    if (auth.required && !auth.authenticated) return showLogin();
    $('#logout-btn').hidden = !auth.required;
    const [catalog, settings] = await Promise.all([api('/catalog'), api('/settings')]);
    state.catalog = catalog;
    state.settings = settings;
    moneyFmt = null;

    $('#payment-chips').replaceChildren(...Object.entries(catalog.paymentMethods).map(([k, v]) =>
      el('label', {}, el('input', { type: 'radio', name: 'payment_method', value: k }), el('span', { text: v }))));
    $('#currency').replaceChildren(...catalog.currencies.map((c) => el('option', { value: c, text: c })));
    fillFilterCategories();

    $('#app').hidden = false;
    route();
  }

  // App instalable: registra el service worker (necesario para "Instalar app" en Android).
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }

  start().catch((err) => {
    if (err.message !== 'Sesión no iniciada') {
      document.body.prepend(el('p', { class: 'form-error', text: `No se pudo conectar con el servidor: ${err.message}` }));
    }
  });
})();
