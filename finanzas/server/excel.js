// Genera el libro Excel a partir de los movimientos de la base de datos.
// Las hojas de resumen usan FÓRMULAS reales que apuntan a la hoja "Movimientos"
// (con su resultado precalculado), así el archivo sigue siendo coherente si se
// edita en Excel, y los gráficos del Dashboard son gráficos nativos de Excel.
import fs from 'node:fs/promises';
import path from 'node:path';
import ExcelJS from 'exceljs';
import {
  CATEGORIES, METHOD_LABELS, TYPE_LABELS, analyze, categoryBreakdown, dashboard, inMonth,
  localToday, monthlySummary, nextMonthKey, withRunningBalance, totals,
} from '../shared/finance.js';
import { injectCharts } from './xlsx-charts.js';

const C = {
  green: '008A17', red: 'EC4647', blue: '257DE0', ink: '191919', muted: '666666',
  headerBg: '1F2937', headerInk: 'FFFFFF', band: 'F6F7F9', border: 'E5E7EB',
  greenBg: 'E8F5EA', redBg: 'FDECEC', amberBg: 'FFF6E0', blueBg: 'EAF2FC',
};

function currencySymbol(currency, locale) {
  try {
    const p = new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0);
    return p.find((x) => x.type === 'currency')?.value || currency;
  } catch { return currency; }
}

const toExcelDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const dateFn = (key) => { const [y, m] = key.split('-').map(Number); return `DATE(${y},${m},1)`; };
const cents = (c) => Math.round(c) / 100;

function styleHeader(row) {
  row.height = 22;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: `FF${C.headerInk}` } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${C.headerBg}` } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
}

function band(ws, fromRow, toRow, cols) {
  for (let r = fromRow; r <= toRow; r++) {
    for (let c = 1; c <= cols; c++) {
      const cell = ws.getCell(r, c);
      cell.border = { bottom: { style: 'thin', color: { argb: `FF${C.border}` } } };
      if ((r - fromRow) % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${C.band}` } };
    }
  }
}

/**
 * Construye el libro. Devuelve { buffer, meta }.
 */
