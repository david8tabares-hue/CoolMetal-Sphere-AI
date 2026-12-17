'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');

const catalog = require('./catalog');
const { createStore } = require('./db');
const { parseMovement, isValidDate, ValidationError } = require('./validate');
const analysis = require('./analysis');
const { buildWorkbook, ExcelSync } = require('./excel');
const { parseWorkbook } = require('./importer');

const config = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  dataDir: path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data')),
  databaseUrl: process.env.DATABASE_URL || '',
  password: process.env.APP_PASSWORD || '',
  // El widget del iPhone no puede iniciar sesión. Con WIDGET_PUBLIC=true, /api/widget
  // responde sin contraseña (solo el resumen; el resto de la API sigue protegido).
  widgetPublic: /^(1|true|yes|si|sí)$/i.test(process.env.WIDGET_PUBLIC || ''),
  sessionSecret: process.env.SESSION_SECRET || '',
};

/** Fecha local del servidor (según TZ) en AAAA-MM-DD. */
function serverToday() {
  const d = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.TZ || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  return parts; // en-CA ya da AAAA-MM-DD
}

// ─────────────────────────── Autenticación opcional ───────────────────────────
// Si APP_PASSWORD está definida, la API exige iniciar sesión (cookie firmada).
// Imprescindible si publicas la app en internet para usarla desde varios dispositivos.
function createAuth({ password, sessionSecret }) {
  const enabled = Boolean(password);
  const secret = sessionSecret || crypto.createHash('sha256').update(`fin:${password}`).digest('hex');
  const token = crypto.createHmac('sha256', secret).update('control-financiero-session-v1').digest('base64url');
  const COOKIE = 'fin_session';

  const readCookie = (req) => {
    const raw = req.headers.cookie || '';
    for (const part of raw.split(';')) {
      const [k, ...v] = part.trim().split('=');
      if (k === COOKIE) return decodeURIComponent(v.join('='));
    }
    return '';
  };
  const safeEqual = (a, b) => {
    const A = Buffer.from(String(a));
    const B = Buffer.from(String(b));
    return A.length === B.length && crypto.timingSafeEqual(A, B);
  };
  const isAuthed = (req) => !enabled || safeEqual(readCookie(req), token);

  const failures = new Map(); // ip → { count, until }
  return {
    enabled,
    isAuthed,
    require(req, res, next) {
      if (isAuthed(req)) return next();
      res.status(401).json({ error: 'Debes iniciar sesión.' });
    },
    login(req, res) {
      if (!enabled) return res.json({ ok: true });
      const ip = req.ip;
      const f = failures.get(ip);
      if (f && f.until > Date.now()) {
        return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
      }
      if (!safeEqual(req.body?.password ?? '', password)) {
        const count = (f?.count || 0) + 1;
        failures.set(ip, { count, until: count >= 5 ? Date.now() + 60_000 : 0 });
        return res.status(401).json({ error: 'Contraseña incorrecta.' });
      }
      failures.delete(ip);
      const secure = req.secure ? '; Secure' : '';
      res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}${secure}`);
      res.json({ ok: true });
    },
    logout(req, res) {
      res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
      res.json({ ok: true });
    },
  };
}

// ─────────────────────────────── Aplicación ───────────────────────────────
async function createApp(options = {}) {
  const cfg = { ...config, ...options };
  const store = options.store || createStore(cfg);
  await store.init();
  const excel = new ExcelSync({ store, dataDir: cfg.dataDir, todayFn: serverToday });
  await excel.sync(); // el archivo refleja la base de datos desde el arranque
  const auth = createAuth(cfg);

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'");
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const parseId = (req) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new ValidationError({ id: 'ID no válido.' });
    return id;
  };
  const todayOf = (req) => (isValidDate(req.query.today) ? req.query.today : serverToday());

  api.get('/health', (req, res) => res.json({ ok: true, engine: store.engine }));
  api.get('/auth', (req, res) => res.json({ required: auth.enabled, authenticated: auth.isAuthed(req) }));
  api.post('/login', auth.login);
  api.post('/logout', auth.logout);

  // Resumen compacto para el widget de la pantalla de inicio.
  api.get('/widget', (req, res, next) => (cfg.widgetPublic ? next() : auth.require(req, res, next)), wrap(async (req, res) => {
    const [all, settings] = await Promise.all([store.list(), store.getSettings()]);
    const today = todayOf(req);
    const s = analysis.summarize(all, today, catalog.moneyFormatter(settings.currency));
    const top = s.monthCategories[0];
    const pick = (lvl) => s.alerts.find((a) => a.level === lvl);
    const alert = pick('critical') || pick('warning') || pick('good') || pick('info');
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      currency: settings.currency,
      locale: catalog.CURRENCY_LOCALES[settings.currency],
      today,
      status: s.totals.status,
      balance: s.totals.balance,
      income: s.totals.income,
      expense: s.totals.expense,
      expenseRatio: s.totals.expenseRatio,
      count: s.totals.count,
      month: {
        key: s.month.key, label: s.month.label, income: s.month.income, expense: s.month.expense,
        balance: s.month.balance, savings: s.month.savings, savingsRate: s.month.savingsRate, expenseRatio: s.month.expenseRatio,
      },
      previousMonthExpense: s.previousMonth.expense,
      topCategory: top ? { name: top.category, total: top.total, share: top.share } : null,
      categories: s.monthCategories.slice(0, 5).map((c) => ({ name: c.category, total: c.total, share: c.share })),
      months: s.monthly.slice(-6).map((m) => ({ key: m.period, income: m.income, expense: m.expense, balance: m.balance })),
      alert: alert ? { level: alert.level, title: alert.title, message: alert.message } : null,
    });
  }));

  api.use(auth.require);

  api.get('/catalog', (req, res) => res.json({
    types: catalog.TYPES,
    categories: catalog.CATEGORIES,
    paymentMethods: catalog.PAYMENT_METHODS,
    currencies: Object.keys(catalog.CURRENCIES),
    currencyLocales: catalog.CURRENCY_LOCALES,
    engine: store.engine,
  }));

  api.get('/settings', wrap(async (req, res) => res.json(await store.getSettings())));
  api.put('/settings', wrap(async (req, res) => {
    const { currency } = req.body || {};
    if (!catalog.CURRENCIES[currency]) throw new ValidationError({ currency: 'Moneda no admitida.' });
    await store.setSetting('currency', currency);
    const excelStatus = await excel.sync();
    res.json({ settings: await store.getSettings(), excel: excelStatus });
  }));

  // Historial con filtros: q (texto), type, category, from, to, sort (date|amount), order (asc|desc)
  api.get('/movements', wrap(async (req, res) => {
    const { q = '', type = '', category = '', from = '', to = '', sort = 'date', order = 'desc' } = req.query;
    const needle = String(q).trim().toLowerCase();
    let list = await store.list();
    list = list.filter((m) => (!type || m.type === type)
      && (!category || m.category === category)
      && (!isValidDate(from) || m.date >= from)
      && (!isValidDate(to) || m.date <= to)
      && (!needle || m.description.toLowerCase().includes(needle) || m.category.toLowerCase().includes(needle)));
    const dir = order === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      const primary = sort === 'amount' ? a.amount_cents - b.amount_cents : a.date.localeCompare(b.date);
      return (primary || a.id - b.id) * dir;
    });
    res.json({ movements: list, totals: analysis.sumBy(list), count: list.length });
  }));

  api.get('/movements/:id', wrap(async (req, res) => {
    const m = await store.get(parseId(req));
    if (!m) return res.status(404).json({ error: 'Movimiento no encontrado.' });
    res.json(m);
  }));

  api.post('/movements', wrap(async (req, res) => {
    const movement = await store.insert(parseMovement(req.body));
    res.status(201).json({ movement, excel: await excel.sync() });
  }));

  api.put('/movements/:id', wrap(async (req, res) => {
    const movement = await store.update(parseId(req), parseMovement(req.body));
    if (!movement) return res.status(404).json({ error: 'Movimiento no encontrado.' });
    res.json({ movement, excel: await excel.sync() });
  }));

  api.delete('/movements/:id', wrap(async (req, res) => {
    const ok = await store.remove(parseId(req));
    if (!ok) return res.status(404).json({ error: 'Movimiento no encontrado.' });
    res.json({ ok: true, excel: await excel.sync() });
  }));

  // Dashboard y análisis. granularity: day|week|month|year; from/to acotan los gráficos.
  api.get('/summary', wrap(async (req, res) => {
    const [all, settings] = await Promise.all([store.list(), store.getSettings()]);
    const today = todayOf(req);
    const fmt = catalog.moneyFormatter(settings.currency);
    const summary = analysis.summarize(all, today, fmt);
    const granularity = ['day', 'week', 'month', 'year'].includes(req.query.granularity) ? req.query.granularity : 'month';
    const { from, to } = req.query;
    const ranged = all.filter((m) => (!isValidDate(from) || m.date >= from) && (!isValidDate(to) || m.date <= to));
    res.json({
      ...summary,
      currency: settings.currency,
      period: {
        granularity,
        from: isValidDate(from) ? from : null,
        to: isValidDate(to) ? to : null,
        totals: analysis.sumBy(ranged),
        series: analysis.series(ranged, granularity),
        monthly: analysis.series(ranged, 'month'),
        categories: analysis.byCategory(ranged, 'egreso'),
        incomeCategories: analysis.byCategory(ranged, 'ingreso'),
      },
      excel: excel.status,
    });
  }));

  // Excel: descarga generada al momento desde la base de datos.
  api.get('/excel', wrap(async (req, res) => {
    const [movements, settings] = await Promise.all([store.list(), store.getSettings()]);
    const today = todayOf(req);
    const buffer = await buildWorkbook(movements, { currency: settings.currency, today });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="finanzas-${today}.xlsx"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  }));

  api.get('/excel/status', (req, res) => res.json(excel.status));

  // Importar desde Excel: cuerpo binario (.xlsx). mode=append (añadir) | replace (sustituir todo).
  api.post('/import',
    express.raw({ type: () => true, limit: '10mb' }),
    wrap(async (req, res) => {
      if (!req.body?.length) throw new ValidationError({ file: 'No se recibió ningún archivo.' });
      const rows = await parseWorkbook(req.body);
      const replace = req.query.mode === 'replace';
      const inserted = await store.insertMany(rows, { replace });
      res.json({ inserted, replaced: replace, excel: await excel.sync() });
    }));

  app.use('/api', api);
  // Chart.js se sirve desde node_modules (sin CDN: funciona sin internet).
  const chartJs = path.join(path.dirname(require.resolve('chart.js')), 'chart.umd.min.js');
  app.get('/vendor/chart.umd.min.js', (req, res) => res.sendFile(chartJs));
  app.use(express.static(path.join(__dirname, '..', 'public'), { index: 'index.html', maxAge: 0 }));

  // Errores → JSON legible.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof ValidationError) {
      return res.status(400).json({ error: err.message, errors: err.errors, details: err.details });
    }
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'El archivo es demasiado grande.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON no válido.' });
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  });

  return { app, store, excel, config: cfg };
}

if (require.main === module) {
  createApp().then(({ app, store, config: cfg }) => {
    const server = app.listen(cfg.port, cfg.host, () => {
      console.log(`Control financiero en http://localhost:${cfg.port}`);
      console.log(`Base de datos: ${store.engine === 'postgres' ? 'PostgreSQL (DATABASE_URL)' : path.join(cfg.dataDir, 'finanzas.db')}`);
      console.log(`Excel sincronizado: ${path.join(cfg.dataDir, 'finanzas.xlsx')}`);
      if (!cfg.password) console.log('Aviso: sin APP_PASSWORD la app no pide contraseña (úsala solo en tu red).');
    });
    const shutdown = () => server.close(() => store.close().finally(() => process.exit(0)));
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  }).catch((e) => {
    console.error('No se pudo iniciar la aplicación:', e);
    process.exit(1);
  });
}

module.exports = { createApp, createAuth };
