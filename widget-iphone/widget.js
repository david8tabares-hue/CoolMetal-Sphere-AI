// Control financiero: balance, mes y registro rápido de ingresos y egresos.
const CUR = "USD";
const CATS = {
  e: ["Alimentación", "Transporte", "Entretenimiento", "Educación", "Salud", "Compras personales", "Servicios y suscripciones", "Deudas", "Otros gastos"],
  i: ["Salario", "Negocios", "Inversiones", "Ventas", "Otros ingresos"],
};
// Nombres cortos para botones y espacios estrechos
const SHORT = {
  e: ["Comida", "Transporte", "Ocio", "Educación", "Salud", "Compras", "Servicios", "Deudas", "Otros"],
  i: ["Salario", "Negocios", "Inversión", "Ventas", "Otros"],
};
const METHODS = ["Efectivo", "Transferencia", "Tarjeta", "Otro"];
const METHOD_ICONS = ["money", "arrows-left-right", "credit-card", "dots-three"];
// Importes en centavos: enteros y, con el botón 0,01, decimales
const STEPS = [500, 1000, 2000, 5000, 10000, 50000];
const DEC_STEPS = [1, 5, 10, 25, 50, 100];
const MERGE_MS = 45000; // toques seguidos en el mismo concepto suman al mismo movimiento
const MAX_LOG = 1500;

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const P = (light, dark) => ({ light, dark });
const INK = P("#141A2E", "#EEF0F5"), GRAY = P("#141A2EB3", "#EEF0F5B3"), MUTED = P("#141A2E9E", "#EEF0F58C");
const GROUND = P("#F4F6FA", "#0E1117"), CARD = P("#0F1B3D", "#1B2A5C"), ON = "#FFFFFF", ON2 = "#FFFFFFC7";
const GREEN = P("#1E7B34", "#4ADE80"), RED = P("#C62828", "#FF7B7B"), CGREEN = "#7EE495", CRED = "#FF9B9C", CAMBER = "#FFD37A";
const LINE = { color: INK, opacity: 0.18 }, TRACK = { color: INK, opacity: 0.15 };
const MINE = { privacy: true, monospacedDigit: true };

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const money = (ctx, cents, sign) => {
  const dec = Math.abs(cents) % 100 !== 0 && Math.abs(cents) < 1e7 ? 2 : 0;
  const v = new Intl.NumberFormat(ctx.locale, { style: "currency", currency: CUR, minimumFractionDigits: dec, maximumFractionDigits: dec, notation: Math.abs(cents) >= 1e7 ? "compact" : "standard" }).format(Math.abs(cents) / 100);
  return (cents < 0 ? "−" : sign && cents > 0 ? "+" : "") + v;
};
const amountLabel = (ctx, c) => new Intl.NumberFormat(ctx.locale, { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100);
const pct = r => Math.round(r * 100) + " %";

function stats(ctx) {
  const s = ctx.state, today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today);
  const first = dayAt(p.year, p.month, 1), prevFirst = dayAt(p.month === 1 ? p.year - 1 : p.year, p.month === 1 ? 12 : p.month - 1, 1);
  let inc = s.base?.i || 0, exp = s.base?.e || 0, mi = 0, me = 0, pe = 0;
  const byCat = {};
  for (const m of s.log) {
    if (m.k === "i") inc += m.c; else exp += m.c;
    if (m.d >= first && m.d <= today) {
      if (m.k === "i") mi += m.c; else { me += m.c; byCat[m.g] = (byCat[m.g] || 0) + m.c; }
    } else if (m.d >= prevFirst && m.d < first && m.k === "e") pe += m.c;
  }
  const bal = inc - exp, ratio = mi > 0 ? me / mi : null;
  const topIdx = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a])[0];
  const status = bal > 0 ? "pos" : bal < 0 ? "neg" : "eq";
  const verdict = s.log.length === 0 && !s.base ? "Balance" : { pos: "Balance positivo", neg: "Números rojos", eq: "Equilibrio" }[status];
  let note;
  if (ratio !== null && ratio >= 0.8) note = "Cuidado: gastos al " + pct(ratio) + " de ingresos";
  else if (pe > 0 && me > pe) note = "Gastas " + pct((me - pe) / pe) + " más que el mes pasado";
  else if (mi > me && mi > 0) note = "Ahorras " + pct((mi - me) / mi) + " este mes";
  else if (topIdx !== undefined) note = "Mayor gasto: " + CATS.e[topIdx];
  else note = "Registra tu primer movimiento";
  return { inc, exp, bal, mi, me, ratio, status, verdict, note, top: topIdx !== undefined ? CATS.e[topIdx] : null, topC: topIdx !== undefined ? byCat[topIdx] : 0, today, month: sayDay(today, ctx.locale, { month: "long" }) };
}