export async function buildWorkbook(movs, { currency = 'USD', locale = 'es', today = localToday() } = {}) {
  const sym = currencySymbol(currency, locale).replace(/"/g, '');
  const money = `"${sym}" #,##0.00;[Red]-"${sym}" #,##0.00;"${sym}" 0.00`;
  const pct = '0.0%;[Red]-0.0%';

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Control Financiero Personal';
  wb.created = new Date();
  wb.calcProperties = { fullCalcOnLoad: true };

  /* ---------------------------------------------------------- Movimientos */
  const wsM = wb.addWorksheet('Movimientos', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsM.columns = [
    { header: 'ID', key: 'id', width: 7 },
    { header: 'Fecha', key: 'date', width: 12 },
    { header: 'Tipo de movimiento', key: 'type', width: 14 },
    { header: 'Categoría', key: 'category', width: 24 },
    { header: 'Descripción', key: 'description', width: 38 },
    { header: 'Método de pago', key: 'method', width: 16 },
    { header: 'Ingreso', key: 'income', width: 15 },
    { header: 'Egreso', key: 'expense', width: 15 },
    { header: 'Balance acumulado', key: 'balance', width: 18 },
  ];
  styleHeader(wsM.getRow(1));
  const rows = withRunningBalance(movs);
  rows.forEach((m, i) => {
    const r = i + 2;
    const row = wsM.addRow({
      id: m.id,
      date: toExcelDate(m.date),
      type: TYPE_LABELS[m.type],
      category: m.category,
      description: m.description,
      method: METHOD_LABELS[m.method] || m.method,
      income: m.type === 'ingreso' ? cents(m.cents) : null,
      expense: m.type === 'egreso' ? cents(m.cents) : null,
      balance: { formula: r === 2 ? 'N(G2)-N(H2)' : `I${r - 1}+N(G${r})-N(H${r})`, result: cents(m.balanceCents) },
    });
    row.getCell('date').numFmt = 'dd/mm/yyyy';
    ['income', 'expense', 'balance'].forEach((k) => { row.getCell(k).numFmt = money; });
    row.getCell('income').font = { color: { argb: `FF${C.green}` } };
    row.getCell('expense').font = { color: { argb: `FF${C.red}` } };
    row.getCell('balance').font = { bold: true };
  });
  band(wsM, 2, rows.length + 1, 9);
  wsM.autoFilter = { from: 'A1', to: `I${Math.max(rows.length + 1, 1)}` };

  // Rangos de las fórmulas (columnas completas: siguen valiendo si se añaden filas en Excel)
  const R = { date: 'Movimientos!$B:$B', type: 'Movimientos!$C:$C', cat: 'Movimientos!$D:$D', inc: 'Movimientos!$G:$G', exp: 'Movimientos!$H:$H' };
  const inRange = (from, to) => `${R.date},">="&${from},${R.date},"<"&${to}`;

  /* ------------------------------------------------------ Resumen mensual */
  const wsR = wb.addWorksheet('Resumen mensual', { views: [{ state: 'frozen', ySplit: 1 }] });
  wsR.columns = [
    { header: 'Mes', key: 'label', width: 14 },
    { header: 'Ingresos', key: 'inc', width: 16 },
    { header: 'Egresos', key: 'exp', width: 16 },
    { header: 'Balance (ahorro)', key: 'bal', width: 17 },
    { header: '% Ahorro', key: 'rate', width: 11 },
    { header: 'Balance acumulado', key: 'cum', width: 18 },
    { header: 'Nº movimientos', key: 'count', width: 15 },
  ];
  styleHeader(wsR.getRow(1));
  const months = monthlySummary(movs);
  months.forEach((mo, i) => {
    const r = i + 2;
    const range = inRange(dateFn(mo.month), dateFn(nextMonthKey(mo.month)));
    const row = wsR.addRow({
      label: mo.label,
      inc: { formula: `SUMIFS(${R.inc},${range})`, result: cents(mo.incomeCents) },
      exp: { formula: `SUMIFS(${R.exp},${range})`, result: cents(mo.expenseCents) },
      bal: { formula: `B${r}-C${r}`, result: cents(mo.balanceCents) },
      rate: { formula: `IF(B${r}>0,D${r}/B${r},0)`, result: mo.savingsRate ?? 0 },
      cum: { formula: r === 2 ? 'D2' : `F${r - 1}+D${r}`, result: cents(mo.cumulativeCents) },
      count: { formula: `COUNTIFS(${range})`, result: mo.count },
    });
    ['inc', 'exp', 'bal', 'cum'].forEach((k) => { row.getCell(k).numFmt = money; });
    row.getCell('rate').numFmt = pct;
    row.getCell('inc').font = { color: { argb: `FF${C.green}` } };
    row.getCell('exp').font = { color: { argb: `FF${C.red}` } };
  });
  band(wsR, 2, months.length + 1, 7);
  if (months.length) {
    const last = months.length + 1;
    const t = totals(movs);
    const row = wsR.addRow({
      label: 'TOTAL',
      inc: { formula: `SUM(B2:B${last})`, result: cents(t.incomeCents) },
      exp: { formula: `SUM(C2:C${last})`, result: cents(t.expenseCents) },
      bal: { formula: `B${last + 1}-C${last + 1}`, result: cents(t.balanceCents) },
      rate: { formula: `IF(B${last + 1}>0,D${last + 1}/B${last + 1},0)`, result: t.savingsRate ?? 0 },
      count: { formula: `SUM(G2:G${last})`, result: movs.length },
    });
    row.font = { bold: true };
    ['inc', 'exp', 'bal'].forEach((k) => { row.getCell(k).numFmt = money; });
    row.getCell('rate').numFmt = pct;
    row.eachCell((c) => { c.border = { top: { style: 'medium', color: { argb: `FF${C.ink}` } } }; });
  }

  /* ------------------------------------------------------------ Categorías */
  const wsC = wb.addWorksheet('Categorías');
  wsC.columns = [{ width: 28 }, { width: 16 }, { width: 14 }, { width: 15 }, { width: 18 }];
  const curKey = today.slice(0, 7);
  const curRange = inRange(dateFn(curKey), dateFn(nextMonthKey(curKey)));
  const expCats = categoryBreakdown(movs, 'egreso', { includeEmpty: true });
  const expMonth = new Map(categoryBreakdown(inMonth(movs, curKey), 'egreso').map((c) => [c.category, c.cents]));
  const tAll = totals(movs);

  wsC.addRow(['Categoría de egreso', 'Total gastado', '% del gasto', 'Nº movimientos', 'Gasto del mes actual']);
  styleHeader(wsC.getRow(1));
  const expFirst = 2;
  const expLast = expFirst + expCats.length - 1;
  expCats.forEach((c, i) => {
    const r = expFirst + i;
    const row = wsC.addRow([
      c.category,
      { formula: `SUMIFS(${R.exp},${R.cat},A${r},${R.type},"Egreso")`, result: cents(c.cents) },
      { formula: `IF($B$${expLast + 1}>0,B${r}/$B$${expLast + 1},0)`, result: c.share },
      { formula: `COUNTIFS(${R.cat},A${r},${R.type},"Egreso")`, result: c.count },
      { formula: `SUMIFS(${R.exp},${R.cat},A${r},${R.type},"Egreso",${curRange})`, result: cents(expMonth.get(c.category) || 0) },
    ]);
    row.getCell(2).numFmt = money; row.getCell(3).numFmt = '0.0%'; row.getCell(5).numFmt = money;
  });
  band(wsC, expFirst, expLast, 5);
  const expTot = wsC.addRow([
    'TOTAL EGRESOS',
    { formula: `SUM(B${expFirst}:B${expLast})`, result: cents(tAll.expenseCents) },
    { formula: `IF(B${expLast + 1}>0,1,0)`, result: tAll.expenseCents > 0 ? 1 : 0 },
    { formula: `SUM(D${expFirst}:D${expLast})`, result: movs.filter((m) => m.type === 'egreso').length },
    { formula: `SUM(E${expFirst}:E${expLast})`, result: cents(totals(inMonth(movs, curKey)).expenseCents) },
  ]);
  expTot.font = { bold: true }; expTot.getCell(2).numFmt = money; expTot.getCell(3).numFmt = '0.0%'; expTot.getCell(5).numFmt = money;

  wsC.addRow([]);
  const incHeader = wsC.addRow(['Categoría de ingreso', 'Total recibido', '% del ingreso', 'Nº movimientos', 'Ingreso del mes actual']);
  styleHeader(incHeader);
  const incCats = categoryBreakdown(movs, 'ingreso', { includeEmpty: true });
  const incMonth = new Map(categoryBreakdown(inMonth(movs, curKey), 'ingreso').map((c) => [c.category, c.cents]));
  const incFirst = incHeader.number + 1;
  const incLast = incFirst + incCats.length - 1;
  incCats.forEach((c, i) => {
    const r = incFirst + i;
    const row = wsC.addRow([
      c.category,
      { formula: `SUMIFS(${R.inc},${R.cat},A${r},${R.type},"Ingreso")`, result: cents(c.cents) },
      { formula: `IF($B$${incLast + 1}>0,B${r}/$B$${incLast + 1},0)`, result: c.share },
      { formula: `COUNTIFS(${R.cat},A${r},${R.type},"Ingreso")`, result: c.count },
      { formula: `SUMIFS(${R.inc},${R.cat},A${r},${R.type},"Ingreso",${curRange})`, result: cents(incMonth.get(c.category) || 0) },
    ]);
    row.getCell(2).numFmt = money; row.getCell(3).numFmt = '0.0%'; row.getCell(5).numFmt = money;
  });
  band(wsC, incFirst, incLast, 5);
  const incTot = wsC.addRow([
    'TOTAL INGRESOS',
    { formula: `SUM(B${incFirst}:B${incLast})`, result: cents(tAll.incomeCents) },
    { formula: `IF(B${incLast + 1}>0,1,0)`, result: tAll.incomeCents > 0 ? 1 : 0 },
    { formula: `SUM(D${incFirst}:D${incLast})`, result: movs.filter((m) => m.type === 'ingreso').length },
    { formula: `SUM(E${incFirst}:E${incLast})`, result: cents(totals(inMonth(movs, curKey)).incomeCents) },
  ]);
  incTot.font = { bold: true }; incTot.getCell(2).numFmt = money; incTot.getCell(3).numFmt = '0.0%'; incTot.getCell(5).numFmt = money;

  // Matriz gasto por categoría × mes
  if (months.length) {
    wsC.addRow([]);
    const hdr = wsC.addRow(['Gasto por categoría y mes', ...months.map((m) => m.label)]);
    styleHeader(hdr);
    months.forEach((_, i) => { wsC.getColumn(i + 2).width = Math.max(wsC.getColumn(i + 2).width || 0, 14); });
    for (const cat of CATEGORIES.egreso) {
      const r = wsC.rowCount + 1;
      const row = wsC.addRow([cat, ...months.map((mo) => {
        const v = inMonth(movs, mo.month).filter((m) => m.type === 'egreso' && m.category === cat).reduce((s, m) => s + m.cents, 0);
        return { formula: `SUMIFS(${R.exp},${R.cat},$A${r},${R.type},"Egreso",${inRange(dateFn(mo.month), dateFn(nextMonthKey(mo.month)))})`, result: cents(v) };
      })]);
      months.forEach((_, i) => { row.getCell(i + 2).numFmt = money; });
    }
    band(wsC, hdr.number + 1, wsC.rowCount, months.length + 1);
  }

  /* ------------------------------------------------------------- Dashboard */
  const wsD = wb.addWorksheet('Dashboard', {
    views: [{ showGridLines: false }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  wsD.getColumn(1).width = 34;
  wsD.getColumn(2).width = 20;
  wsD.getColumn(3).width = 3;
  for (let c = 4; c <= 21; c++) wsD.getColumn(c).width = 10;
  const d = dashboard(movs, today);

  wsD.getCell('A1').value = 'Dashboard financiero';
  wsD.getCell('A1').font = { size: 18, bold: true, color: { argb: `FF${C.ink}` } };
  wsD.getCell('A2').value = `Actualizado: ${new Date().toLocaleString(locale)} · Moneda: ${currency}`;
  wsD.getCell('A2').font = { size: 9, color: { argb: `FF${C.muted}` } };

  const MES_INI = 'DATE(YEAR(TODAY()),MONTH(TODAY()),1)';
  const MES_FIN = 'EDATE(DATE(YEAR(TODAY()),MONTH(TODAY()),1),1)';
  const kpis = [
    ['Ingresos totales', `SUM(${R.inc})`, cents(d.incomeCents), money, C.greenBg],
    ['Egresos totales', `SUM(${R.exp})`, cents(d.expenseCents), money, C.redBg],
    ['Balance actual', 'B4-B5', cents(d.balanceCents), money, C.blueBg],
    ['Saldo disponible (hasta hoy)', `SUMIFS(${R.inc},${R.date},"<="&TODAY())-SUMIFS(${R.exp},${R.date},"<="&TODAY())`, cents(d.availableCents), money, C.blueBg],
    ['Ingresos del mes actual', `SUMIFS(${R.inc},${inRange(MES_INI, MES_FIN)})`, cents(d.monthIncomeCents), money, C.greenBg],
    ['Gastos del mes actual', `SUMIFS(${R.exp},${inRange(MES_INI, MES_FIN)})`, cents(d.monthExpenseCents), money, C.redBg],
    ['Balance del mes actual', 'B8-B9', cents(d.monthBalanceCents), money, C.blueBg],
    ['% de gastos sobre ingresos (total)', 'IF(B4>0,B5/B4,0)', d.expenseRatio ?? 0, pct, C.amberBg],
    ['% de gastos sobre ingresos (mes)', 'IF(B8>0,B9/B8,0)', d.monthExpenseRatio ?? 0, pct, C.amberBg],
    ['% de ahorro (total)', 'IF(B4>0,B6/B4,0)', d.savingsRate ?? 0, pct, C.greenBg],
    ['Estado', 'IF(B6>0,"Balance positivo",IF(B6=0,"Punto de equilibrio","Números rojos"))',
      d.status === 'positivo' ? 'Balance positivo' : d.status === 'equilibrio' ? 'Punto de equilibrio' : 'Números rojos', null, null],
  ];
  wsD.getCell('A3').value = 'Indicador'; wsD.getCell('B3').value = 'Valor';
  styleHeader(wsD.getRow(3));
  kpis.forEach(([label, formula, result, fmt, bg], i) => {
    const r = 4 + i;
    const a = wsD.getCell(`A${r}`); const b = wsD.getCell(`B${r}`);
    a.value = label; a.font = { bold: true, color: { argb: `FF${C.ink}` } };
    b.value = { formula, result };
    if (fmt) b.numFmt = fmt;
    b.font = { bold: true, size: 12 };
    b.alignment = { horizontal: 'right' };
    const fill = bg || (d.status === 'positivo' ? C.greenBg : d.status === 'equilibrio' ? C.amberBg : C.redBg);
    [a, b].forEach((c) => {
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${fill}` } };
      c.border = { bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } } };
    });
    wsD.getRow(r).height = 20;
  });
  const statusRow = 4 + kpis.length - 1;
  wsD.getCell(`B${statusRow}`).font = { bold: true, size: 12, color: { argb: `FF${d.status === 'negativo' ? C.red : d.status === 'positivo' ? C.green : 'B45309'}` } };

  // Alertas del análisis
  const alertsStart = statusRow + 2;
  wsD.getCell(`A${alertsStart}`).value = 'Análisis financiero';
  wsD.getCell(`A${alertsStart}`).font = { size: 13, bold: true };
  const alerts = analyze(movs, { today, currency, locale });
  const icon = { success: '✔', info: 'ℹ', warning: '⚠', danger: '✖' };
  const bg = { success: C.greenBg, info: C.blueBg, warning: C.amberBg, danger: C.redBg };
  alerts.forEach((al, i) => {
    const r = alertsStart + 1 + i;
    wsD.mergeCells(`A${r}:B${r}`);
    const cell = wsD.getCell(`A${r}`);
    cell.value = `${icon[al.level]} ${al.title}: ${al.message}`;
    cell.alignment = { wrapText: true, vertical: 'middle' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${bg[al.level]}` } };
    wsD.getRow(r).height = Math.max(30, Math.ceil(cell.value.length / 55) * 15);
  });

  /* --------------------------------------------- serialización + gráficos */
  let buffer = Buffer.from(await wb.xlsx.writeBuffer());

  const charts = [];
  if (months.length) {
    const n = months.length + 1;
    const cat = `'Resumen mensual'!$A$2:$A$${n}`;
    const labels = months.map((m) => m.label);
    charts.push({
      anchor: { fromCol: 3, fromRow: 2, toCol: 12, toRow: 19 },
      chart: {
        kind: 'column', title: 'Ingresos frente a egresos por mes', numFmt: '#,##0',
        series: [
          { name: 'Ingresos', nameRef: `'Resumen mensual'!$B$1`, catRef: cat, valRef: `'Resumen mensual'!$B$2:$B$${n}`, categories: labels, values: months.map((m) => cents(m.incomeCents)), color: C.green },
          { name: 'Egresos', nameRef: `'Resumen mensual'!$C$1`, catRef: cat, valRef: `'Resumen mensual'!$C$2:$C$${n}`, categories: labels, values: months.map((m) => cents(m.expenseCents)), color: C.red },
        ],
      },
    });
    charts.push({
      anchor: { fromCol: 12, fromRow: 2, toCol: 21, toRow: 19 },
      chart: {
        kind: 'line', title: 'Evolución del balance acumulado', numFmt: '#,##0',
        series: [{ name: 'Balance acumulado', nameRef: `'Resumen mensual'!$F$1`, catRef: cat, valRef: `'Resumen mensual'!$F$2:$F$${n}`, categories: labels, values: months.map((m) => cents(m.cumulativeCents)), color: C.blue }],
      },
    });
    charts.push({
      anchor: { fromCol: 3, fromRow: 20, toCol: 12, toRow: 37 },
      chart: {
        kind: 'column', title: 'Evolución del ahorro mensual', numFmt: '#,##0',
        series: [{ name: 'Balance (ahorro)', nameRef: `'Resumen mensual'!$D$1`, catRef: cat, valRef: `'Resumen mensual'!$D$2:$D$${n}`, categories: labels, values: months.map((m) => cents(m.balanceCents)), color: C.blue }],
      },
    });
    charts.push({
      anchor: { fromCol: 12, fromRow: 20, toCol: 21, toRow: 37 },
      chart: {
        kind: 'bar', title: 'Gasto total por categoría', numFmt: '#,##0',
        series: [{ name: 'Total gastado', nameRef: "'Categorías'!$B$1", catRef: `'Categorías'!$A$${expFirst}:$A$${expLast}`, valRef: `'Categorías'!$B$${expFirst}:$B$${expLast}`, categories: expCats.map((c) => c.category), values: expCats.map((c) => cents(c.cents)), color: C.red }],
      },
    });
  }
  buffer = await injectCharts(buffer, 4, charts);

  return {
    buffer,
    meta: { rows: rows.length, months: months.length, charts: charts.length, generatedAt: new Date().toISOString() },
  };
}

/** Escribe el archivo de forma atómica (archivo temporal + rename). */
export async function writeWorkbookFile(file, buffer) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, buffer);
  await fs.rename(tmp, file);
}
