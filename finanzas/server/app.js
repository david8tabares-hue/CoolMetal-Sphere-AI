// API REST + servidor de la interfaz web.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { analyze, dashboard, localToday, validateMovement } from '../shared/finance.js';
import { buildWorkbook, writeWorkbookFile } from './excel.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CURRENCIES = ['USD', 'EUR', 'MXN', 'COP', 'ARS', 'CLP', 'PEN', 'GTQ', 'BOB', 'UYU', 'PYG', 'DOP', 'CRC', 'VES', 'BRL', 'GBP'];

export function createApp(store, {
  excelFile = process.env.EXCEL_FILE || path.resolve('data', 'finanzas.xlsx'),
  password = process.env.APP_PASSWORD || '',
  secret = process.env.SESSION_SECRET || password,
  log = console,
} = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  /* ------------------------------------------------- acceso con contraseña */
  const sign = (v) => crypto.createHmac('sha256', secret).update(v).digest('hex');
  const tokenOk = (req) => {
    if (!password) return true;
    const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith('fin_session='));
    if (!raw) return false;
    const [exp, sig] = decodeURIComponent(raw.slice(12)).split('.');
    if (!exp || !sig || Number(exp) < Date.now()) return false;
    const good = sign(exp);
    return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
  };

  app.post('/api/login', (req, res) => {
    if (!password) return res.json({ ok: true });
    const given = String(req.body?.password ?? '');
    const a = crypto.createHash('sha256').update(given).digest();
    const b = crypto.createHash('sha256').update(password).digest();
    if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'Contraseña incorrecta' });
    const exp = String(Date.now() + 30 * 24 * 3600 * 1000);
    // COOKIE_SAMESITE=None permite iniciar sesión con el widget incrustado en otro dominio (requiere HTTPS)
    const sameSite = process.env.COOKIE_SAMESITE === 'None' ? 'None' : 'Lax';
    const secure = sameSite === 'None' || req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
    res.setHeader('Set-Cookie', `fin_session=${encodeURIComponent(`${exp}.${sign(exp)}`)}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${30 * 24 * 3600}${secure}`);
    res.json({ ok: true });
  });
  app.post('/api/logout', (_req, res) => {
    res.setHeader('Set-Cookie', 'fin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
    res.json({ ok: true });
  });
  app.get('/api/session', (req, res) => res.json({ authRequired: !!password, authenticated: tokenOk(req) }));
  app.use('/api', (req, res, next) => (tokenOk(req) ? next() : res.status(401).json({ error: 'Sesión no iniciada' })));

  /* ----------------------------------------------------- sincronización Excel */
  const excel = { generatedAt: null, rows: 0, charts: 0, error: null, file: excelFile };
  let queue = Promise.resolve();
  const settingsOf = async () => {
    const s = await store.getSettings();
    return { currency: s.currency || process.env.CURRENCY || 'USD', locale: s.locale || 'es', rev: Number(s.rev || 0) };
  };
  // Las regeneraciones se encolan: nunca se escriben dos archivos a la vez y el
  // último siempre refleja el estado final de la base de datos.
  const regenerate = () => {
    queue = queue.then(async () => {
      try {
        const [movs, s] = await Promise.all([store.list(), settingsOf()]);
        const { buffer, meta } = await buildWorkbook(movs, { currency: s.currency, locale: s.locale, today: localToday() });
        await writeWorkbookFile(excelFile, buffer);
        Object.assign(excel, meta, { error: null, rev: s.rev });
        return buffer;
      } catch (e) {
        excel.error = e.message;
        log.error('[excel] error al generar:', e);
        throw e;
      }
    });
    return queue;
  };
  app.locals.regenerate = regenerate;
  app.locals.ready = regenerate().catch(() => {});

  /* ---------------------------------------------------------------- rutas */
  const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
  const idParam = (req) => {
    const id = Number(req.params.id);
    return Number.isInteger(id) && id > 0 ? id : null;
  };
  const afterWrite = async () => {
    try { await regenerate(); return { synced: true, generatedAt: excel.generatedAt }; } catch (e) { return { synced: false, error: e.message }; }
  };

  app.get('/api/health', wrap(async (_req, res) => {
    await store.getSettings();
    res.json({ ok: true, engine: store.engine });
  }));

  app.get('/api/movements', wrap(async (_req, res) => {
    const [movements, s] = await Promise.all([store.list(), settingsOf()]);
    res.json({ movements, rev: s.rev });
  }));

  app.get('/api/rev', wrap(async (_req, res) => res.json({ rev: (await settingsOf()).rev })));

  app.post('/api/movements', wrap(async (req, res) => {
    const v = validateMovement(req.body);
    if (!v.ok) return res.status(400).json({ error: 'Datos no válidos', fields: v.errors });
    const movement = await store.create(v.value);
    res.status(201).json({ movement, excel: await afterWrite() });
  }));

  app.put('/api/movements/:id', wrap(async (req, res) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ error: 'ID no válido' });
    const v = validateMovement(req.body);
    if (!v.ok) return res.status(400).json({ error: 'Datos no válidos', fields: v.errors });
    const movement = await store.update(id, v.value);
    if (!movement) return res.status(404).json({ error: 'Movimiento no encontrado' });
    res.json({ movement, excel: await afterWrite() });
  }));

  app.delete('/api/movements/:id', wrap(async (req, res) => {
    const id = idParam(req);
    if (!id) return res.status(400).json({ error: 'ID no válido' });
    if (!(await store.remove(id))) return res.status(404).json({ error: 'Movimiento no encontrado' });
    res.json({ ok: true, excel: await afterWrite() });
  }));

  app.get('/api/summary', wrap(async (req, res) => {
    const today = /^\d{4}-\d{2}-\d{2}$/.test(req.query.today) ? req.query.today : localToday();
    const [movs, s] = await Promise.all([store.list(), settingsOf()]);
    res.json({ dashboard: dashboard(movs, today), alerts: analyze(movs, { today, currency: s.currency, locale: s.locale }) });
  }));

  app.get('/api/settings', wrap(async (_req, res) => {
    const s = await settingsOf();
    res.json({ currency: s.currency, locale: s.locale, currencies: CURRENCIES, engine: store.engine });
  }));

  app.put('/api/settings', wrap(async (req, res) => {
    const currency = String(req.body?.currency || '').toUpperCase();
    if (!CURRENCIES.includes(currency)) return res.status(400).json({ error: 'Moneda no válida' });
    await store.setSetting('currency', currency);
    res.json({ currency, excel: await afterWrite() });
  }));

  app.get('/api/excel/status', wrap(async (_req, res) => {
    const s = await settingsOf();
    res.json({ ...excel, file: path.basename(excelFile), upToDate: excel.rev === s.rev && !excel.error });
  }));

  // Descarga: se regenera desde la base de datos en el momento, por lo que el
  // archivo siempre coincide exactamente con lo que muestra la aplicación.
  app.get('/api/excel', wrap(async (_req, res) => {
    const buffer = await regenerate();
    const name = `finanzas_${localToday()}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  }));

  /* ------------------------------------------------------- archivos estáticos */
  app.use('/shared', express.static(path.join(ROOT, 'shared')));
  app.use('/vendor', express.static(path.join(ROOT, 'node_modules', 'chart.js', 'dist')));
  app.use(express.static(path.join(ROOT, 'public')));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(ROOT, 'public', 'index.html'));
  });

  app.use((err, _req, res, _next) => {
    log.error('[api]', err);
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON no válido' });
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  if (!fs.existsSync(path.join(ROOT, 'node_modules', 'chart.js'))) log.warn('Falta chart.js: ejecuta npm install');
  return app;
}
