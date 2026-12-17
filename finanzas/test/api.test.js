'use strict';

/**
 * Prueba de extremo a extremo: API real + base de datos SQLite temporal +
 * archivo Excel en disco. Comprueba que crear, editar, eliminar e importar
 * actualizan los balances y que el Excel refleja exactamente los datos.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ExcelJS = require('exceljs');
const { createApp } = require('../src/server');

const TODAY = '2026-12-17';

// Con TEST_DATABASE_URL las mismas pruebas se ejecutan contra PostgreSQL.
const PG_URL = process.env.TEST_DATABASE_URL || '';

async function resetPostgres() {
  const { Client } = require('pg');
  const c = new Client({ connectionString: PG_URL });
  await c.connect();
  await c.query('DROP TABLE IF EXISTS movements, settings');
  await c.end();
}

async function startServer(extra = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fin-test-'));
  if (PG_URL) await resetPostgres();
  const { app, store } = await createApp({ dataDir, databaseUrl: PG_URL, password: '', ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (p, { method = 'GET', body, raw, headers = {} } = {}) => {
    const res = await fetch(base + p, {
      method,
      headers: raw ? { 'Content-Type': 'application/octet-stream', ...headers } : body ? { 'Content-Type': 'application/json', ...headers } : headers,
      body: raw || (body ? JSON.stringify(body) : undefined),
    });
    const type = res.headers.get('content-type') || '';
    return { status: res.status, headers: res.headers, data: type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
  const close = async () => { await new Promise((r) => server.close(r)); await store.close(); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { call, close, dataDir };
}

async function readXlsx(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  return wb;
}
const val = (cell) => (cell.value && typeof cell.value === 'object' && 'result' in cell.value ? cell.value.result : cell.value);

/** Filas de la hoja Movimientos como objetos simples. */
function movementsSheet(wb) {
  const ws = wb.getWorksheet('Movimientos');
  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    rows.push({
      id: val(row.getCell(1)),
      date: val(row.getCell(2)).toISOString().slice(0, 10),
      type: val(row.getCell(3)),
      category: val(row.getCell(4)),
      description: val(row.getCell(5)),
      payment: val(row.getCell(6)),
      income: val(row.getCell(7)),
      expense: val(row.getCell(8)),
      balance: val(row.getCell(9)),
    });
  });
  return rows;
}

const mov = (o) => ({ type: 'egreso', amount: '10', category: 'Alimentación', description: '', payment_method: 'efectivo', date: '2026-12-01', ...o });

