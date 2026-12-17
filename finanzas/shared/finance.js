// Lógica financiera compartida entre el servidor (API + Excel) y el navegador.
// Todas las cantidades se manejan en CENTAVOS (enteros) para evitar errores de
// redondeo de coma flotante. Las fechas son cadenas 'YYYY-MM-DD'.

export const TYPES = ['ingreso', 'egreso'];
export const TYPE_LABELS = { ingreso: 'Ingreso', egreso: 'Egreso' };

export const METHODS = ['efectivo', 'transferencia', 'tarjeta', 'otro'];
export const METHOD_LABELS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  otro: 'Otro',
};

export const CATEGORIES = {
  ingreso: ['Salario', 'Negocios', 'Inversiones', 'Ventas', 'Otros ingresos'],
  egreso: [
    'Alimentación',
    'Transporte',
    'Entretenimiento',
    'Educación',
    'Salud',
    'Compras personales',
    'Servicios y suscripciones',
    'Deudas',
    'Otros gastos',
  ],
};

// Umbrales del análisis
export const THRESHOLDS = {
  expenseRatioWarning: 0.8, // gastos >= 80 % de los ingresos → "Cuidado"
  categoryShareOfExpenses: 0.35, // una categoría > 35 % del gasto del mes
  categoryShareOfIncome: 0.3, // o > 30 % de los ingresos del mes
};

export const MAX_AMOUNT_CENTS = 100_000_000_000; // 1.000 millones
const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MONTHS_LONG = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

/* ------------------------------------------------------------------ fechas */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDate(s) {
  if (typeof s !== 'string') return false;
  const m = DATE_RE.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

const toUTC = (s) => {
  const [y, mo, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d));
};
const fromUTC = (d) => d.toISOString().slice(0, 10);

export function addDays(s, n) {
  const d = toUTC(s);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUTC(d);
}

export function localToday(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const monthKey = (s) => s.slice(0, 7);

export function prevMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m -= 1;
  if (m === 0) { m = 12; y -= 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function nextMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1;
  if (m === 13) { m = 1; y += 1; }
  return `${y}-${String(m).padStart(2, '0')}`;
}

export function monthLabel(key, long = false) {
  const [y, m] = key.split('-').map(Number);
  return long ? `${MONTHS_LONG[m - 1]} de ${y}` : `${MONTHS_SHORT[m - 1]} ${y}`;
}

/** Lunes de la semana ISO a la que pertenece la fecha. */
export function weekStart(s) {
  const d = toUTC(s);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  d.setUTCDate(d.getUTCDate() - dow);
  return fromUTC(d);
}

export function bucketKey(s, granularity) {
  switch (granularity) {
    case 'dia': return s;
    case 'semana': return weekStart(s);
    case 'mes': return s.slice(0, 7);
    case 'anio': return s.slice(0, 4);
    default: throw new Error(`Granularidad desconocida: ${granularity}`);
  }
}

function nextBucket(key, granularity) {
  switch (granularity) {
    case 'dia': return addDays(key, 1);
    case 'semana': return addDays(key, 7);
    case 'mes': return nextMonthKey(key);
    case 'anio': return String(+key + 1);
    default: throw new Error(`Granularidad desconocida: ${granularity}`);
  }
}

export function bucketLabel(key, granularity) {
  switch (granularity) {
    case 'dia': {
      const [, m, d] = key.split('-').map(Number);
      return `${d} ${MONTHS_SHORT[m - 1]}`;
    }
    case 'semana': {
      const [, m, d] = key.split('-').map(Number);
      return `Sem. ${d} ${MONTHS_SHORT[m - 1]}`;
    }
    case 'mes': return monthLabel(key);
    case 'anio': return key;
    default: return key;
  }
}

/* ------------------------------------------------------------- validación */

export function parseAmountToCents(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return NaN;
    return Math.round(value * 100);
  }
  if (typeof value !== 'string') return NaN;
  // Acepta "1234,56", "1234.56", "1.234,56", "1,234.56", "1.500" (= 1500)
  let s = value.trim().replace(/[\s\u00a0]/g, '');
  if (!/^\d[\d.,]*$/.test(s)) return NaN;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let decSep = null;
  if (lastDot >= 0 && lastComma >= 0) decSep = lastDot > lastComma ? '.' : ',';
  else if (lastDot >= 0 || lastComma >= 0) {
    const sep = lastDot >= 0 ? '.' : ',';
    const count = s.split(sep).length - 1;
    const after = s.length - s.lastIndexOf(sep) - 1;
    decSep = count === 1 && after !== 3 ? sep : null; // "1.500" / "1.000.000" → miles
  }
  const thousand = decSep === '.' ? ',' : decSep === ',' ? '.' : /[.,]/;
  let [int, dec = ''] = decSep ? [s.slice(0, s.lastIndexOf(decSep)), s.slice(s.lastIndexOf(decSep) + 1)] : [s, ''];
  int = int.split(thousand).join('');
  if (!/^\d+$/.test(int) || !/^\d{0,2}$/.test(dec)) return NaN;
  return Number(int) * 100 + Number(dec.padEnd(2, '0'));
}

