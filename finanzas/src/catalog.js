'use strict';

// Catálogo único compartido por el servidor, el Excel y el navegador (/api/catalog).
const TYPES = {
  ingreso: 'Ingreso',
  egreso: 'Egreso',
};

const CATEGORIES = {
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

const PAYMENT_METHODS = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
  otro: 'Otro',
};

// Monedas admitidas: código ISO → símbolo usado en el formato de número de Excel.
const CURRENCIES = {
  USD: '$',
  EUR: '€',
  COP: '$',
  MXN: '$',
  ARS: '$',
  CLP: '$',
  PEN: 'S/',
  GBP: '£',
};

// Configuración regional con la que se formatea cada moneda en mensajes y en la app.
const CURRENCY_LOCALES = {
  USD: 'en-US', EUR: 'es-ES', COP: 'es-CO', MXN: 'es-MX', ARS: 'es-AR', CLP: 'es-CL', PEN: 'es-PE', GBP: 'en-GB',
};

/** Formateador de centavos → texto de moneda ("$1,234.50", "1.234,50 €"...). */
function moneyFormatter(currency) {
  const nf = new Intl.NumberFormat(CURRENCY_LOCALES[currency] || 'es', { style: 'currency', currency });
  return (cents) => nf.format(cents / 100);
}

const DEFAULT_SETTINGS = {
  currency: process.env.CURRENCY && CURRENCIES[process.env.CURRENCY] ? process.env.CURRENCY : 'USD',
};

module.exports = { TYPES, CATEGORIES, PAYMENT_METHODS, CURRENCIES, CURRENCY_LOCALES, moneyFormatter, DEFAULT_SETTINGS };
