'use strict';

/**
 * Importa movimientos desde un .xlsx con el formato de la hoja "Movimientos"
 * (el mismo que exporta la app). Sirve para restaurar una copia o para cargar
 * cambios hechos en Excel. Todo o nada: si una fila es inválida no se importa ninguna.
 */

const ExcelJS = require('exceljs');
const { CATEGORIES, PAYMENT_METHODS } = require('./catalog');
const { parseMovement, ValidationError } = require('./validate');

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

const HEADERS = {
  date: ['fecha'],
  type: ['tipo de movimiento', 'tipo'],
  category: ['categoria'],
  description: ['descripcion', 'motivo', 'descripcion o motivo'],
  payment: ['metodo de pago', 'metodo'],
  income: ['ingreso', 'ingresos'],
  expense: ['egreso', 'egresos', 'gasto'],
  amount: ['cantidad', 'monto', 'importe'],
};

const CATEGORY_LOOKUP = new Map(
  Object.entries(CATEGORIES).flatMap(([type, list]) => list.map((c) => [`${type}|${norm(c)}`, c])),
);
const PAYMENT_LOOKUP = new Map(Object.entries(PAYMENT_METHODS).map(([k, v]) => [norm(v), k]));

function cellValue(v) {
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v) return v.result;
    if ('richText' in v) return v.richText.map((t) => t.text).join('');
    if ('text' in v) return v.text;
  }
  return v;
}

function toIsoDate(v) {
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') {
    // Número de serie de Excel (días desde 1899-12-30).
    return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  const s = String(v ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); // dd/mm/aaaa
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s;
}

const num = (v) => {
  const x = cellValue(v);
  if (x === null || x === undefined || x === '') return 0;
  return typeof x === 'number' ? x : Number(String(x).replace(/[^\d,.-]/g, '').replace(',', '.'));
};

async function parseWorkbook(buffer) {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer);
  } catch {
    throw new ValidationError({ file: 'El archivo no es un Excel (.xlsx) válido.' });
  }
  const ws = wb.getWorksheet('Movimientos') || wb.worksheets[0];
  if (!ws) throw new ValidationError({ file: 'El archivo no tiene hojas.' });

  const col = {};
  ws.getRow(1).eachCell((cell, n) => {
    const h = norm(cellValue(cell.value));
    for (const [key, names] of Object.entries(HEADERS)) if (names.includes(h) && !col[key]) col[key] = n;
  });
  const missing = ['date', 'category'].filter((k) => !col[k]);
  if (!col.income && !col.expense && !col.amount) missing.push('income/expense');
  if (missing.length) {
    throw new ValidationError({
      file: 'No se encontraron las columnas necesarias (Fecha, Tipo de movimiento, Categoría, Descripción, Método de pago, Ingreso, Egreso).',
    });
  }

  const movements = [];
  const errors = [];
  ws.eachRow((row, n) => {
    if (n === 1) return;
    const get = (k) => (col[k] ? cellValue(row.getCell(col[k]).value) : undefined);
    if (!get('date') && !get('category') && !num(get('income')) && !num(get('expense'))) return; // fila vacía

    const income = num(get('income'));
    const expense = num(get('expense'));
    let type = norm(get('type'));
    if (!['ingreso', 'egreso'].includes(type)) type = income > 0 ? 'ingreso' : 'egreso';
    const amount = col.amount && !income && !expense ? num(get('amount')) : type === 'ingreso' ? income : expense;
    const category = CATEGORY_LOOKUP.get(`${type}|${norm(get('category'))}`) || String(get('category') ?? '');
    const payment_method = PAYMENT_LOOKUP.get(norm(get('payment'))) || (get('payment') ? norm(get('payment')) : 'otro');

    try {
      movements.push(parseMovement({
        type, amount, category, payment_method,
        description: String(get('description') ?? ''),
        date: toIsoDate(get('date')),
      }));
    } catch (e) {
      if (!(e instanceof ValidationError)) throw e;
      errors.push(`Fila ${n}: ${e.message}`);
    }
  });

  if (errors.length) {
    const err = new ValidationError({ rows: `Hay ${errors.length} fila(s) con errores; no se importó nada.` });
    err.details = errors.slice(0, 25);
    throw err;
  }
  if (!movements.length) throw new ValidationError({ file: 'La hoja no contiene movimientos.' });
  return movements;
}

module.exports = { parseWorkbook };
