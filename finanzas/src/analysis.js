'use strict';

/**
 * Cálculos financieros. Todas las cantidades van en centavos enteros para que
 * las sumas sean exactas (0.1 + 0.2 nunca da 0.30000000000000004 aquí).
 * Funciones puras: reciben la lista de movimientos y devuelven datos; las
 * prueba test/analysis.test.js.
 */

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

// Umbrales de las alertas (porcentajes).
const THRESHOLDS = {
  highSpendingRatio: 80, // gastos ≥ 80 % de los ingresos → "Cuidado"
  categoryShareOfExpenses: 40, // una categoría ≥ 40 % del gasto del mes
  categoryShareOfIncome: 30, // una categoría ≥ 30 % de los ingresos del mes
  minCategoriesForShare: 2, // con una sola categoría, el 100 % no dice nada
};

const monthKey = (date) => date.slice(0, 7);
const yearKey = (date) => date.slice(0, 4);

function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

function previousMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m -= 1;
  if (m === 0) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

/** Lunes de la semana ISO de una fecha AAAA-MM-DD. */
function weekKey(date) {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7; // lunes = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

const BUCKETERS = { day: (d) => d, week: weekKey, month: monthKey, year: yearKey };

const pct = (part, whole) => (whole > 0 ? (part / whole) * 100 : null);
const round1 = (n) => (n === null ? null : Math.round(n * 10) / 10);
const pctNf = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
/** Porcentaje para mensajes: 35.25 → "35,3%". */
const P = (n) => `${pctNf.format(n)}%`;

/** Orden canónico: por fecha y, a igual fecha, por ID (orden de registro). */
function sortChronological(movements) {
  return [...movements].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
}

function sumBy(movements) {
  let income = 0;
  let expense = 0;
  for (const m of movements) {
    if (m.type === 'ingreso') income += m.amount_cents;
    else expense += m.amount_cents;
  }
  return { income, expense, balance: income - expense };
}

function statusOf(income, expense) {
  if (income === 0 && expense === 0) return 'sin_datos';
  if (income > expense) return 'positivo';
  if (income === expense) return 'equilibrio';
  return 'negativo';
}

/** Agrupa por periodo (día, semana, mes, año) con balance acumulado. */
function series(movements, granularity = 'month') {
  const bucket = BUCKETERS[granularity] || BUCKETERS.month;
  const map = new Map();
  for (const m of sortChronological(movements)) {
    const k = bucket(m.date);
    if (!map.has(k)) map.set(k, { period: k, income: 0, expense: 0 });
    const row = map.get(k);
    if (m.type === 'ingreso') row.income += m.amount_cents;
    else row.expense += m.amount_cents;
  }
  let cumulative = 0;
  return [...map.values()].map((r) => {
    const balance = r.income - r.expense;
    cumulative += balance;
    return {
      ...r,
      balance,
      cumulative,
      savingsRate: round1(pct(balance, r.income)),
    };
  });
}

/** Gasto (o ingreso) por categoría, de mayor a menor. */
function byCategory(movements, type = 'egreso') {
  const map = new Map();
  let total = 0;
  for (const m of movements) {
    if (m.type !== type) continue;
    total += m.amount_cents;
    const row = map.get(m.category) || { category: m.category, total: 0, count: 0 };
    row.total += m.amount_cents;
    row.count += 1;
    map.set(m.category, row);
  }
  return [...map.values()]
    .map((r) => ({ ...r, share: round1(pct(r.total, total)), average: Math.round(r.total / r.count) }))
    .sort((a, b) => b.total - a.total || a.category.localeCompare(b.category, 'es'));
}

/**
 * Resumen completo para el dashboard.
 * @param {Array} movements  movimientos con amount_cents
 * @param {string} today     fecha de referencia AAAA-MM-DD (la del usuario)
 * @param {(cents:number)=>string} fmt  formateador de moneda para los mensajes
 */
function summarize(movements, today, fmt = (c) => (c / 100).toFixed(2)) {
  const current = monthKey(today);
  const previous = previousMonthKey(current);
  const inMonth = (k) => movements.filter((m) => monthKey(m.date) === k);

  const totals = sumBy(movements);
  const month = sumBy(inMonth(current));
  const prev = sumBy(inMonth(previous));

  const totalsOut = {
    ...totals,
    available: totals.balance,
    expenseRatio: round1(pct(totals.expense, totals.income)),
    status: statusOf(totals.income, totals.expense),
    count: movements.length,
  };
  const monthOut = {
    key: current,
    label: monthLabel(current),
    ...month,
    savings: Math.max(month.balance, 0),
    savingsRate: month.balance > 0 ? round1(pct(month.balance, month.income)) : 0,
    expenseRatio: round1(pct(month.expense, month.income)),
    status: statusOf(month.income, month.expense),
  };
  const prevOut = { key: previous, label: monthLabel(previous), ...prev };

  const monthCategories = byCategory(inMonth(current), 'egreso');
  const alerts = buildAlerts({ totals: totalsOut, month: monthOut, prev: prevOut, monthCategories, fmt });

  return {
    today,
    totals: totalsOut,
    month: monthOut,
    previousMonth: prevOut,
    monthCategories,
    categories: byCategory(movements, 'egreso'),
    incomeCategories: byCategory(movements, 'ingreso'),
    monthly: series(movements, 'month'),
    alerts,
  };
}

function buildAlerts({ totals, month, prev, monthCategories, fmt }) {
  const alerts = [];
  const add = (level, title, message) => alerts.push({ level, title, message });

  // 1. Situación global (ingresos vs. egresos de todo el historial).
  if (totals.status === 'sin_datos') {
    add('info', 'Sin movimientos', 'Registra tu primer ingreso o gasto para ver tu análisis financiero.');
    return alerts;
  }
  if (totals.status === 'positivo') {
    add('good', 'Balance positivo',
      `Tu situación financiera es positiva. Has gastado menos de lo que has ingresado: llevas ${fmt(totals.balance)} ahorrados, el ${P(100 - totals.expenseRatio)} de tus ingresos.`);
  } else if (totals.status === 'equilibrio') {
    add('warning', 'Punto de equilibrio',
      'Estás en punto de equilibrio: tus egresos son iguales a tus ingresos. No te queda margen de ahorro.');
  } else {
    add('critical', 'Números rojos',
      `Estás en números rojos. Tus egresos superan tus ingresos en ${fmt(-totals.balance)}.`);
  }

  // 2. Proporción de gasto alta (sin llegar a números rojos).
  if (totals.status === 'positivo' && totals.expenseRatio >= THRESHOLDS.highSpendingRatio) {
    add('warning', 'Gasto elevado',
      `Cuidado: tus gastos representan el ${Math.round(totals.expenseRatio)}% de tus ingresos.`);
  }

  // 3. El mes en curso.
  if (month.income > 0 || month.expense > 0) {
    if (month.status === 'negativo') {
      add('critical', `Números rojos en ${month.label}`,
        month.income === 0
          ? `Este mes llevas ${fmt(month.expense)} de gastos y todavía no has registrado ingresos.`
          : `Este mes tus egresos superan tus ingresos en ${fmt(-month.balance)}.`);
    } else if (month.status === 'positivo') {
      add('good', 'Estás ahorrando',
        `Este mes llevas ${fmt(month.balance)} ahorrados, el ${P(month.savingsRate)} de tus ingresos del mes.`);
      if (month.expenseRatio >= THRESHOLDS.highSpendingRatio) {
        add('warning', 'Gasto del mes elevado',
          `Cuidado: este mes tus gastos representan el ${Math.round(month.expenseRatio)}% de tus ingresos.`);
      }
    } else if (month.status === 'equilibrio') {
      add('warning', `Equilibrio en ${month.label}`, 'Este mes has gastado exactamente lo que has ingresado.');
    }
  }

  // 4. Categorías: la de mayor gasto del mes y las que se llevan demasiado.
  if (monthCategories.length) {
    const top = monthCategories[0];
    add('info', 'Mayor gasto del mes',
      `Tu categoría con mayor gasto este mes es ${top.category.toLowerCase()} (${fmt(top.total)}, ${P(top.share)} de tus gastos).`);
    for (const c of monthCategories) {
      const ofIncome = pct(c.total, month.income);
      const heavyShare = monthCategories.length >= THRESHOLDS.minCategoriesForShare
        && c.share >= THRESHOLDS.categoryShareOfExpenses;
      const heavyIncome = ofIncome !== null && ofIncome >= THRESHOLDS.categoryShareOfIncome;
      if (heavyShare || heavyIncome) {
        const why = heavyIncome
          ? `consume el ${Math.round(ofIncome)}% de tus ingresos del mes`
          : `concentra el ${Math.round(c.share)}% de tus gastos del mes`;
        add('warning', `Gasto alto en ${c.category}`, `Estás gastando demasiado en ${c.category.toLowerCase()}: ${why}.`);
      }
    }
  }

  // 5. Comparación con el mes anterior.
  if (prev.expense > 0 && month.expense > prev.expense) {
    const inc = ((month.expense - prev.expense) / prev.expense) * 100;
    add('warning', 'Tus gastos aumentaron',
      `Tus gastos de ${month.label} (${fmt(month.expense)}) ya superan los de ${prev.label} (${fmt(prev.expense)}): un ${Math.round(inc)}% más.`);
  } else if (prev.expense > 0 && month.expense < prev.expense && month.expense > 0) {
    add('info', 'Comparación con el mes anterior',
      `Por ahora gastas menos que en ${prev.label}: ${fmt(month.expense)} frente a ${fmt(prev.expense)}.`);
  }

  return alerts;
}

module.exports = {
  summarize, series, byCategory, sumBy, sortChronological, statusOf,
  monthKey, monthLabel, previousMonthKey, weekKey, THRESHOLDS,
};
