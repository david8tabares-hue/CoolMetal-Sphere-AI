'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseMovement, ValidationError } = require('../src/validate');

const ok = { type: 'egreso', amount: '12,5', category: 'Salud', description: ' Farmacia ', payment_method: 'tarjeta', date: '2026-02-28' };

test('normaliza un movimiento válido', () => {
  assert.deepEqual(parseMovement(ok), {
    type: 'egreso', amount_cents: 1250, category: 'Salud', description: 'Farmacia', payment_method: 'tarjeta', date: '2026-02-28',
  });
  assert.equal(parseMovement({ ...ok, amount: 19.99 }).amount_cents, 1999);
});

test('rechaza datos inválidos', () => {
  const bad = (patch, field) => assert.throws(() => parseMovement({ ...ok, ...patch }),
    (e) => e instanceof ValidationError && field in e.errors);
  bad({ amount: '0' }, 'amount');
  bad({ amount: '-5' }, 'amount');
  bad({ amount: 'abc' }, 'amount');
  bad({ type: 'otro' }, 'type');
  bad({ category: 'Salario' }, 'category'); // categoría de ingreso en un egreso
  bad({ payment_method: 'bitcoin' }, 'payment_method');
  bad({ date: '2026-02-30' }, 'date');
  bad({ description: 'x'.repeat(201) }, 'description');
});
