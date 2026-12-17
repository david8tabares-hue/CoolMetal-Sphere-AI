// Prueba de integración: API + base de datos + archivo Excel en disco.
// Con TEST_DATABASE_URL se ejecuta también contra PostgreSQL.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { openStore } from '../server/db.js';
import { createApp } from '../server/app.js';
import { localToday, monthKey, prevMonthKey } from '../shared/finance.js';

const engines = [['sqlite', null]];
if (process.env.TEST_DATABASE_URL) engines.push(['postgres', process.env.TEST_DATABASE_URL]);

async function readExcel(file) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(file);
  // ExcelJS omite al leer los resultados en caché iguales a 0 (<v>0</v>)
  const v = (c) => (c.value && typeof c.value === 'object' && 'formula' in c.value ? (c.value.result ?? 0) : c.value);
  const ws = wb.getWorksheet('Movimientos');
  const rows = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const d = v(row.getCell(2));
    rows.push({
      id: v(row.getCell(1)), date: d.toISOString().slice(0, 10), type: v(row.getCell(3)), category: v(row.getCell(4)),
      description: v(row.getCell(5)) ?? '', method: v(row.getCell(6)), income: v(row.getCell(7)), expense: v(row.getCell(8)), balance: v(row.getCell(9)),
      balanceFormula: row.getCell(9).value?.formula,
    });
  });
  const dash = {};
  wb.getWorksheet('Dashboard').eachRow((row) => { const k = v(row.getCell(1)); if (typeof k === 'string') dash[k] = v(row.getCell(2)); });
  return { wb, rows, dash, sheets: wb.worksheets.map((w) => w.name) };
}

