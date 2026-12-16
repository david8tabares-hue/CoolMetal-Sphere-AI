/* Control Financiero Personal – lógica de la interfaz.
   Todos los datos vienen de la API (/api/...), que los guarda en la base de datos
   y regenera el Excel en cada cambio. localStorage solo guarda el tema elegido. */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const state = { meta: null, group: "month", charts: {}, summary: null };

const CAT_COLORS = {
  "Alimentación": "#f97316", "Transporte": "#0ea5e9", "Entretenimiento": "#a855f7",
  "Educación": "#6366f1", "Salud": "#14b8a6", "Compras personales": "#ec4899",
  "Servicios y suscripciones": "#eab308", "Deudas": "#ef4444", "Otros gastos": "#64748b",
  "Salario": "#16a34a", "Negocios": "#059669", "Inversiones": "#0d9488", "Ventas": "#65a30d", "Otros ingresos": "#84cc16",
};
const ICONS = { success: "✅", warning: "⚠️", danger: "⛔", info: "💡" };

// ------------------------------------------------------------------ utilidades
const nf = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" });
const money = (v) => (v < 0 ? "-" : "") + (state.meta?.currency_symbol ?? "$") + nf.format(Math.abs(v || 0));
const pctTxt = (v) => (v === null || v === undefined ? "—" : `${nf.format(v).replace(/,00$/, "")}%`);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const localISO = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const fmtDate = (iso) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { "Content-Type": "application/json" }, ...opts });
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const j = await res.json();
      msg = Array.isArray(j.detail) ? j.detail.map((d) => d.msg.replace(/^Value error, /, "")).join(". ") : j.detail || msg;
    } catch { /* sin cuerpo */ }
    throw new Error(msg);
  }
  return res.json();
}

function toast(msg, type = "") {
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.textContent = msg;
  $("#toasts").append(t);
  setTimeout(() => t.remove(), 3200);
}