/**
 * Valida y normaliza un movimiento recibido de un formulario o de la API.
 * Acepta `amount` (unidades, número o texto) o `cents` (entero).
 */
export function validateMovement(input) {
  const errors = {};
  const src = input && typeof input === 'object' ? input : {};

  const type = String(src.type ?? '').toLowerCase();
  if (!TYPES.includes(type)) errors.type = 'Selecciona ingreso o egreso.';

  let cents = src.cents !== undefined ? Number(src.cents) : parseAmountToCents(src.amount);
  if (!Number.isInteger(cents) || cents <= 0) errors.amount = 'Introduce una cantidad mayor que 0 (máx. 2 decimales).';
  else if (cents > MAX_AMOUNT_CENTS) errors.amount = 'La cantidad es demasiado grande.';

  const category = String(src.category ?? '');
  if (!errors.type && !CATEGORIES[type].includes(category)) {
    errors.category = 'Selecciona una categoría válida para este tipo de movimiento.';
  }

  const description = String(src.description ?? '').trim();
  if (description.length > 300) errors.description = 'La descripción admite como máximo 300 caracteres.';

  const date = String(src.date ?? '');
  if (!isValidDate(date)) errors.date = 'Introduce una fecha válida.';

  const method = String(src.method ?? '').toLowerCase();
  if (!METHODS.includes(method)) errors.method = 'Selecciona un método de pago.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { type, cents, category, description, date, method } };
}

/* ---------------------------------------------------------------- cálculos */