test('crear, editar y eliminar actualizan balances y el Excel', async (t) => {
  const { call, close, dataDir } = await startServer();
  t.after(close);
  const xlsxPath = path.join(dataDir, 'finanzas.xlsx');

  assert.ok(fs.existsSync(xlsxPath), 'el Excel se crea al arrancar');

  // Crear
  const r1 = await call('/movements', { method: 'POST', body: mov({ type: 'ingreso', amount: '2500.50', category: 'Salario', description: 'Nómina', payment_method: 'transferencia', date: '2026-11-30' }) });
  assert.equal(r1.status, 201);
  assert.equal(r1.data.excel.ok, true);
  assert.equal(r1.data.excel.count, 1);
  const r2 = await call('/movements', { method: 'POST', body: mov({ amount: '120.25', description: 'Súper', payment_method: 'tarjeta', date: '2026-12-02' }) });
  const r3 = await call('/movements', { method: 'POST', body: mov({ amount: '80', category: 'Entretenimiento', description: 'Cine', date: '2026-12-05' }) });
  const r4 = await call('/movements', { method: 'POST', body: mov({ type: 'ingreso', amount: '300', category: 'Ventas', description: 'Venta', date: '2026-12-10' }) });

  let s = (await call(`/summary?today=${TODAY}`)).data;
  assert.equal(s.totals.income, 250050 + 30000);
  assert.equal(s.totals.expense, 12025 + 8000);
  assert.equal(s.totals.balance, 280050 - 20025);
  assert.equal(s.month.income, 30000);
  assert.equal(s.month.expense, 20025);

  // El archivo en disco contiene exactamente los movimientos de la base de datos.
  let rows = movementsSheet(await readXlsx(fs.readFileSync(xlsxPath)));
  assert.deepEqual(rows.map((r) => r.id), [r1.data.movement.id, r2.data.movement.id, r3.data.movement.id, r4.data.movement.id]);
  assert.deepEqual(rows[0], { id: r1.data.movement.id, date: '2026-11-30', type: 'Ingreso', category: 'Salario', description: 'Nómina', payment: 'Transferencia', income: 2500.5, expense: 0, balance: 2500.5 });
  assert.deepEqual(rows.map((r) => r.balance), [2500.5, 2380.25, 2300.25, 2600.25]);

  // Editar: el gasto del súper pasa a 1000 → cambia el balance acumulado de las filas siguientes.
  const e = await call(`/movements/${r2.data.movement.id}`, { method: 'PUT', body: mov({ amount: '1000', description: 'Súper (corregido)', payment_method: 'tarjeta', date: '2026-12-02' }) });
  assert.equal(e.status, 200);
  assert.equal(e.data.movement.amount_cents, 100000);
  s = (await call(`/summary?today=${TODAY}`)).data;
  assert.equal(s.totals.expense, 100000 + 8000);
  assert.equal(s.totals.balance, 280050 - 108000);
  rows = movementsSheet(await readXlsx(fs.readFileSync(xlsxPath)));
  assert.equal(rows[1].description, 'Súper (corregido)');
  assert.deepEqual(rows.map((r) => r.balance), [2500.5, 1500.5, 1420.5, 1720.5]);

  // Eliminar
  const d = await call(`/movements/${r3.data.movement.id}`, { method: 'DELETE' });
  assert.equal(d.status, 200);
  assert.equal(d.data.excel.count, 3);
  s = (await call(`/summary?today=${TODAY}`)).data;
  assert.equal(s.totals.expense, 100000);
  const wb = await readXlsx(fs.readFileSync(xlsxPath));
  rows = movementsSheet(wb);
  assert.equal(rows.length, 3);
  assert.ok(!rows.some((r) => r.id === r3.data.movement.id));
  assert.equal(rows.at(-1).balance, (280050 - 100000) / 100);

  // Resumen mensual y Dashboard del Excel = cálculos de la app.
  const rm = wb.getWorksheet('Resumen mensual');
  assert.equal(val(rm.getCell('A2')), 'Noviembre 2026');
  assert.equal(val(rm.getCell('B2')), 2500.5);
  assert.equal(val(rm.getCell('A3')), 'Diciembre 2026');
  assert.equal(val(rm.getCell('B3')), 300);
  assert.equal(val(rm.getCell('C3')), 1000);
  assert.equal(val(rm.getCell('D3')), -700);
  const db = wb.getWorksheet('Dashboard');
  assert.equal(val(db.getCell('A5')), s.totals.income / 100);
  assert.equal(val(db.getCell('D5')), s.totals.expense / 100);
  assert.equal(val(db.getCell('A8')), s.totals.balance / 100);
  assert.equal(val(db.getCell('D11')), s.month.expense / 100);
  assert.equal(val(db.getCell('A17')), 'Balance positivo');
  const cats = wb.getWorksheet('Categorías');
  assert.equal(val(cats.getCell('A5')), 'Alimentación');
  assert.equal(val(cats.getCell('B5')), 1000);

  // La descarga devuelve lo mismo que el archivo sincronizado.
  const dl = await call(`/excel?today=${TODAY}`);
  assert.equal(dl.status, 200);
  assert.match(dl.headers.get('content-disposition'), /finanzas-2026-12-17\.xlsx/);
  assert.deepEqual(movementsSheet(await readXlsx(dl.data)), rows);
  assert.deepEqual((await readXlsx(dl.data)).worksheets.map((w) => w.name), ['Movimientos', 'Resumen mensual', 'Categorías', 'Dashboard']);
});

test('filtros, orden y validación del historial', async (t) => {
  const { call, close } = await startServer();
  t.after(close);
  await call('/movements', { method: 'POST', body: mov({ amount: '50', description: 'Taxi aeropuerto', category: 'Transporte', date: '2026-10-01' }) });
  await call('/movements', { method: 'POST', body: mov({ amount: '5', description: 'Café', date: '2026-12-03' }) });
  await call('/movements', { method: 'POST', body: mov({ type: 'ingreso', amount: '900', category: 'Negocios', description: 'Cliente', date: '2026-12-04' }) });

  const q = async (qs) => (await call(`/movements?${qs}`)).data;
  assert.equal((await q('q=taxi')).count, 1);
  assert.equal((await q('type=ingreso')).count, 1);
  assert.equal((await q('category=Transporte')).count, 1);
  assert.equal((await q('from=2026-12-01&to=2026-12-31')).count, 2);
  assert.deepEqual((await q('sort=amount&order=desc')).movements.map((m) => m.amount_cents), [90000, 5000, 500]);
  assert.deepEqual((await q('sort=date&order=asc')).movements.map((m) => m.date), ['2026-10-01', '2026-12-03', '2026-12-04']);
  assert.equal((await q('from=2026-12-01')).totals.balance, 90000 - 500);

  const bad = await call('/movements', { method: 'POST', body: mov({ amount: '-3', category: 'Salario' }) });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.errors.amount && bad.data.errors.category);
  assert.equal((await call('/movements/9999', { method: 'PUT', body: mov() })).status, 404);
  assert.equal((await call('/movements/9999', { method: 'DELETE' })).status, 404);
});

