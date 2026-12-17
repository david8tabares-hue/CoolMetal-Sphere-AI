'use strict';

/**
 * Genera el libro Excel a partir de la base de datos.
 *
 * El archivo no es una plantilla: se reconstruye desde los datos reales cada
 * vez que se crea, edita, elimina o importa un movimiento, y se guarda en
 * data/finanzas.xlsx. Las hojas usan fórmulas de Excel (SUMIFS, balance
 * acumulado...) con su resultado ya calculado, así el archivo muestra las
 * cifras correctas al abrirlo y sigue recalculando si lo editas a mano.
 */

const fs = require('node:fs');
const path = require('node:path');
const ExcelJS = require('exceljs');
const { CATEGORIES, PAYMENT_METHODS, TYPES, CURRENCIES, moneyFormatter } = require('./catalog');
const analysis = require('./analysis');
const { addCharts } = require('./xlsxCharts');

const SHEETS = {
  movements: 'Movimientos',
  monthly: 'Resumen mensual',
  categories: 'Categorías',
  dashboard: 'Dashboard',
};

const COLORS = {
  header: 'FF1F2A44',
  headerText: 'FFFFFFFF',
  income: 'FF0A7A2F',
  expense: 'FFC62828',
  zebra: 'FFF5F7FA',
  border: 'FFDDE2EA',
  title: 'FF1F2A44',
  muted: 'FF667085',
  good: 'FFE7F6EC',
  warn: 'FFFFF4DB',
  bad: 'FFFDE8E8',
  info: 'FFEAF2FD',
};

const money = (currency) => {
  const sym = (CURRENCIES[currency] || '$').replace(/"/g, '');
  return `"${sym}"#,##0.00;[Red]-"${sym}"#,##0.00;"${sym}"0.00`;
};
const PCT = '0.0%';

const cents = (c) => Math.round(c) / 100;
const q = (name) => `'${name.replace(/'/g, "''")}'`; // nombre de hoja citado para fórmulas

/** Fecha AAAA-MM-DD → Date a medianoche UTC (Excel la muestra sin desfase horario). */
const toDate = (s) => new Date(`${s}T00:00:00Z`);

function styleHeader(row) {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: COLORS.headerText } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.header } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
}

function border(cell) {
  const side = { style: 'thin', color: { argb: COLORS.border } };
  cell.border = { top: side, bottom: side, left: side, right: side };
}

function zebra(row, index) {
  if (index % 2 === 1) {
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.zebra } };
    });
  }
  row.eachCell({ includeEmpty: true }, border);
}

function title(ws, text, subtitle) {
  ws.getCell('A1').value = text;
  ws.getCell('A1').font = { bold: true, size: 16, color: { argb: COLORS.title } };
  if (subtitle) {
    ws.getCell('A2').value = subtitle;
    ws.getCell('A2').font = { italic: true, size: 10, color: { argb: COLORS.muted } };
  }
}

/**
 * Construye el libro. Devuelve un Buffer .xlsx.
 * @param {Array} movements  todos los movimientos (de la base de datos)
 * @param {{currency:string, today:string, generatedAt?:Date}} opts
 */