/** Orden cronológico estable: fecha y, a igual fecha, por ID. */
export function sortChrono(movs) {
  return [...movs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
}

const signed = (m) => (m.type === 'ingreso' ? m.cents : -m.cents);

/** Devuelve los movimientos en orden cronológico con el balance acumulado. */
export function withRunningBalance(movs) {
  let bal = 0;
  return sortChrono(movs).map((m) => {
    bal += signed(m);
    return { ...m, balanceCents: bal };
  });
}

export function totals(movs) {
  let income = 0;
  let expense = 0;
  for (const m of movs) {
    if (m.type === 'ingreso') income += m.cents;
    else expense += m.cents;
  }
  return {
    incomeCents: income,
    expenseCents: expense,
    balanceCents: income - expense,
    // proporción de los ingresos consumida por los gastos (null si no hay ingresos)
    expenseRatio: income > 0 ? expense / income : null,
    savingsRate: income > 0 ? (income - expense) / income : null,
  };
}

export const inMonth = (movs, key) => movs.filter((m) => m.date.startsWith(key));

export function balanceStatus(balanceCents) {
  if (balanceCents > 0) return 'positivo';
  if (balanceCents < 0) return 'negativo';
  return 'equilibrio';
}

/** Resumen por mes, contiguo desde el primer hasta el último mes con datos. */
export function monthlySummary(movs) {
  if (!movs.length) return [];
  const sorted = sortChrono(movs);
  const map = new Map();
  for (const m of sorted) {
    const k = monthKey(m.date);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(m);
  }
  const first = monthKey(sorted[0].date);
  const last = monthKey(sorted[sorted.length - 1].date);
  const out = [];
  let cumulative = 0;
  for (let k = first; ; k = nextMonthKey(k)) {
    const t = totals(map.get(k) || []);
    cumulative += t.balanceCents;
    out.push({
      month: k,
      label: monthLabel(k),
      incomeCents: t.incomeCents,
      expenseCents: t.expenseCents,
      balanceCents: t.balanceCents,
      savingsRate: t.savingsRate,
      cumulativeCents: cumulative,
      count: (map.get(k) || []).length,
    });
    if (k === last) break;
  }
  return out;
}

/** Totales por categoría, ordenados de mayor a menor. Incluye categorías con 0. */
export function categoryBreakdown(movs, type = 'egreso', { includeEmpty = false } = {}) {
  const sums = new Map(CATEGORIES[type].map((c) => [c, { cents: 0, count: 0 }]));
  let total = 0;
  for (const m of movs) {
    if (m.type !== type) continue;
    const s = sums.get(m.category) || { cents: 0, count: 0 };
    s.cents += m.cents;
    s.count += 1;
    sums.set(m.category, s);
    total += m.cents;
  }
  return [...sums.entries()]
    .map(([category, s]) => ({ category, cents: s.cents, count: s.count, share: total > 0 ? s.cents / total : 0 }))
    .filter((r) => includeEmpty || r.cents > 0)
    .sort((a, b) => b.cents - a.cents || CATEGORIES[type].indexOf(a.category) - CATEGORIES[type].indexOf(b.category));
}

/**
 * Serie temporal agrupada por día/semana/mes/año dentro de [from, to].
 * El balance acumulado incluye los movimientos anteriores a `from`.
 */
export function timeSeries(movs, granularity, from, to) {
  const sorted = sortChrono(movs);
  if (!from || !to) {
    if (!sorted.length) return [];
    from = from || sorted[0].date;
    to = to || sorted[sorted.length - 1].date;
  }
  if (from > to) return [];
  let opening = 0;
  const buckets = new Map();
  for (const m of sorted) {
    if (m.date < from) { opening += signed(m); continue; }
    if (m.date > to) continue;
    const k = bucketKey(m.date, granularity);
    if (!buckets.has(k)) buckets.set(k, { income: 0, expense: 0 });
    const b = buckets.get(k);
    if (m.type === 'ingreso') b.income += m.cents; else b.expense += m.cents;
  }
  const out = [];
  let cumulative = opening;
  const last = bucketKey(to, granularity);
  for (let k = bucketKey(from, granularity); k <= last; k = nextBucket(k, granularity)) {
    const b = buckets.get(k) || { income: 0, expense: 0 };
    const net = b.income - b.expense;
    cumulative += net;
    out.push({
      key: k,
      label: bucketLabel(k, granularity),
      incomeCents: b.income,
      expenseCents: b.expense,
      netCents: net,
      cumulativeCents: cumulative,
      savingsRate: b.income > 0 ? net / b.income : null,
    });
    if (out.length > 2000) break; // protección
  }
  return out;
}

/** Indicadores del dashboard. */
export function dashboard(movs, today = localToday()) {
  const all = totals(movs);
  const curKey = monthKey(today);
  const prevKey = prevMonthKey(curKey);
  const cur = totals(inMonth(movs, curKey));
  const prev = totals(inMonth(movs, prevKey));
  const upToToday = totals(movs.filter((m) => m.date <= today));
  return {
    today,
    monthKey: curKey,
    monthLabel: monthLabel(curKey, true),
    prevMonthKey: prevKey,
    incomeCents: all.incomeCents,
    expenseCents: all.expenseCents,
    balanceCents: all.balanceCents,
    status: balanceStatus(all.balanceCents),
    expenseRatio: all.expenseRatio,
    savingsRate: all.savingsRate,
    monthIncomeCents: cur.incomeCents,
    monthExpenseCents: cur.expenseCents,
    monthBalanceCents: cur.balanceCents,
    monthExpenseRatio: cur.expenseRatio,
    monthSavingsRate: cur.savingsRate,
    prevMonthIncomeCents: prev.incomeCents,
    prevMonthExpenseCents: prev.expenseCents,
    // saldo disponible: balance de los movimientos con fecha hasta hoy
    // (excluye movimientos programados con fecha futura)
    availableCents: upToToday.balanceCents,
    futureCount: movs.filter((m) => m.date > today).length,
    count: movs.length,
  };
}

/* ---------------------------------------------------------------- formato */

export function formatMoney(cents, currency = 'USD', locale = 'es') {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

export function formatPct(ratio, digits = 0) {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toFixed(digits).replace('.', ',')} %`;
}

/* ----------------------------------------------------------------- análisis */

/**
 * Genera alertas y mensajes a partir de los movimientos.
 * level: 'success' | 'info' | 'warning' | 'danger'
 */
export function analyze(movs, { today = localToday(), currency = 'USD', locale = 'es' } = {}) {
  const fm = (c) => formatMoney(c, currency, locale);
  const d = dashboard(movs, today);
  const alerts = [];

  if (!movs.length) {
    alerts.push({ id: 'vacio', level: 'info', title: 'Sin movimientos', message: 'Registra tu primer ingreso o gasto para empezar a analizar tus finanzas.' });
    return alerts;
  }

  // 1. Estado general del balance
  if (d.status === 'positivo') {
    alerts.push({ id: 'estado', level: 'success', title: 'Balance positivo', message: `Tu situación financiera es positiva. Has gastado menos de lo que has ingresado (balance: ${fm(d.balanceCents)}).` });
  } else if (d.status === 'equilibrio') {
    alerts.push({ id: 'estado', level: 'warning', title: 'Punto de equilibrio', message: 'Estás en punto de equilibrio: tus egresos son iguales a tus ingresos.' });
  } else {
    alerts.push({ id: 'estado', level: 'danger', title: 'Números rojos', message: `Estás en números rojos. Tus egresos superan tus ingresos en ${fm(-d.balanceCents)}.` });
  }

  // 2. Proporción de gasto (total histórico)
  if (d.expenseRatio !== null && d.expenseRatio >= THRESHOLDS.expenseRatioWarning && d.expenseRatio < 1) {
    alerts.push({ id: 'ratio', level: 'warning', title: 'Gasto elevado', message: `Cuidado: tus gastos representan el ${formatPct(d.expenseRatio)} de tus ingresos.` });
  } else if (d.expenseRatio === null && d.expenseCents > 0) {
    alerts.push({ id: 'ratio', level: 'danger', title: 'Sin ingresos', message: 'Tienes gastos registrados pero ningún ingreso.' });
  }

  // 3. Situación del mes actual
  const cur = inMonth(movs, d.monthKey);
  if (cur.length) {
    if (d.monthExpenseRatio !== null && d.monthExpenseRatio >= THRESHOLDS.expenseRatioWarning && d.monthExpenseRatio < 1) {
      alerts.push({ id: 'ratio-mes', level: 'warning', title: 'Este mes', message: `Cuidado: este mes tus gastos representan el ${formatPct(d.monthExpenseRatio)} de tus ingresos.` });
    } else if (d.monthBalanceCents < 0) {
      alerts.push({ id: 'rojo-mes', level: 'danger', title: 'Mes en números rojos', message: `Este mes has gastado ${fm(-d.monthBalanceCents)} más de lo que has ingresado.` });
    }
  }

  // 4. Ahorro del mes (o total si el mes no tiene ingresos)
  if (d.monthIncomeCents > 0 && d.monthBalanceCents > 0) {
    alerts.push({ id: 'ahorro', level: 'success', title: 'Estás ahorrando', message: `Este mes has ahorrado ${fm(d.monthBalanceCents)}, el ${formatPct(d.monthSavingsRate)} de tus ingresos.` });
  } else if (d.incomeCents > 0 && d.balanceCents > 0) {
    alerts.push({ id: 'ahorro', level: 'success', title: 'Ahorro acumulado', message: `En total has ahorrado ${fm(d.balanceCents)}, el ${formatPct(d.savingsRate)} de tus ingresos.` });
  }

  // 5. Categoría con mayor gasto del mes y gasto excesivo por categoría
  const cats = categoryBreakdown(cur, 'egreso');
  if (cats.length) {
    const top = cats[0];
    alerts.push({ id: 'top-cat', level: 'info', title: 'Mayor gasto del mes', message: `Tu categoría con mayor gasto este mes es ${top.category.toLowerCase()} (${fm(top.cents)}, ${formatPct(top.share)} de tus gastos).` });
    for (const c of cats) {
      const ofIncome = d.monthIncomeCents > 0 ? c.cents / d.monthIncomeCents : null;
      const tooMuchShare = cats.length > 1 && c.share > THRESHOLDS.categoryShareOfExpenses;
      const tooMuchIncome = ofIncome !== null && ofIncome > THRESHOLDS.categoryShareOfIncome;
      if (tooMuchShare || tooMuchIncome) {
        const why = tooMuchIncome
          ? `${formatPct(ofIncome)} de tus ingresos del mes`
          : `${formatPct(c.share)} de tus gastos del mes`;
        alerts.push({ id: `exceso-${c.category}`, level: 'warning', title: 'Gasto excesivo en una categoría', message: `Estás gastando demasiado en ${c.category.toLowerCase()}: ${fm(c.cents)}, el ${why}.` });
      }
    }
  }

  // 6. Comparación con el mes anterior
  if (d.prevMonthExpenseCents > 0 && d.monthExpenseCents > d.prevMonthExpenseCents) {
    const inc = (d.monthExpenseCents - d.prevMonthExpenseCents) / d.prevMonthExpenseCents;
    alerts.push({ id: 'aumento', level: 'warning', title: 'Tus gastos aumentaron', message: `Tus gastos de ${monthLabel(d.monthKey, true)} (${fm(d.monthExpenseCents)}) superan en un ${formatPct(inc)} a los de ${monthLabel(d.prevMonthKey, true)} (${fm(d.prevMonthExpenseCents)}).` });
  } else if (d.prevMonthExpenseCents > 0 && d.monthExpenseCents < d.prevMonthExpenseCents) {
    const dec = (d.prevMonthExpenseCents - d.monthExpenseCents) / d.prevMonthExpenseCents;
    alerts.push({ id: 'descenso', level: 'info', title: 'Gastas menos que el mes pasado', message: `Por ahora llevas un ${formatPct(dec)} menos de gasto que en ${monthLabel(d.prevMonthKey, true)}.` });
  }

  return alerts;
}