const verdictColor = st => (st.status === "neg" ? CRED : st.status === "eq" ? CAMBER : CGREEN);

// La tarjeta: el motivo del widget. Guarda el balance con su veredicto.
function card(ctx, st, w, h, big, note, short) {
  const word = short ? { pos: "Positivo", neg: "En rojo", eq: "Equilibrio" }[st.status] : st.verdict;
  return ZStack({ width: w, height: h, align: "topLeading" },
    RoundedRectangle({ radius: "concentric", fill: CARD, width: w, height: h }),
    VStack({ align: "leading", spacing: 6, padding: { horizontal: 12, vertical: 10 }, width: w, height: h, frameAlign: "topLeading" },
      short ? Text("Balance", { font: 15, color: ON2, lineLimit: 1 }) : null,
      HStack({ spacing: 6 }, Circle({ fill: verdictColor(st), width: 8, height: 8 }), Text(short && st.verdict === "Balance" ? "Sin datos" : word, { font: 15, weight: "semibold", color: verdictColor(st), lineLimit: 1 })),
      Text(money(ctx, st.bal), { font: big, weight: "bold", color: ON, lineLimit: 1, minScale: 0.6, contentTransition: "numericText", accentable: true, privacy: true }),
      note ? Text(note, { font: 15, color: ON2, lineLimit: short ? 1 : 2, minScale: short ? 0.87 : 1, privacy: true }) : null));
}

// Los 3 números del mes con la barra de gasto sobre ingresos
function monthBlock(ctx, st, w) {
  const share = st.mi > 0 ? Math.min(st.me / st.mi, 1) : st.me > 0 ? 1 : 0;
  const col = (label, value, color, align) => VStack({ align, spacing: 2, maxWidth: "infinity", frameAlign: align === "leading" ? "leading" : align === "trailing" ? "trailing" : "center" },
    Text(label, { font: 13, color: GRAY, lineLimit: 1 }), Text(value, { font: 15, weight: "semibold", color, lineLimit: 1, minScale: 0.87, ...MINE }));
  return VStack({ align: "leading", spacing: 6, width: w },
    HStack({ spacing: 8, width: w },
      col("Ingresos mes", money(ctx, st.mi, true), GREEN, "leading"),
      col("Gastos mes", money(ctx, -st.me), RED, "center"),
      col("Gastado", st.ratio === null ? "—" : pct(st.ratio), INK, "trailing")),
    ZStack({ align: "leading", width: w, height: 8, clip: "capsule", label: "Gastado del mes: " + (st.ratio === null ? "sin ingresos" : pct(st.ratio)) },
      Rectangle({ fill: TRACK, width: w, height: 8 }),
      Rectangle({ fill: share >= 1 ? RED : share >= 0.8 ? P("#B45309", "#F2B33D") : GREEN, width: Math.max(0, w * share), height: 8, privacy: true })));
}

const typeColor = d => (d.k === "i" ? GREEN : RED);

