'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const a = require('../src/analysis');

let nextId = 1;
const mv = (date, type, amount, category = type === 'ingreso' ? 'Salario' : 'Alimentación') =>
  ({ id: nextId++, date, type, amount_cents: Math.round(amount * 100), category, description: '', payment_method: 'efectivo' });
const levels = (s) => s.alerts.map((x) => `${x.level}:${x.title}`);

test('sumas exactas en centavos (sin errores de coma flotante)', () => {
  const s = a.sumBy([mv('2026-01-01', 'ingreso', 0.1), mv('2026-01-02', 'ingreso', 0.2), mv('2026-01-03', 'egreso', 0.3)]);
  assert.deepEqual(s, { income: 30, expense: 30, balance: 0 });
});

test('balance positivo, porcentaje de gastos y ahorro', () => {
  const s = a.summarize([
    mv('2026-12-01', 'ingreso', 1000),
    mv('2026-12-02', 'egreso', 250),
    mv('2026-12-03', 'egreso', 100, 'Transporte'),
  ], '2026-12-17');
  assert.equal(s.totals.income, 100000);
  assert.equal(s.totals.expense, 35000);
  assert.equal(s.totals.balance, 65000);
  assert.equal(s.totals.available, 65000);
  assert.equal(s.totals.expenseRatio, 35);
  assert.equal(s.totals.status, 'positivo');
  assert.equal(s.month.savings, 65000);
  assert.equal(s.month.savingsRate, 65);
  assert.match(s.alerts[0].message, /Tu situación financiera es positiva/);
  assert.ok(levels(s).includes('good:Estás ahorrando'));
  assert.match(s.alerts.find((x) => x.title === 'Mayor gasto del mes').message, /alimentación/);
});

test('punto de equilibrio', () => {
  const s = a.summarize([mv('2026-12-01', 'ingreso', 500), mv('2026-12-02', 'egreso', 500)], '2026-12-17');
  assert.equal(s.totals.status, 'equilibrio');
  assert.equal(s.alerts[0].title, 'Punto de equilibrio');
});

test('números rojos', () => {
  const s = a.summarize([mv('2026-12-01', 'ingreso', 500), mv('2026-12-02', 'egreso', 800)], '2026-12-17');
  assert.equal(s.totals.status, 'negativo');
  assert.equal(s.totals.balance, -30000);
  assert.match(s.alerts[0].message, /Estás en números rojos/);
  assert.equal(s.month.savings, 0);
});

test('alerta "Cuidado" cuando los gastos llegan al 85 % de los ingresos', () => {
  const s = a.summarize([mv('2026-12-01', 'ingreso', 1000), mv('2026-12-02', 'egreso', 850)], '2026-12-17');
  assert.ok(s.alerts.some((x) => x.message === 'Cuidado: tus gastos representan el 85% de tus ingresos.'));
});

test('detecta la categoría con gasto excesivo y el aumento respecto al mes anterior', () => {
  const s = a.summarize([
    mv('2026-11-01', 'ingreso', 2000), mv('2026-11-05', 'egreso', 300),
    mv('2026-12-01', 'ingreso', 2000),
    mv('2026-12-03', 'egreso', 900, 'Entretenimiento'),
    mv('2026-12-04', 'egreso', 100, 'Transporte'),
  ], '2026-12-17');
  const titles = s.alerts.map((x) => x.title);
  assert.ok(titles.includes('Gasto alto en Entretenimiento'));
  assert.ok(!titles.includes('Gasto alto en Transporte'));
  const up = s.alerts.find((x) => x.title === 'Tus gastos aumentaron');
  assert.ok(up, 'debe avisar del aumento');
  assert.match(up.message, /233% más/); // 1000 frente a 300
  assert.match(s.alerts.find((x) => x.title === 'Mayor gasto del mes').message, /entretenimiento/);
});

test('cambio de año: diciembre es el mes anterior a enero', () => {
  assert.equal(a.previousMonthKey('2027-01'), '2026-12');
  const s = a.summarize([mv('2026-12-10', 'egreso', 100), mv('2027-01-02', 'egreso', 200)], '2027-01-05');
  assert.equal(s.previousMonth.expense, 10000);
  assert.equal(s.month.expense, 20000);
});

test('series por día, semana, mes y año con balance acumulado', () => {
  const list = [
    mv('2026-12-14', 'ingreso', 100), // lunes
    mv('2026-12-20', 'egreso', 30), // domingo, misma semana
    mv('2026-12-21', 'egreso', 20), // lunes siguiente
    mv('2027-01-01', 'ingreso', 50),
  ];
  assert.deepEqual(a.series(list, 'week').map((r) => [r.period, r.balance, r.cumulative]),
    [['2026-12-14', 7000, 7000], ['2026-12-21', -2000, 5000], ['2026-12-28', 5000, 10000]]);
  assert.deepEqual(a.series(list, 'month').map((r) => r.period), ['2026-12', '2027-01']);
  assert.deepEqual(a.series(list, 'year').map((r) => [r.period, r.cumulative]), [['2026', 5000], ['2027', 10000]]);
  assert.equal(a.series(list, 'day').length, 4);
});

test('sin movimientos', () => {
  const s = a.summarize([], '2026-12-17');
  assert.equal(s.totals.status, 'sin_datos');
  assert.equal(s.totals.expenseRatio, null);
  assert.equal(s.alerts.length, 1);
});
