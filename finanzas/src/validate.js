'use strict';

const { TYPES, CATEGORIES, PAYMENT_METHODS } = require('./catalog');

class ValidationError extends Error {
  constructor(errors) {
    super(Object.values(errors).join(' '));
    this.status = 400;
    this.errors = errors;
  }
}

const MAX_AMOUNT = 1e12; // un billón: evita desbordes y errores de tipeo absurdos

function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < 1900 || y > 2200) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** Convierte un importe (número o texto "1234.56" / "1234,56") a centavos enteros. */
function toCents(value) {
  let n = value;
  if (typeof n === 'string') {
    const s = n.trim().replace(/\s/g, '');
    // Admite coma decimal: "1234,5" → 1234.5. No se admiten separadores de miles ambiguos.
    n = /^-?\d+(,\d{1,2})?$/.test(s) ? Number(s.replace(',', '.')) : Number(s);
  }
  if (typeof n !== 'number' || !Number.isFinite(n)) return NaN;
  return Math.round(n * 100);
}

/**
 * Valida y normaliza un movimiento recibido del cliente o importado del Excel.
 * Devuelve { type, amount_cents, category, description, payment_method, date }.
 */
function parseMovement(input) {
  const errors = {};
  const src = input && typeof input === 'object' ? input : {};

  const type = String(src.type ?? '').toLowerCase();
  if (!TYPES[type]) errors.type = 'El tipo debe ser "ingreso" o "egreso".';

  const amount_cents = toCents(src.amount);
  if (!Number.isInteger(amount_cents) || amount_cents <= 0) {
    errors.amount = 'La cantidad debe ser un número mayor que 0.';
  } else if (amount_cents > MAX_AMOUNT * 100) {
    errors.amount = 'La cantidad es demasiado grande.';
  }

  const category = String(src.category ?? '').trim();
  if (TYPES[type] && !CATEGORIES[type].includes(category)) {
    errors.category = `Categoría no válida para un ${TYPES[type].toLowerCase()}.`;
  }

  const description = String(src.description ?? '').trim();
  if (description.length > 200) errors.description = 'La descripción admite como máximo 200 caracteres.';

  const payment_method = String(src.payment_method ?? '').toLowerCase();
  if (!PAYMENT_METHODS[payment_method]) errors.payment_method = 'Método de pago no válido.';

  const date = String(src.date ?? '');
  if (!isValidDate(date)) errors.date = 'La fecha no es válida (formato AAAA-MM-DD).';

  if (Object.keys(errors).length) throw new ValidationError(errors);
  return { type, amount_cents, category, description, payment_method, date };
}

module.exports = { parseMovement, isValidDate, toCents, ValidationError };