// Controles del concepto: tipo, categoría, decimales y método (compact: tipo con icono)
function conceptRow(ctx, w, compact) {
  const d = ctx.state.draft, cat = SHORT[d.k][d.g];
  const typeBtn = compact
    ? Button({ action: "flip" }, Icon(d.k === "i" ? "arrow-up" : "arrow-down", { font: 17, weight: "bold", color: typeColor(d), width: 32, height: 32, border: { color: LINE, width: 1 }, cornerRadius: 10, label: d.k === "i" ? "Tipo: ingreso" : "Tipo: gasto" }))
    : Button({ action: "flip" }, HStack({ spacing: 6, height: 32, width: 106, padding: { leading: 10, trailing: 14 }, border: { color: LINE, width: 1 }, cornerRadius: 10 },
      Icon(d.k === "i" ? "arrow-up" : "arrow-down", { font: 17, weight: "bold", color: typeColor(d) }),
      Text(d.k === "i" ? "Ingreso" : "Gasto", { font: 15, weight: "semibold", color: typeColor(d), lineLimit: 1, fixedSize: true })));
  const dec = !!d.dec, DEEP = P("#0F1B3D", "#3B5BBF");
  const decBtn = Button({ action: "dec" }, Text(amountLabel(ctx, 1), { font: 13, weight: dec ? "bold" : "semibold", color: dec ? ON : INK, lineLimit: 1, width: compact ? 38 : 44, height: 32, textAlign: "center", minScale: 0.9, background: dec ? DEEP : { color: INK, opacity: 0 }, border: { color: dec ? DEEP : LINE, width: 1 }, cornerRadius: 10, label: dec ? "Decimales activados" : "Decimales desactivados" }));
  return HStack({ spacing: 8, width: w },
    typeBtn,
    Button({ action: "cat" }, Text(cat, { font: 13, weight: "semibold", color: INK, lineLimit: 1, minScale: 0.8, textAlign: "center", height: 32, maxWidth: "infinity", padding: { horizontal: 4 }, border: { color: LINE, width: 1 }, cornerRadius: 10 })),
    decBtn,
    compact ? null : Button({ action: "method" }, Icon(METHOD_ICONS[d.m], { font: 17, color: INK, width: 32, height: 32, border: { color: LINE, width: 1 }, cornerRadius: 10, label: "Método de pago: " + METHODS[d.m] })));
}

// Botones de importe: cada toque registra (o suma al último toque reciente)
function amountGrid(ctx, w, whole, perRow) {
  const d = ctx.state.draft, rows = [], steps = d.dec ? DEC_STEPS : whole;
  for (let i = 0; i < steps.length; i += perRow) rows.push(steps.slice(i, i + perRow));
  return VStack({ spacing: 8, width: w }, rows.map(r => HStack({ spacing: 8, width: w },
    r.map(c => Button({ action: "add", args: { c } }, Text((d.k === "i" ? "+" : "−") + amountLabel(ctx, c), { font: 13, weight: "semibold", color: typeColor(d), height: 32, maxWidth: "infinity", lineLimit: 1, minScale: 0.8, background: { color: d.k === "i" ? "#1E7B34" : "#C62828", opacity: 0.1 }, cornerRadius: 10, label: (d.k === "i" ? "Ingreso de " : "Gasto de ") + amountLabel(ctx, c) }))))));
}

function lastRow(ctx, w) {
  const s = ctx.state, last = s.log[s.log.length - 1];
  const words = last ? (last.k === "i" ? "+" : "−") + money(ctx, last.c) + " · " + SHORT[last.k][last.g] : "Toca un importe";
  return HStack({ spacing: 8, width: w, height: 32 },
    Text(words, { font: 13, color: last ? INK : GRAY, lineLimit: 1, minScale: 0.85, maxWidth: "infinity", frameAlign: "leading", privacy: !!last }),
    Button({ action: "undo", hidden: !last }, HStack({ spacing: 6, height: 32, padding: { leading: 10, trailing: 14 }, border: { color: LINE, width: 1 }, cornerRadius: 10 },
      Icon("arrow-bend-up-left", { font: 17, color: INK }), Text("Deshacer", { font: 15, weight: "semibold", color: INK }))));
}