for (const [engine, url] of engines) {
  test(`CRUD + sincronización Excel (${engine})`, async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fin-'));
    const store = await openStore({ databaseUrl: url, sqliteFile: path.join(dir, 'db.sqlite') });
    if (engine === 'postgres') { const ms = await store.list(); for (const m of ms) await store.remove(m.id); }
    const excelFile = path.join(dir, 'finanzas.xlsx');
    const app = createApp(store, { excelFile, password: '', log: { error() {}, warn() {} } });
    await app.locals.ready;
    const server = app.listen(0);
    const base = `http://127.0.0.1:${server.address().port}`;
    t.after(async () => { server.close(); await store.close(); fs.rmSync(dir, { recursive: true, force: true }); });

    const call = async (method, p, body) => {
      const r = await fetch(base + p, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
      return { status: r.status, body: r.headers.get('content-type')?.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer()) };
    };

    const today = localToday();
    const cur = monthKey(today);
    const prev = prevMonthKey(cur);

    // Validación
    const bad = await call('POST', '/api/movements', { type: 'egreso', amount: '-3', category: 'Salario', date: 'x', method: 'y' });
    assert.equal(bad.status, 400);
    assert.ok(bad.body.fields.amount && bad.body.fields.category && bad.body.fields.date && bad.body.fields.method);

    // Alta
    const inputs = [
      { type: 'ingreso', amount: '2500', category: 'Salario', date: `${prev}-01`, method: 'transferencia', description: 'Nómina anterior' },
      { type: 'egreso', amount: '300,40', category: 'Alimentación', date: `${prev}-03`, method: 'tarjeta', description: 'Súper' },
      { type: 'ingreso', amount: '2500', category: 'Salario', date: `${cur}-01`, method: 'transferencia', description: 'Nómina' },
      { type: 'egreso', amount: '1.200,00', category: 'Entretenimiento', date: `${cur}-01`, method: 'tarjeta', description: 'Concierto & "cena" <vip>' },
      { type: 'egreso', amount: '99.99', category: 'Transporte', date: `${cur}-01`, method: 'efectivo', description: '' },
    ];
    const created = [];
    for (const i of inputs) {
      const r = await call('POST', '/api/movements', i);
      assert.equal(r.status, 201, JSON.stringify(r.body));
      assert.equal(r.body.excel.synced, true);
      created.push(r.body.movement);
    }
    assert.equal(created[3].cents, 120000);

    const check = async (expected) => {
      const { rows, dash, sheets } = await readExcel(excelFile);
      assert.deepEqual(sheets, ['Movimientos', 'Resumen mensual', 'Categorías', 'Dashboard']);
      const list = (await call('GET', '/api/movements')).body.movements;
      assert.equal(rows.length, list.length);
      let bal = 0;
      const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
      sorted.forEach((m, i) => {
        bal += m.type === 'ingreso' ? m.cents : -m.cents;
        const r = rows[i];
        assert.equal(r.id, m.id);
        assert.equal(r.date, m.date);
        assert.equal(r.type, m.type === 'ingreso' ? 'Ingreso' : 'Egreso');
        assert.equal(r.category, m.category);
        assert.equal(r.description, m.description);
        assert.equal(r.income ?? null, m.type === 'ingreso' ? m.cents / 100 : null);
        assert.equal(r.expense ?? null, m.type === 'egreso' ? m.cents / 100 : null);
        assert.equal(Math.round(r.balance * 100), bal);
        assert.ok(r.balanceFormula);
      });
      assert.equal(Math.round(dash['Ingresos totales'] * 100), expected.income);
      assert.equal(Math.round(dash['Egresos totales'] * 100), expected.expense);
      assert.equal(Math.round(dash['Balance actual'] * 100), expected.income - expected.expense);
      const zip = await JSZip.loadAsync(fs.readFileSync(excelFile));
      assert.equal(Object.keys(zip.files).filter((f) => /^xl\/charts\/chart\d+\.xml$/.test(f)).length, expected.charts ?? 4);
      return { rows, dash };
    };

    let r = await check({ income: 500000, expense: 160039 });

    // Edición: cambia cantidad y fecha → reordena y recalcula
    const upd = await call('PUT', `/api/movements/${created[1].id}`, { ...inputs[1], amount: '500', date: `${cur}-02` });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.movement.cents, 50000);
    r = await check({ income: 500000, expense: 179999 });
    assert.equal(r.rows.at(-1).id, created[1].id);

    // Resumen del servidor
    const sum = (await call('GET', `/api/summary?today=${today}`)).body;
    assert.equal(sum.dashboard.balanceCents, 320001);
    assert.equal(sum.dashboard.monthExpenseCents, 179999);
    assert.ok(sum.alerts.some((a) => /mayor gasto este mes es entretenimiento/.test(a.message)));

    // Eliminación
    const del = await call('DELETE', `/api/movements/${created[3].id}`);
    assert.equal(del.status, 200);
    assert.equal(del.body.excel.synced, true);
    await check({ income: 500000, expense: 59999 });
    assert.equal((await call('DELETE', `/api/movements/${created[3].id}`)).status, 404);
    assert.equal((await call('PUT', '/api/movements/999999', inputs[0])).status, 404);

    // Descarga = mismo contenido que la base de datos
    const dl = await call('GET', '/api/excel');
    assert.equal(dl.status, 200);
    assert.ok(dl.body.length > 5000);
    const st = (await call('GET', '/api/excel/status')).body;
    assert.equal(st.upToDate, true);
    assert.equal(st.rows, 4);

    // Ajustes de moneda
    assert.equal((await call('PUT', '/api/settings', { currency: 'EUR' })).status, 200);
    assert.equal((await call('GET', '/api/settings')).body.currency, 'EUR');

    // Borrar todo → Excel vacío sin gráficos
    for (const m of (await call('GET', '/api/movements')).body.movements) await call('DELETE', `/api/movements/${m.id}`);
    await check({ income: 0, expense: 0, charts: 0 });
  });
}

test('contraseña opcional protege la API', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fin-'));
  const store = await openStore({ sqliteFile: path.join(dir, 'db.sqlite') });
  const app = createApp(store, { excelFile: path.join(dir, 'f.xlsx'), password: 'secreta', log: { error() {}, warn() {} } });
  await app.locals.ready;
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => { server.close(); await store.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  assert.equal((await fetch(`${base}/api/movements`)).status, 401);
  assert.equal((await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"mal"}' })).status, 401);
  const ok = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"secreta"}' });
  const cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(`${base}/api/movements`, { headers: { cookie } })).status, 200);
});
