import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyze, categoryBreakdown, dashboard, monthlySummary, parseAmountToCents, timeSeries,
  totals, validateMovement, withRunningBalance, weekStart,
} from '../shared/finance.js';

let id = 0;
const mv = (type, amount, category, date, method = 'efectivo', description = '') => ({
  id: ++id, type, cents: Math.round(amount * 100), category, date, method, description,
});

test('parseAmountToCents acepta formatos habituales y rechaza basura', () => {
  assert.equal(parseAmountToCents('1234,56'), 123456);
  assert.equal(parseAmountToCents('1234.56'), 123456);
  assert.equal(parseAmountToCents('1.234,56'), 123456);
  assert.equal(parseAmountToCents('1,234.56'), 123456);
  assert.equal(parseAmountToCents('1.500'), 150000);
  assert.equal(parseAmountToCents('2.000.000'), 200000000);
  assert.equal(parseAmountToCents('0,1'), 10);
  assert.equal(parseAmountToCents(' 15 '), 1500);
  assert.equal(parseAmountToCents(19.99), 1999);
  assert.ok(Number.isNaN(parseAmountToCents('12,345')) === false); // 12.345 → miles
  assert.ok(Number.isNaN(parseAmountToCents('1,2,3,4')) === false);
  assert.ok(Number.isNaN(parseAmountToCents('abc')));
  assert.ok(Number.isNaN(parseAmountToCents('-5')));
  assert.ok(Number.isNaN(parseAmountToCents('1.2345')));
});

test('validateMovement valida tipo, categoría, fecha y método', () => {
  const ok = validateMovement({ type: 'egreso', amount: '10,50', category: 'Salud', date: '2026-02-28', method: 'tarjeta', description: ' x ' });
  assert.deepEqual(ok, { ok: true, value: { type: 'egreso', cents: 1050, category: 'Salud', description: 'x', date: '2026-02-28', method: 'tarjeta' } });
  const bad = validateMovement({ type: 'ingreso', amount: '0', category: 'Salud', date: '2026-02-30', method: 'cheque' });
  assert.equal(bad.ok, false);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['amount', 'category', 'date', 'method']);
});

test('totales, balance acumulado y estados', () => {
  const movs = [
    mv('ingreso', 1000, 'Salario', '2026-01-05'),
    mv('egreso', 250.25, 'Alimentación', '2026-01-10'),
    mv('egreso', 0.1, 'Transporte', '2026-01-10'),
    mv('egreso', 0.2, 'Transporte', '2026-01-03'),
  ];
  const t = totals(movs);
  assert.equal(t.incomeCents, 100000);
  assert.equal(t.expenseCents, 25055);
  assert.equal(t.balanceCents, 74945);
  const run = withRunningBalance(movs);
  assert.deepEqual(run.map((r) => r.balanceCents), [-20, 99980, 74955, 74945]);
  assert.equal(dashboard([mv('ingreso', 5, 'Ventas', '2026-01-01'), mv('egreso', 5, 'Salud', '2026-01-01')], '2026-01-15').status, 'equilibrio');
});

test('resumen mensual rellena meses vacíos y acumula', () => {
  const movs = [mv('ingreso', 100, 'Salario', '2025-11-30'), mv('egreso', 30, 'Salud', '2026-01-02')];
  const r = monthlySummary(movs);
  assert.deepEqual(r.map((m) => m.month), ['2025-11', '2025-12', '2026-01']);
  assert.deepEqual(r.map((m) => m.cumulativeCents), [10000, 10000, 7000]);
  assert.equal(r[0].savingsRate, 1);
  assert.equal(r[2].savingsRate, null);
});

test('serie temporal con saldo inicial y semanas ISO', () => {
  assert.equal(weekStart('2026-12-17'), '2026-12-14'); // jueves → lunes
  assert.equal(weekStart('2026-12-14'), '2026-12-14');
  assert.equal(weekStart('2026-12-20'), '2026-12-14'); // domingo
  const movs = [mv('ingreso', 50, 'Ventas', '2026-12-01'), mv('egreso', 10, 'Salud', '2026-12-15'), mv('egreso', 5, 'Salud', '2026-12-21')];
  const s = timeSeries(movs, 'semana', '2026-12-14', '2026-12-27');
  assert.deepEqual(s.map((b) => b.key), ['2026-12-14', '2026-12-21']);
  assert.deepEqual(s.map((b) => b.cumulativeCents), [4000, 3500]);
  assert.equal(timeSeries(movs, 'dia', '2026-12-01', '2026-12-03').length, 3);
  assert.deepEqual(timeSeries(movs, 'anio').map((b) => b.key), ['2026']);
});

test('desglose por categoría ordenado y con porcentajes', () => {
  const movs = [mv('egreso', 30, 'Salud', '2026-01-01'), mv('egreso', 70, 'Deudas', '2026-01-02'), mv('ingreso', 9, 'Ventas', '2026-01-02')];
  const c = categoryBreakdown(movs);
  assert.deepEqual(c.map((x) => [x.category, x.cents, x.share]), [['Deudas', 7000, 0.7], ['Salud', 3000, 0.3]]);
  assert.equal(categoryBreakdown(movs, 'egreso', { includeEmpty: true }).length, 9);
});

test('análisis: positivo, 85 %, rojos, categoría top, aumento y ahorro', () => {
  const today = '2026-12-17';
  const pos = analyze([mv('ingreso', 1000, 'Salario', '2026-12-01'), mv('egreso', 850, 'Entretenimiento', '2026-12-02'), mv('egreso', 100, 'Alimentación', '2026-11-02')], { today, currency: 'USD' });
  const msg = pos.map((a) => a.message).join('\n');
  assert.match(msg, /Tu situación financiera es positiva/);
  assert.match(msg, /tus gastos representan el 95 % de tus ingresos/);
  assert.match(msg, /Tu categoría con mayor gasto este mes es entretenimiento/);
  assert.match(msg, /Estás gastando demasiado en entretenimiento/);
  assert.match(msg, /superan en un 750 %/);
  assert.match(msg, /Este mes has ahorrado/);

  const red = analyze([mv('ingreso', 100, 'Salario', '2026-12-01'), mv('egreso', 150, 'Deudas', '2026-12-02')], { today });
  assert.equal(red[0].level, 'danger');
  assert.match(red[0].message, /Estás en números rojos. Tus egresos superan tus ingresos/);

  const eq = analyze([mv('ingreso', 100, 'Salario', '2026-12-01'), mv('egreso', 100, 'Deudas', '2026-12-02')], { today });
  assert.match(eq[0].message, /punto de equilibrio/);

  const r85 = analyze([mv('ingreso', 100, 'Salario', '2026-10-01'), mv('egreso', 85, 'Salud', '2026-10-02')], { today });
  assert.ok(r85.some((a) => a.message === 'Cuidado: tus gastos representan el 85 % de tus ingresos.'));
});

test('saldo disponible excluye movimientos futuros', () => {
  const d = dashboard([mv('ingreso', 100, 'Salario', '2026-12-01'), mv('egreso', 40, 'Deudas', '2026-12-30')], '2026-12-17');
  assert.equal(d.balanceCents, 6000);
  assert.equal(d.availableCents, 10000);
  assert.equal(d.futureCount, 1);
});