function movRow(ctx, m, h) {
  return HStack({ spacing: 10, height: h, maxWidth: "infinity" },
    VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
      t(CATS[m.k][m.g], 15, "semibold"),
      t(METHODS[m.m] + " · " + sayDay(m.d, ctx.locale, { day: "numeric", month: "short" }), 13, "regular", { color: GRAY })),
    t((m.k === "i" ? "+" : "−") + money(ctx, m.c), 15, "semibold", { color: m.k === "i" ? GREEN : RED, fixedSize: true, ...MINE }),
    Button({ action: "del", args: { id: m.id } }, Icon("trash", { font: 17, color: GRAY, width: 34, height: 34, layoutPriority: 1, label: "Eliminar " + CATS[m.k][m.g] + ", " + money(ctx, m.c) + ", " + sayDay(m.d, ctx.locale, { day: "numeric", month: "short" }) + ", n.º " + m.id })));
}

function catBlock(ctx, st, w) {
  const s = ctx.state, first = dayAt(partsOf(st.today).year, partsOf(st.today).month, 1), sums = CATS.e.map(() => 0);
  for (const m of s.log) if (m.k === "e" && m.d >= first && m.d <= st.today) sums[m.g] += m.c;
  const rows = sums.map((c, g) => ({ c, g })).filter(r => r.c > 0).sort((a, b) => b.c - a.c).slice(0, 3), max = rows[0]?.c || 1;
  return VStack({ align: "leading", spacing: 6, width: w },
    t("Gasto por categoría · " + st.month, 15, "semibold"),
    rows.length ? rows.map(r => HStack({ spacing: 8, width: w },
      t(CATS.e[r.g], 13, "regular", { color: GRAY, width: 110 }),
      ZStack({ align: "leading", width: w - 200, height: 8, clip: "capsule" }, Rectangle({ fill: TRACK, width: w - 200, height: 8 }), Rectangle({ fill: RED, width: Math.max(4, (w - 200) * r.c / max), height: 8, privacy: true })),
      t(money(ctx, r.c), 13, "semibold", { width: 74, textAlign: "trailing", frameAlign: "trailing", minScale: 0.85, ...MINE })))
      : t("Aún no hay gastos este mes", 13, "regular", { color: GRAY }));
}