async function buildWorkbook(movements, { currency = 'USD', today, generatedAt = new Date() } = {}) {
  const fmtMoney = money(currency);
  const fmt = moneyFormatter(currency);
  const rows = analysis.sortChronological(movements);
  const summary = analysis.summarize(rows, today, fmt);

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Control Financiero Personal';
  wb.created = generatedAt;
  wb.modified = generatedAt;
  wb.calcProperties.fullCalcOnLoad = true; // Excel recalcula todas las fórmulas al abrir

  // ─────────────── Hoja 1: Movimientos ───────────────
  const wsM = wb.addWorksheet(SHEETS.movements, { views: [{ state: 'frozen', ySplit: 1 }] });
  wsM.columns = [
    { header: 'ID', key: 'id', width: 8 },
    { header: 'Fecha', key: 'date', width: 12 },
    { header: 'Tipo de movimiento', key: 'type', width: 14 },
    { header: 'Categoría', key: 'category', width: 24 },
    { header: 'Descripción', key: 'description', width: 36 },
    { header: 'Método de pago', key: 'payment', width: 16 },
    { header: 'Ingreso', key: 'income', width: 15 },
    { header: 'Egreso', key: 'expense', width: 15 },
    { header: 'Balance acumulado', key: 'balance', width: 18 },
  ];
  styleHeader(wsM.getRow(1));
  let running = 0;
  rows.forEach((m, i) => {
    const r = i + 2;
    const income = m.type === 'ingreso' ? m.amount_cents : 0;
    const expense = m.type === 'egreso' ? m.amount_cents : 0;
    running += income - expense;
    const row = wsM.addRow({
      id: m.id,
      date: toDate(m.date),
      type: TYPES[m.type],
      category: m.category,
      description: m.description,
      payment: PAYMENT_METHODS[m.payment_method] || m.payment_method,
      income: cents(income),
      expense: cents(expense),
      balance: {
        formula: r === 2 ? `G${r}-H${r}` : `I${r - 1}+G${r}-H${r}`,
        result: cents(running),
      },
    });
    zebra(row, i);
    row.getCell('date').numFmt = 'dd/mm/yyyy';
    ['income', 'expense', 'balance'].forEach((k) => { row.getCell(k).numFmt = fmtMoney; });
    row.getCell('income').font = { color: { argb: income ? COLORS.income : COLORS.muted } };
    row.getCell('expense').font = { color: { argb: expense ? COLORS.expense : COLORS.muted } };
    row.getCell('type').font = { bold: true, color: { argb: income ? COLORS.income : COLORS.expense } };
    row.getCell('id').alignment = { horizontal: 'center' };
  });
  const lastM = Math.max(rows.length + 1, 2);
  wsM.autoFilter = { from: 'A1', to: `I${lastM}` };

  // Rangos fijos usados por las fórmulas de las otras hojas.
  const M = q(SHEETS.movements);
  const rng = (col) => `${M}!$${col}$2:$${col}$${lastM}`;
  const R = { date: rng('B'), type: rng('C'), cat: rng('D'), inc: rng('G'), exp: rng('H') };

  // ─────────────── Hoja 2: Resumen mensual ───────────────
  const wsR = wb.addWorksheet(SHEETS.monthly, { views: [{ state: 'frozen', ySplit: 1 }] });
  wsR.columns = [
    { header: 'Mes', key: 'month', width: 18 },
    { header: 'Ingresos', key: 'income', width: 16 },
    { header: 'Egresos', key: 'expense', width: 16 },
    { header: 'Balance', key: 'balance', width: 16 },
    { header: '% de ahorro', key: 'rate', width: 13 },
    { header: 'Balance acumulado', key: 'cumulative', width: 18 },
    { header: 'Nº movimientos', key: 'count', width: 14 },
  ];
  styleHeader(wsR.getRow(1));
  const countByMonth = new Map();
  for (const m of rows) countByMonth.set(m.date.slice(0, 7), (countByMonth.get(m.date.slice(0, 7)) || 0) + 1);
  summary.monthly.forEach((mo, i) => {
    const r = i + 2;
    const [y, mm] = mo.period.split('-').map(Number);
    const from = `DATE(${y},${mm},1)`;
    const to = `DATE(${mm === 12 ? y + 1 : y},${mm === 12 ? 1 : mm + 1},1)`;
    const between = `${R.date},">="&${from},${R.date},"<"&${to}`;
    const label = analysis.monthLabel(mo.period);
    const row = wsR.addRow({
      month: label.charAt(0).toUpperCase() + label.slice(1),
      income: { formula: `SUMIFS(${R.inc},${between})`, result: cents(mo.income) },
      expense: { formula: `SUMIFS(${R.exp},${between})`, result: cents(mo.expense) },
      balance: { formula: `B${r}-C${r}`, result: cents(mo.balance) },
      rate: { formula: `IF(B${r}>0,D${r}/B${r},0)`, result: mo.income > 0 ? mo.balance / mo.income : 0 },
      cumulative: { formula: r === 2 ? `D${r}` : `F${r - 1}+D${r}`, result: cents(mo.cumulative) },
      count: { formula: `COUNTIFS(${between})`, result: countByMonth.get(mo.period) || 0 },
    });
    zebra(row, i);
    ['income', 'expense', 'balance', 'cumulative'].forEach((k) => { row.getCell(k).numFmt = fmtMoney; });
    row.getCell('rate').numFmt = PCT;
    row.getCell('income').font = { color: { argb: COLORS.income } };
    row.getCell('expense').font = { color: { argb: COLORS.expense } };
  });
  const lastR = summary.monthly.length + 1;
  if (summary.monthly.length) {
    const t = lastR + 1;
    const tot = summary.totals;
    const row = wsR.addRow({
      month: 'TOTAL',
      income: { formula: `SUM(B2:B${lastR})`, result: cents(tot.income) },
      expense: { formula: `SUM(C2:C${lastR})`, result: cents(tot.expense) },
      balance: { formula: `B${t}-C${t}`, result: cents(tot.balance) },
      rate: { formula: `IF(B${t}>0,D${t}/B${t},0)`, result: tot.income > 0 ? tot.balance / tot.income : 0 },
      count: { formula: `SUM(G2:G${lastR})`, result: rows.length },
    });
    row.font = { bold: true };
    row.eachCell({ includeEmpty: true }, border);
    ['income', 'expense', 'balance'].forEach((k) => { row.getCell(k).numFmt = fmtMoney; });
    row.getCell('rate').numFmt = PCT;
  }

  // ─────────────── Hoja 3: Categorías ───────────────
  const wsC = wb.addWorksheet(SHEETS.categories);
  wsC.columns = [
    { key: 'category', width: 26 }, { key: 'total', width: 16 }, { key: 'share', width: 14 },
    { key: 'month', width: 18 }, { key: 'count', width: 14 }, { key: 'avg', width: 16 },
  ];
  title(wsC, 'Gastos por categoría', `Mes actual: ${summary.month.label}`);
  const hdrC = wsC.getRow(4);
  hdrC.values = ['Categoría', 'Total gastado', '% del gasto', 'Gasto del mes actual', 'Nº movimientos', 'Gasto promedio'];
  styleHeader(hdrC);

  const allExpense = new Map(summary.categories.map((c) => [c.category, c]));
  const monthExpense = new Map(summary.monthCategories.map((c) => [c.category, c]));
  // Todas las categorías de egreso, ordenadas por gasto total (las vacías al final).
  const expCats = [...CATEGORIES.egreso].sort((a, b) => (allExpense.get(b)?.total || 0) - (allExpense.get(a)?.total || 0));
  const [cy, cm] = summary.month.key.split('-').map(Number);
  const curFrom = `DATE(${cy},${cm},1)`;
  const curTo = `DATE(${cm === 12 ? cy + 1 : cy},${cm === 12 ? 1 : cm + 1},1)`;
  const firstC = 5;
  const lastC = firstC + expCats.length - 1;
  const totalExpense = summary.totals.expense;
  expCats.forEach((cat, i) => {
    const r = firstC + i;
    const a = allExpense.get(cat);
    const mo = monthExpense.get(cat);
    const crit = `${R.type},"Egreso",${R.cat},$A${r}`;
    const row = wsC.getRow(r);
    row.values = [
      cat,
      { formula: `SUMIFS(${R.exp},${crit})`, result: cents(a?.total || 0) },
      { formula: `IF(SUM($B$${firstC}:$B$${lastC})>0,B${r}/SUM($B$${firstC}:$B$${lastC}),0)`, result: totalExpense ? (a?.total || 0) / totalExpense : 0 },
      { formula: `SUMIFS(${R.exp},${crit},${R.date},">="&${curFrom},${R.date},"<"&${curTo})`, result: cents(mo?.total || 0) },
      { formula: `COUNTIFS(${crit})`, result: a?.count || 0 },
      { formula: `IF(E${r}>0,B${r}/E${r},0)`, result: a ? cents(a.average) : 0 },
    ];
    zebra(row, i);
    [2, 4, 6].forEach((c) => { row.getCell(c).numFmt = fmtMoney; });
    row.getCell(3).numFmt = PCT;
  });
  const nExpense = rows.filter((m) => m.type === 'egreso').length;
  {
    const r = lastC + 1;
    const row = wsC.getRow(r);
    row.values = [
      'TOTAL',
      { formula: `SUM(B${firstC}:B${lastC})`, result: cents(totalExpense) },
      { formula: `IF(B${r}>0,1,0)`, result: totalExpense ? 1 : 0 },
      { formula: `SUM(D${firstC}:D${lastC})`, result: cents(summary.month.expense) },
      { formula: `SUM(E${firstC}:E${lastC})`, result: nExpense },
      { formula: `IF(E${r}>0,B${r}/E${r},0)`, result: nExpense ? cents(totalExpense) / nExpense : 0 },
    ];
    row.font = { bold: true };
    row.eachCell({ includeEmpty: true }, border);
    [2, 4, 6].forEach((c) => { row.getCell(c).numFmt = fmtMoney; });
    row.getCell(3).numFmt = PCT;
  }
  // Barras de datos dentro de la celda (% del gasto).
  wsC.addConditionalFormatting({
    ref: `C${firstC}:C${lastC}`,
    rules: [{ type: 'dataBar', minLength: 0, maxLength: 100, cfvo: [{ type: 'num', value: 0 }, { type: 'num', value: 1 }], color: { argb: 'FFE57373' } }],
  });

  // Ingresos por categoría, debajo.
  const incStart = lastC + 4;
  wsC.getCell(`A${incStart - 1}`).value = 'Ingresos por categoría';
  wsC.getCell(`A${incStart - 1}`).font = { bold: true, size: 13, color: { argb: COLORS.title } };
  const hdrI = wsC.getRow(incStart);
  hdrI.values = ['Categoría', 'Total ingresado', '% del ingreso', 'Ingreso del mes actual', 'Nº movimientos', 'Ingreso promedio'];
  styleHeader(hdrI);
  const allIncome = new Map(summary.incomeCategories.map((c) => [c.category, c]));
  const monthIncomeCats = new Map(analysis.byCategory(rows.filter((m) => m.date.startsWith(summary.month.key)), 'ingreso').map((c) => [c.category, c]));
  const incCats = [...CATEGORIES.ingreso].sort((a, b) => (allIncome.get(b)?.total || 0) - (allIncome.get(a)?.total || 0));
  const firstI = incStart + 1;
  const lastI = firstI + incCats.length - 1;
  incCats.forEach((cat, i) => {
    const r = firstI + i;
    const a = allIncome.get(cat);
    const crit = `${R.type},"Ingreso",${R.cat},$A${r}`;
    const row = wsC.getRow(r);
    row.values = [
      cat,
      { formula: `SUMIFS(${R.inc},${crit})`, result: cents(a?.total || 0) },
      { formula: `IF(SUM($B$${firstI}:$B$${lastI})>0,B${r}/SUM($B$${firstI}:$B$${lastI}),0)`, result: summary.totals.income ? (a?.total || 0) / summary.totals.income : 0 },
      { formula: `SUMIFS(${R.inc},${crit},${R.date},">="&${curFrom},${R.date},"<"&${curTo})`, result: cents(monthIncomeCats.get(cat)?.total || 0) },
      { formula: `COUNTIFS(${crit})`, result: a?.count || 0 },
      { formula: `IF(E${r}>0,B${r}/E${r},0)`, result: a ? cents(a.average) : 0 },
    ];
    zebra(row, i);
    [2, 4, 6].forEach((c) => { row.getCell(c).numFmt = fmtMoney; });
    row.getCell(3).numFmt = PCT;
  });

  // ─────────────── Hoja 4: Dashboard ───────────────
  const wsD = wb.addWorksheet(SHEETS.dashboard, { views: [{ showGridLines: false }] });
  wsD.columns = [{ width: 30 }, { width: 22 }, { width: 4 }, { width: 30 }, { width: 22 }, { width: 4 }, { width: 14 }, { width: 14 }];
  title(wsD, 'Dashboard financiero',
    `Actualizado: ${generatedAt.toLocaleString('es', { dateStyle: 'long', timeStyle: 'short', timeZone: process.env.TZ || 'UTC' })} · Mes actual: ${summary.month.label} · Moneda: ${currency}`);

  const T = summary.totals;
  const Mo = summary.month;
  const monthCrit = (col) => `SUMIFS(${col},${R.date},">="&${curFrom},${R.date},"<"&${curTo})`;
  const statusText = { positivo: 'Balance positivo', equilibrio: 'Punto de equilibrio', negativo: 'Números rojos', sin_datos: 'Sin movimientos' };
  const topCat = summary.monthCategories[0];

  const kpis = [
    // [fila, col, etiqueta, fórmula, resultado, formato, color]
    [4, 1, 'Ingresos totales', `SUM(${R.inc})`, cents(T.income), fmtMoney, COLORS.income],
    [4, 4, 'Egresos totales', `SUM(${R.exp})`, cents(T.expense), fmtMoney, COLORS.expense],
    [7, 1, 'Balance actual', 'A5-D5', cents(T.balance), fmtMoney, T.balance >= 0 ? COLORS.income : COLORS.expense],
    [7, 4, 'Saldo disponible', 'A8', cents(T.available), fmtMoney, T.available >= 0 ? COLORS.income : COLORS.expense],
    [10, 1, 'Ingresos del mes', monthCrit(R.inc), cents(Mo.income), fmtMoney, COLORS.income],
    [10, 4, 'Gastos del mes', monthCrit(R.exp), cents(Mo.expense), fmtMoney, COLORS.expense],
    [13, 1, 'Porcentaje de gastos (total)', 'IF(A5>0,D5/A5,0)', T.income ? T.expense / T.income : 0, PCT, COLORS.title],
    [13, 4, 'Ahorro del mes', 'MAX(A11-D11,0)', cents(Mo.savings), fmtMoney, COLORS.income],
    [16, 1, 'Estado financiero', 'IF(AND(A5=0,D5=0),"Sin movimientos",IF(A5>D5,"Balance positivo",IF(A5=D5,"Punto de equilibrio","Números rojos")))', statusText[T.status], '@', T.status === 'negativo' ? COLORS.expense : T.status === 'positivo' ? COLORS.income : COLORS.title],
    [16, 4, 'Mayor gasto del mes', `IF(MAX(${q(SHEETS.categories)}!D${firstC}:D${lastC})>0,INDEX(${q(SHEETS.categories)}!A${firstC}:A${lastC},MATCH(MAX(${q(SHEETS.categories)}!D${firstC}:D${lastC}),${q(SHEETS.categories)}!D${firstC}:D${lastC},0)),"—")`, topCat ? topCat.category : '—', '@', COLORS.expense],
  ];
  for (const [r, c, label, formula, result, numFmt, color] of kpis) {
    const lab = wsD.getCell(r, c);
    lab.value = label;
    lab.font = { size: 10, color: { argb: COLORS.muted }, bold: true };
    wsD.mergeCells(r + 1, c, r + 1, c + 1);
    const val = wsD.getCell(r + 1, c);
    val.value = { formula, result };
    val.numFmt = numFmt;
    val.font = { size: 18, bold: true, color: { argb: color } };
    val.alignment = { horizontal: 'left', vertical: 'middle' };
    wsD.getRow(r + 1).height = 28;
    for (const cc of [c, c + 1]) {
      for (const rr of [r, r + 1]) {
        const cell = wsD.getCell(rr, cc);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7F9FC' } };
      }
    }
  }
  // En las celdas fusionadas el valor vive en la primera columna (A o D): las fórmulas apuntan ahí.

  // Alertas del análisis.
  const alertRow = 19;
  wsD.getCell(`A${alertRow}`).value = 'Análisis y alertas';
  wsD.getCell(`A${alertRow}`).font = { bold: true, size: 13, color: { argb: COLORS.title } };
  const levelFill = { good: COLORS.good, warning: COLORS.warn, critical: COLORS.bad, info: COLORS.info };
  const levelIcon = { good: '✔', warning: '⚠', critical: '✖', info: 'ℹ' };
  summary.alerts.forEach((a, i) => {
    const r = alertRow + 1 + i;
    wsD.mergeCells(r, 1, r, 5);
    const cell = wsD.getCell(r, 1);
    cell.value = `${levelIcon[a.level]}  ${a.title}: ${a.message}`;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: levelFill[a.level] } };
    cell.alignment = { wrapText: true, vertical: 'middle' };
    wsD.getRow(r).height = 36;
  });
  const chartTop = alertRow + summary.alerts.length + 2; // fila (1-based) donde empiezan los gráficos
  wsD.getCell(`A${chartTop}`).value = summary.monthly.length ? 'Gráficos' : 'Los gráficos aparecerán cuando registres movimientos.';
  wsD.getCell(`A${chartTop}`).font = { bold: true, size: 13, color: { argb: COLORS.title } };

  let buffer = await wb.xlsx.writeBuffer();

  // Gráficos nativos de Excel enlazados a las celdas de las otras hojas.
  if (summary.monthly.length) {
    const months = summary.monthly.map((m) => {
      const l = analysis.monthLabel(m.period);
      return l.charAt(0).toUpperCase() + l.slice(1);
    });
    const RM = q(SHEETS.monthly);
    const C = q(SHEETS.categories);
    const catsWithSpend = expCats.filter((c) => (allExpense.get(c)?.total || 0) > 0);
    const catLast = firstC + catsWithSpend.length - 1;
    buffer = await addCharts(buffer, wb.worksheets.indexOf(wsD) + 1, [
      {
        type: 'bar',
        title: 'Ingresos frente a egresos por mes',
        categories: { ref: `${RM}!$A$2:$A$${lastR}`, values: months },
        series: [
          { name: 'Ingresos', ref: `${RM}!$B$2:$B$${lastR}`, values: summary.monthly.map((m) => cents(m.income)), color: '0AAC23' },
          { name: 'Egresos', ref: `${RM}!$C$2:$C$${lastR}`, values: summary.monthly.map((m) => cents(m.expense)), color: 'DC3C3D' },
        ],
        anchor: { col: 0, row: chartTop, cols: 5, rows: 16 },
      },
      {
        type: 'line',
        title: 'Evolución del balance (acumulado y mensual)',
        categories: { ref: `${RM}!$A$2:$A$${lastR}`, values: months },
        series: [
          { name: 'Balance acumulado', ref: `${RM}!$F$2:$F$${lastR}`, values: summary.monthly.map((m) => cents(m.cumulative)), color: '257DE0' },
          { name: 'Balance del mes', ref: `${RM}!$D$2:$D$${lastR}`, values: summary.monthly.map((m) => cents(m.balance)), color: 'F47230' },
        ],
        anchor: { col: 0, row: chartTop + 17, cols: 5, rows: 16 },
      },
      ...(catsWithSpend.length ? [{
        type: 'barH',
        title: 'Gasto total por categoría',
        categories: { ref: `${C}!$A$${firstC}:$A$${catLast}`, values: catsWithSpend },
        series: [
          { name: 'Total gastado', ref: `${C}!$B$${firstC}:$B$${catLast}`, values: catsWithSpend.map((c) => cents(allExpense.get(c).total)), color: 'DC3C3D' },
        ],
        anchor: { col: 0, row: chartTop + 34, cols: 5, rows: Math.max(10, catsWithSpend.length * 2 + 4) },
      }] : []),
      {
        type: 'line',
        title: '% de ahorro por mes',
        categories: { ref: `${RM}!$A$2:$A$${lastR}`, values: months },
        series: [
          { name: '% de ahorro', ref: `${RM}!$E$2:$E$${lastR}`, values: summary.monthly.map((m) => (m.income > 0 ? m.balance / m.income : 0)), color: '00B894', percent: true },
        ],
        anchor: { col: 0, row: chartTop + 35 + Math.max(10, catsWithSpend.length * 2 + 4), cols: 5, rows: 14 },
      },
    ]);
  }
  return Buffer.from(buffer);
}