test('importar desde el Excel exportado (añadir y reemplazar)', async (t) => {
  const { call, close } = await startServer();
  t.after(close);
  await call('/movements', { method: 'POST', body: mov({ type: 'ingreso', amount: '1000', category: 'Salario', date: '2026-12-01' }) });
  await call('/movements', { method: 'POST', body: mov({ amount: '99.99', description: 'Zapatos', category: 'Compras personales', payment_method: 'tarjeta', date: '2026-12-02' }) });
  const file = (await call(`/excel?today=${TODAY}`)).data;

  const add = await call('/import?mode=append', { method: 'POST', raw: file });
  assert.equal(add.status, 200);
  assert.equal(add.data.inserted, 2);
  assert.equal(add.data.excel.count, 4);
  let s = (await call(`/summary?today=${TODAY}`)).data;
  assert.equal(s.totals.balance, 2 * (100000 - 9999));

  const rep = await call('/import?mode=replace', { method: 'POST', raw: file });
  assert.equal(rep.data.inserted, 2);
  s = (await call(`/summary?today=${TODAY}`)).data;
  assert.equal(s.totals.count, 2);
  assert.equal(s.totals.balance, 100000 - 9999);
  const list = (await call('/movements?sort=date&order=asc')).data.movements;
  assert.deepEqual(list.map((m) => [m.category, m.payment_method, m.description]), [['Salario', 'efectivo', ''], ['Compras personales', 'tarjeta', 'Zapatos']]);

  const junk = await call('/import', { method: 'POST', raw: Buffer.from('no es excel') });
  assert.equal(junk.status, 400);
});

test('contraseña opcional (APP_PASSWORD)', async (t) => {
  const { call, close } = await startServer({ password: 'secreta' });
  t.after(close);
  assert.deepEqual((await call('/auth')).data, { required: true, authenticated: false });
  assert.equal((await call('/movements')).status, 401);
  assert.equal((await call('/excel')).status, 401);
  assert.equal((await call('/login', { method: 'POST', body: { password: 'mala' } })).status, 401);
  const ok = await call('/login', { method: 'POST', body: { password: 'secreta' } });
  assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/movements', { headers: { cookie } })).status, 200);
});

test('resumen para el widget (y WIDGET_PUBLIC)', async (t) => {
  const priv = await startServer({ password: 'secreta' });
  t.after(priv.close);
  assert.equal((await priv.call('/widget')).status, 401);

  const pub = await startServer({ password: 'secreta', widgetPublic: true });
  t.after(pub.close);
  await pub.call('/login', { method: 'POST', body: { password: 'secreta' } });
  assert.equal((await pub.call('/movements')).status, 401, 'el resto de la API sigue protegido');
  const w0 = (await pub.call(`/widget?today=${TODAY}`));
  assert.equal(w0.status, 200);
  assert.equal(w0.data.status, 'sin_datos');
});

test('el widget refleja los movimientos', async (t) => {
  const { call, close } = await startServer();
  t.after(close);
  await call('/movements', { method: 'POST', body: mov({ type: 'ingreso', amount: '1000', category: 'Salario', date: '2026-12-01' }) });
  await call('/movements', { method: 'POST', body: mov({ amount: '250', category: 'Entretenimiento', date: '2026-12-03' }) });
  const w = (await call(`/widget?today=${TODAY}`)).data;
  assert.equal(w.balance, 75000);
  assert.equal(w.month.expense, 25000);
  assert.equal(w.topCategory.name, 'Entretenimiento');
  assert.equal(w.status, 'positivo');
  assert.equal(w.months.length, 1);
  assert.ok(w.alert);
});