widget = {
  layout: 2,
  initialState: { log: [], next: 1, base: null, draft: { k: "e", g: 0, m: 0 } },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  leftOut: { small: ["add", "flip", "cat", "dec", "method", "undo", "del"], medium: ["method", "undo", "del"], large: ["del"] },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, st = stats(ctx);
    const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: P("#0F1B3D", "#8FB3FF"), color: INK, lineGap: 3, padding: 4, ...FULL };
    const w = W - 40;
    if (f === "small") return VStack({ ...root, align: "leading" }, card(ctx, st, w, H - 40, 28, "Mes " + money(ctx, -st.me), true));
    if (f === "medium") {
      const cw = 130, rw = w - cw - 12;
      return HStack({ ...root, spacing: 12, align: "top" },
        card(ctx, st, cw, 122, 28, null, true),
        VStack({ spacing: 8, width: rw, align: "leading" },
          conceptRow(ctx, rw, true),
          amountGrid(ctx, rw, STEPS, 3)));
    }
    const top = VStack({ align: "leading", spacing: 12, width: w },
      card(ctx, st, w, 104, 34, "Ingresos " + money(ctx, st.inc) + " · Egresos " + money(ctx, st.exp)),
      monthBlock(ctx, st, w));
    const noteLine = t(st.note, 15, "semibold", { color: st.status === "neg" || (st.ratio !== null && st.ratio >= 0.8) ? RED : INK, lineLimit: 2, privacy: true });
    const pad = VStack({ align: "leading", spacing: 8, width: w },
      conceptRow(ctx, w, false),
      amountGrid(ctx, w, STEPS, 6),
      lastRow(ctx, w));
    if (f === "large") return VStack({ ...root, spacing: 14, align: "leading" }, top, pad, Spacer({ minLength: 0 }));
    if (f === "extraWide") {
      const cw = (W - 40 - 32) / 2;
      return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ align: "leading", spacing: 14, width: cw }, card(ctx, st, cw, 104, 34, "Ingresos " + money(ctx, st.inc) + " · Egresos " + money(ctx, st.exp)), monthBlock(ctx, st, cw), noteLine),
        VStack({ align: "leading", spacing: 8, width: cw }, conceptRow(ctx, cw, false), amountGrid(ctx, cw, STEPS, 3), lastRow(ctx, cw)));
    }
    // extraLarge
    const recent = [...ctx.state.log].reverse();
    return VStack({ ...root, spacing: 14, align: "leading" }, top, pad,
      noteLine,
      catBlock(ctx, st, w),
      recent.length
        ? List({ id: "movs", spacing: 0 }, Header({ height: 32 }, t("Movimientos", 17, "semibold", { maxWidth: "infinity", frameAlign: "leading", minScale: 0.8 })), recent.slice(0, 40).map(m => movRow(ctx, m, 44)))
        : VStack({ maxHeight: "infinity", maxWidth: "infinity" }, t("Aquí verás tus movimientos", 15, "regular", { color: GRAY })));
  },
  extraWide: ctx => widget.render(ctx),
  actions: {
    async flip(ctx) { const d = ctx.state.draft; d.k = d.k === "i" ? "e" : "i"; d.g = 0; },
    async cat(ctx) { const d = ctx.state.draft; d.g = (d.g + 1) % CATS[d.k].length; },
    async dec(ctx) { const d = ctx.state.draft; d.dec = !d.dec; },
    async method(ctx) { const d = ctx.state.draft; d.m = (d.m + 1) % METHODS.length; },
    async add(ctx, args) {
      const s = ctx.state, d = s.draft, day = dayOf(ctx.now, ctx.timeZone);
      const n = args?.c !== undefined ? Math.round(Number(args.c) || 0) : Math.round(Number(args?.n) || 0) * 100;
      if (!(n > 0)) return;
      const last = s.log[s.log.length - 1];
      if (last && last.k === d.k && last.g === d.g && last.m === d.m && last.d === day && ctx.now - last.at < MERGE_MS) { last.c += n; last.at = ctx.now; return; }
      s.log.push({ id: s.next++, k: d.k, c: n, g: d.g, m: d.m, d: day, at: ctx.now });
      while (s.log.length > MAX_LOG) { const old = s.log.shift(); s.base = s.base || { i: 0, e: 0 }; s.base[old.k] += old.c; }
    },
    async undo(ctx) { ctx.state.log.pop(); },
    async del(ctx, args) { ctx.state.log = ctx.state.log.filter(m => m.id !== args?.id); },
  },
  lockScreen: {
    circular: ctx => { const st = stats(ctx); return VStack({ spacing: 0 }, Icon("wallet", { font: 15, label: "Balance" }), Text(money(ctx, st.bal), { font: 13, weight: "semibold", lineLimit: 1, minScale: 0.6, privacy: true })); },
    rectangular: ctx => { const st = stats(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("Balance · " + st.verdict, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
      Text(money(ctx, st.bal), { font: 15, lineLimit: 1, minScale: 0.6, privacy: true }),
      Text("Gastos del mes " + money(ctx, st.me), { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6, privacy: true })); },
    inline: ctx => Text("Balance " + money(ctx, stats(ctx).bal), { lineLimit: 1, minScale: 0.6 }),
  },
};