/**
 * Mantiene data/finanzas.xlsx al día. Las regeneraciones se encolan para que
 * dos cambios seguidos nunca escriban el archivo a la vez.
 */
class ExcelSync {
  constructor({ store, dataDir, todayFn }) {
    this.store = store;
    this.file = path.join(dataDir, 'finanzas.xlsx');
    this.todayFn = todayFn;
    this.queue = Promise.resolve();
    this.status = { updatedAt: null, count: 0, ok: null, error: null };
  }

  async build() {
    const [movements, settings] = await Promise.all([this.store.list(), this.store.getSettings()]);
    const generatedAt = new Date();
    const buffer = await buildWorkbook(movements, { currency: settings.currency, today: this.todayFn(), generatedAt });
    return { buffer, count: movements.length, generatedAt };
  }

  /** Regenera y guarda el archivo (escritura atómica: temporal + rename). */
  sync() {
    const run = async () => {
      try {
        const { buffer, count, generatedAt } = await this.build();
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        const tmp = `${this.file}.${process.pid}.tmp`;
        fs.writeFileSync(tmp, buffer);
        fs.renameSync(tmp, this.file);
        this.status = { updatedAt: generatedAt.toISOString(), count, ok: true, error: null };
      } catch (e) {
        console.error('[excel] Error al actualizar el archivo:', e);
        this.status = { ...this.status, ok: false, error: e.message };
      }
      return this.status;
    };
    this.queue = this.queue.then(run, run);
    return this.queue;
  }
}

module.exports = { buildWorkbook, ExcelSync, SHEETS };