// ------------------------------------------------------------------ navegación
const TITLES = {
  dashboard: ["Dashboard", "Tu situación financiera en tiempo real"],
  stats: ["Estadísticas", "Gráficos interactivos por día, semana, mes o año"],
  history: ["Historial", "Todos tus movimientos registrados"],
};
function showView(v) {
  $$(".view").forEach((s) => s.classList.toggle("active", s.id === `view-${v}`));
  $$(".nav-item[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  [$("#viewTitle").textContent, $("#viewSubtitle").textContent] = TITLES[v];
  location.hash = v;
  if (v === "stats") loadStats();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ------------------------------------------------------------------ gráficos
function baseOptions(extra = {}) {
  const text = cssVar("--muted"), grid = cssVar("--border");
  return {
    responsive: true, maintainAspectRatio: false, animation: { duration: 500 },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { labels: { color: text, usePointStyle: true, boxWidth: 8 } },
      tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.dataset.yAxisID === "pct" ? pctTxt(c.raw) : money(c.raw)}` } },
    },
    scales: {
      x: { ticks: { color: text, maxRotation: 0, autoSkip: true }, grid: { display: false } },
      y: { ticks: { color: text, callback: (v) => money(v).replace(/,00$/, "") }, grid: { color: grid } },
    },
    ...extra,
  };
}
function draw(id, config) {
  state.charts[id]?.destroy();
  state.charts[id] = new Chart($(`#${id}`), config);
}
function doughnut(id, cats) {
  const text = cssVar("--muted");
  draw(id, {
    type: "doughnut",
    data: { labels: cats.map((c) => c.category), datasets: [{ data: cats.map((c) => c.total), backgroundColor: cats.map((c) => CAT_COLORS[c.category] || "#94a3b8"), borderColor: cssVar("--surface"), borderWidth: 2 }] },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: "62%",
      plugins: {
        legend: { position: innerWidth < 600 ? "bottom" : "right", labels: { color: text, usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
        tooltip: { callbacks: { label: (c) => `${c.label}: ${money(c.raw)} (${pctTxt(cats[c.dataIndex].pct)})` } },
      },
    },
  });
}

// ------------------------------------------------------------------ dashboard
async function loadSummary() {
  const s = await api(`/api/summary?today=${localISO()}`);
  state.summary = s;
  const k = s.kpis;
  const banner = {
    positivo: ["↑", "Balance positivo", "Has gastado menos de lo que has ingresado."],
    equilibrio: ["=", "Punto de equilibrio", "Tus egresos son iguales a tus ingresos."],
    negativo: ["!", "Números rojos", "Tus egresos superan tus ingresos."],
  }[k.estado];
  const sb = $("#statusBanner");
  sb.className = `status-banner ${k.estado}`;
  sb.innerHTML = k.num_movimientos
    ? `<span class="dot">${banner[0]}</span><div>${banner[1]} · ${money(k.balance)}<small>${banner[2]}</small></div>`
    : `<span class="dot">+</span><div>Empieza registrando un movimiento<small>Pulsa «Nuevo movimiento» para añadir tu primer ingreso o gasto.</small></div>`;

  const gp = k.gasto_pct ?? (k.egresos_totales > 0 ? 100 : 0);
  const barColor = gp >= 100 ? cssVar("--red") : gp >= 80 ? cssVar("--amber") : cssVar("--green");
  const cards = [
    ["green", "↑", "Ingresos totales", money(k.ingresos_totales), `${k.num_movimientos} movimientos registrados`],
    ["red", "↓", "Egresos totales", money(k.egresos_totales), "Suma de todos tus gastos"],
    [k.balance >= 0 ? "green" : "red", "=", "Balance actual", money(k.balance), "Ingresos − egresos"],
    [k.saldo_disponible >= 0 ? "green" : "red", "◎", "Saldo disponible", money(k.saldo_disponible), "Balance hasta hoy (sin movimientos futuros)"],
    ["green", "↗", `Ingresos del mes`, money(k.ingresos_mes), k.mes_label],
    ["red", "↘", `Gastos del mes`, money(k.egresos_mes), `${k.mes_label} · mes anterior ${money(k.egresos_mes_anterior)}`],
    [k.ahorro_mes >= 0 ? "green" : "red", "✦", "Ahorro del mes", money(k.ahorro_mes), k.ahorro_pct_mes === null ? "Sin ingresos este mes" : `${pctTxt(k.ahorro_pct_mes)} de tus ingresos del mes`],
    [gp >= 100 ? "red" : gp >= 80 ? "amber" : "blue", "%", "Porcentaje de gastos", k.gasto_pct === null ? "—" : pctTxt(k.gasto_pct),
      `de tus ingresos consumido · este mes ${pctTxt(k.gasto_pct_mes)}`, Math.min(gp, 100), barColor],
  ];
  $("#kpis").innerHTML = cards.map(([cls, ico, label, value, sub, bar, color]) => `
    <div class="card kpi ${cls}">
      <div class="label"><i>${ico}</i>${esc(label)}</div>
      <div class="value" title="${esc(value)}">${esc(value)}</div>
      <div class="sub">${esc(sub)}</div>
      ${bar !== undefined ? `<div class="bar"><span style="width:${bar}%;background:${color}"></span></div>` : ""}
    </div>`).join("");

  $("#alerts").innerHTML = s.alerts.map((a, i) => `
    <li class="${a.level}" style="animation-delay:${i * 50}ms"><span class="ico">${ICONS[a.level]}</span>
      <div><strong>${esc(a.title)}</strong><span>${esc(a.message)}</span></div></li>`).join("");

  // Gráfico mensual (últimos 12 meses)
  const months = s.monthly.slice(-12);
  draw("chartDashMonthly", {
    type: "bar",
    data: { labels: months.map((m) => m.label), datasets: [
      { label: "Ingresos", data: months.map((m) => m.ingresos), backgroundColor: cssVar("--green"), borderRadius: 6 },
      { label: "Egresos", data: months.map((m) => m.egresos), backgroundColor: cssVar("--red"), borderRadius: 6 },
    ] },
    options: baseOptions(),
  });
  const monthCats = await api(`/api/stats?group=month&from=${k.mes}-01&to=${localISO(new Date(+k.mes.slice(0, 4), +k.mes.slice(5), 0))}`);
  $("#catMonthLabel").textContent = k.mes_label;
  $("#dashCatsEmpty").classList.toggle("hidden", monthCats.categorias.length > 0);
  $("#chartDashCats").parentElement.classList.toggle("hidden", !monthCats.categorias.length);
  doughnut("chartDashCats", monthCats.categorias);
}

async function loadRecent() {
  const r = await api("/api/movements?sort=date&order=desc");
  const items = r.items.slice(0, 7);
  $("#recent").innerHTML = items.length ? items.map((m) => `
    <li><span class="badge-ico ${m.type}">${m.type === "ingreso" ? "↑" : "↓"}</span>
      <div class="info"><b>${esc(m.description || m.category)}</b><small>${esc(m.category)} · ${fmtDate(m.date)} · ${esc(m.method)}</small></div>
      <span class="amt ${m.type}">${m.type === "ingreso" ? "+" : "−"}${money(m.amount)}</span></li>`).join("")
    : `<li class="empty" style="justify-content:center">Sin movimientos todavía</li>`;
}

// ------------------------------------------------------------------ estadísticas
async function loadStats() {
  const p = new URLSearchParams({ group: state.group });
  if ($("#statsFrom").value) p.set("from", $("#statsFrom").value);
  if ($("#statsTo").value) p.set("to", $("#statsTo").value);
  const s = await api(`/api/stats?${p}`);
  const labels = s.series.map((b) => b.label);
  const t = s.totales;
  $("#statsTotals").innerHTML = [
    ["green", "↑", "Ingresos del periodo", money(t.ingresos)],
    ["red", "↓", "Egresos del periodo", money(t.egresos)],
    [t.balance >= 0 ? "green" : "red", "=", "Balance del periodo", money(t.balance)],
  ].map(([c, i, l, v]) => `<div class="card kpi ${c}"><div class="label"><i>${i}</i>${l}</div><div class="value">${v}</div></div>`).join("");

  draw("chartIncExp", {
    type: "bar",
    data: { labels, datasets: [
      { label: "Ingresos", data: s.series.map((b) => b.ingresos), backgroundColor: cssVar("--green"), borderRadius: 6 },
      { label: "Egresos", data: s.series.map((b) => b.egresos), backgroundColor: cssVar("--red"), borderRadius: 6 },
    ] },
    options: baseOptions(),
  });
  const blue = cssVar("--blue");
  draw("chartBalance", {
    type: "line",
    data: { labels, datasets: [{
      label: "Balance acumulado", data: s.series.map((b) => b.balance_acumulado), borderColor: blue, backgroundColor: blue + "22",
      fill: true, tension: .3, pointRadius: s.series.length > 60 ? 0 : 3,
      segment: { borderColor: (ctx) => (ctx.p1.parsed.y < 0 ? cssVar("--red") : blue) },
    }] },
    options: baseOptions(),
  });
  doughnut("chartCats", s.categorias);
  const cats = s.categorias.map((c) => c.category);
  draw("chartCompare", {
    type: "bar",
    data: { labels, datasets: cats.map((c) => ({ label: c, data: s.series.map((b) => b.categorias[c] || 0), backgroundColor: CAT_COLORS[c], stack: "g" })) },
    options: baseOptions({
      plugins: {
        legend: { labels: { color: cssVar("--muted"), usePointStyle: true, boxWidth: 8, font: { size: 11 } } },
        tooltip: { callbacks: {
          label: (c) => (c.raw ? `${c.dataset.label}: ${money(c.raw)}` : null),
          footer: (items) => { const b = s.series[items[0].dataIndex]; return `Total: ${money(b.egresos)}${b.variacion_egresos_pct !== null ? ` (${b.variacion_egresos_pct > 0 ? "+" : ""}${pctTxt(b.variacion_egresos_pct)} vs. anterior)` : ""}`; },
        } },
      },
      scales: { ...baseOptions().scales, x: { ...baseOptions().scales.x, stacked: true }, y: { ...baseOptions().scales.y, stacked: true } },
    }),
  });
  const g = cssVar("--green"), r = cssVar("--red");
  draw("chartSavings", {
    data: { labels, datasets: [
      { type: "bar", label: "Ahorro", data: s.series.map((b) => b.ahorro), backgroundColor: s.series.map((b) => (b.ahorro >= 0 ? g : r)), borderRadius: 6, order: 2 },
      { type: "line", label: "% de ahorro", yAxisID: "pct", data: s.series.map((b) => b.ahorro_pct), borderColor: blue, backgroundColor: blue, tension: .3, spanGaps: true, order: 1 },
    ] },
    options: baseOptions({
      scales: { ...baseOptions().scales, pct: { position: "right", grid: { display: false }, ticks: { color: cssVar("--muted"), callback: (v) => `${v}%` } } },
    }),
  });
}

function setPreset(p) {
  const today = new Date();
  let from = "";
  if (p === "30d") { const d = new Date(today); d.setDate(d.getDate() - 29); from = localISO(d); state.group = "day"; }
  if (p === "6m") { from = localISO(new Date(today.getFullYear(), today.getMonth() - 5, 1)); state.group = "month"; }
  if (p === "ytd") { from = `${today.getFullYear()}-01-01`; state.group = "month"; }
  if (p === "all") state.group = state.group === "day" ? "month" : state.group;
  $("#statsFrom").value = from;
  $("#statsTo").value = p === "all" ? "" : localISO(today);
  $$("#groupSeg button").forEach((b) => b.classList.toggle("active", b.dataset.group === state.group));
  loadStats();
}

// ------------------------------------------------------------------ historial
async function loadHistory() {
  const [sort, order] = $("#fSort").value.split(":");
  const p = new URLSearchParams({ sort, order });
  for (const [k, id] of [["q", "#fQ"], ["type", "#fType"], ["category", "#fCategory"], ["from", "#fFrom"], ["to", "#fTo"]]) {
    if ($(id).value) p.set(k, $(id).value);
  }
  const r = await api(`/api/movements?${p}`);
  $("#historyTable tbody").innerHTML = r.items.map((m) => `
    <tr data-id="${m.id}">
      <td class="muted">#${m.id}</td><td>${fmtDate(m.date)}</td>
      <td><span class="pill ${m.type}">${m.type === "ingreso" ? "Ingreso" : "Egreso"}</span></td>
      <td>${esc(m.category)}</td><td class="desc" title="${esc(m.description)}">${esc(m.description) || '<span class="muted">—</span>'}</td>
      <td>${esc(m.method)}</td>
      <td class="num amt ${m.type}">${m.type === "ingreso" ? "+" : "−"}${money(m.amount)}</td>
      <td class="num ${m.balance < 0 ? "neg" : ""}">${money(m.balance)}</td>
      <td class="actions">
        <button class="icon-btn" data-edit="${m.id}" title="Editar" aria-label="Editar movimiento ${m.id}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg></button>
        <button class="icon-btn del" data-del="${m.id}" title="Eliminar" aria-label="Eliminar movimiento ${m.id}"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
      </td>
    </tr>`).join("");
  $("#historyEmpty").classList.toggle("hidden", r.count > 0);
  $("#historyTotals").innerHTML = `<span><b>${r.count}</b> movimientos</span>
    <span>Ingresos: <b class="amt ingreso">${money(r.totals.ingresos)}</b></span>
    <span>Egresos: <b class="amt egreso">${money(r.totals.egresos)}</b></span>
    <span>Neto: <b class="${r.totals.balance < 0 ? "neg" : "amt ingreso"}">${money(r.totals.balance)}</b></span>`;
}

function fillCategoryFilter() {
  const sel = $("#fCategory"), t = $("#fType").value, cur = sel.value;
  const groups = t ? { [t]: state.meta.categories[t] } : state.meta.categories;
  sel.innerHTML = `<option value="">Todas</option>` + Object.entries(groups).map(([k, cats]) =>
    `<optgroup label="${k === "ingreso" ? "Ingresos" : "Egresos"}">${cats.map((c) => `<option>${esc(c)}</option>`).join("")}</optgroup>`).join("");
  sel.value = [...sel.options].some((o) => o.value === cur) ? cur : "";
}

// ------------------------------------------------------------------ formulario
const dlg = $("#movementDialog"), form = $("#movementForm");
function fillFormCategories(type, value) {
  form.category.innerHTML = state.meta.categories[type].map((c) => `<option>${esc(c)}</option>`).join("");
  if (value) form.category.value = value;
}
function openForm(m = null) {
  form.reset();
  $("#formError").textContent = "";
  form.id.value = m?.id ?? "";
  const type = m?.type ?? "egreso";
  form.querySelector(`input[name=type][value=${type}]`).checked = true;
  fillFormCategories(type, m?.category);
  form.amount.value = m?.amount ?? "";
  form.date.value = m?.date ?? localISO();
  form.description.value = m?.description ?? "";
  form.method.value = m?.method ?? state.meta.methods[0];
  $("#formTitle").textContent = m ? `Editar movimiento #${m.id}` : "Nuevo movimiento";
  $("#formSubmit").textContent = m ? "Guardar cambios" : "Guardar";
  $("#formDelete").classList.toggle("hidden", !m);
  dlg.showModal();
  setTimeout(() => form.amount.focus(), 50);
}
async function submitForm(e) {
  e.preventDefault();
  const amount = parseFloat(String(form.amount.value).replace(",", "."));
  if (!(amount > 0)) { $("#formError").textContent = "Introduce una cantidad mayor que cero."; return; }
  if (!form.date.value) { $("#formError").textContent = "Selecciona una fecha."; return; }
  const body = {
    type: form.querySelector("input[name=type]:checked").value, amount, category: form.category.value,
    description: form.description.value, date: form.date.value, method: form.method.value,
  };
  const id = form.id.value;
  const btn = $("#formSubmit");
  btn.disabled = true;
  try {
    await api(id ? `/api/movements/${id}` : "/api/movements", { method: id ? "PUT" : "POST", body: JSON.stringify(body) });
    dlg.close();
    toast(id ? "Movimiento actualizado · Excel actualizado" : "Movimiento guardado · Excel actualizado");
    await refreshAll();
  } catch (err) {
    $("#formError").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}
async function confirmDelete(id) {
  const m = await api(`/api/movements/${id}`);
  $("#confirmText").textContent = `${m.type === "ingreso" ? "Ingreso" : "Egreso"} de ${money(m.amount)} · ${m.category} · ${fmtDate(m.date)}${m.description ? ` · «${m.description}»` : ""}. Se recalcularán los balances y el Excel.`;
  const cd = $("#confirmDialog");
  cd.returnValue = "";
  cd.showModal();
  cd.addEventListener("close", async () => {
    if (cd.returnValue !== "ok") return;
    try {
      await api(`/api/movements/${id}`, { method: "DELETE" });
      if (dlg.open) dlg.close();
      toast("Movimiento eliminado · Excel actualizado");
      await refreshAll();
    } catch (err) { toast(err.message, "error"); }
  }, { once: true });
}

async function refreshAll() {
  const jobs = [loadSummary(), loadRecent(), loadHistory()];
  if ($("#view-stats").classList.contains("active")) jobs.push(loadStats());
  await Promise.all(jobs);
  $("#syncInfo").textContent = `Excel sincronizado · ${new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;
}

// ------------------------------------------------------------------ eventos
function bind() {
  $$(".nav-item[data-view]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
  $$("[data-goto]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.goto)));
  $$("[data-action=new]").forEach((b) => b.addEventListener("click", () => openForm()));
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  form.addEventListener("submit", submitForm);
  $$("input[name=type]", form).forEach((r) => r.addEventListener("change", () => fillFormCategories(r.value)));
  $("#formDelete").addEventListener("click", () => confirmDelete(form.id.value));

  $("#historyTable").addEventListener("click", async (e) => {
    const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
    if (ed) openForm(await api(`/api/movements/${ed.dataset.edit}`));
    if (del) confirmDelete(del.dataset.del);
  });
  let t;
  $("#fQ").addEventListener("input", () => { clearTimeout(t); t = setTimeout(loadHistory, 250); });
  ["#fCategory", "#fFrom", "#fTo", "#fSort"].forEach((id) => $(id).addEventListener("change", loadHistory));
  $("#fType").addEventListener("change", () => { fillCategoryFilter(); loadHistory(); });
  $("#fClear").addEventListener("click", () => {
    ["#fQ", "#fType", "#fFrom", "#fTo"].forEach((id) => ($(id).value = ""));
    $("#fSort").value = "date:desc";
    fillCategoryFilter(); $("#fCategory").value = ""; loadHistory();
  });

  $$("#groupSeg button").forEach((b) => b.addEventListener("click", () => {
    state.group = b.dataset.group;
    $$("#groupSeg button").forEach((x) => x.classList.toggle("active", x === b));
    loadStats();
  }));
  ["#statsFrom", "#statsTo"].forEach((id) => $(id).addEventListener("change", loadStats));
  $$("[data-preset]").forEach((b) => b.addEventListener("click", () => setPreset(b.dataset.preset)));

  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    refreshAll();   // repinta los gráficos con los colores del tema
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "n" && !dlg.open && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) { e.preventDefault(); openForm(); }
  });
  // Si otro dispositivo modificó los datos, al volver a la pestaña se actualiza.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshAll(); });
}

async function init() {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  state.meta = await api("/api/meta");
  $("#curSymbol").textContent = state.meta.currency_symbol.trim();
  form.method.innerHTML = state.meta.methods.map((m) => `<option>${esc(m)}</option>`).join("");
  fillCategoryFilter();
  bind();
  const v = location.hash.slice(1);
  if (TITLES[v]) showView(v);
  await refreshAll();
}
init().catch((e) => toast(`No se pudo conectar con el servidor: ${e.message}`, "error"));
