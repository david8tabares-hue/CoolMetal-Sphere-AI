// Capa de persistencia. Dos motores con la misma interfaz:
//  - PostgreSQL (recomendado en la nube: Supabase, Neon, Railway, Render…) si existe DATABASE_URL.
//  - SQLite (archivo local, incluido en Node ≥ 22.13) en caso contrario.
import fs from 'node:fs';
import path from 'node:path';

const COLS = 'id, type, cents, category, description, date, method, created_at, updated_at';

const rowToMovement = (r) => ({
  id: Number(r.id),
  type: r.type,
  cents: Number(r.cents),
  category: r.category,
  description: r.description ?? '',
  date: r.date,
  method: r.method,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/* ----------------------------------------------------------------- SQLite */

async function sqliteStore(file) {
  const { DatabaseSync } = await import('node:sqlite');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = FULL;
    CREATE TABLE IF NOT EXISTS movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('ingreso','egreso')),
      cents INTEGER NOT NULL CHECK (cents > 0),
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS movements_date_idx ON movements(date);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT OR IGNORE INTO settings(key, value) VALUES ('rev', '0');
  `);

  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const r = fn();
      db.prepare("UPDATE settings SET value = CAST(CAST(value AS INTEGER) + 1 AS TEXT) WHERE key = 'rev'").run();
      db.exec('COMMIT');
      return r;
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
  };

  const get = (id) => {
    const r = db.prepare(`SELECT ${COLS} FROM movements WHERE id = ?`).get(id);
    return r ? rowToMovement(r) : null;
  };

  return {
    engine: 'sqlite',
    location: file,
    async list() {
      return db.prepare(`SELECT ${COLS} FROM movements ORDER BY date, id`).all().map(rowToMovement);
    },
    async get(id) { return get(id); },
    async create(v) {
      const now = new Date().toISOString();
      return tx(() => {
        const r = db.prepare(
          'INSERT INTO movements(type, cents, category, description, date, method, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
        ).run(v.type, v.cents, v.category, v.description, v.date, v.method, now, now);
        return get(Number(r.lastInsertRowid));
      });
    },
    async update(id, v) {
      const now = new Date().toISOString();
      return tx(() => {
        const r = db.prepare(
          'UPDATE movements SET type=?, cents=?, category=?, description=?, date=?, method=?, updated_at=? WHERE id=?',
        ).run(v.type, v.cents, v.category, v.description, v.date, v.method, now, id);
        return r.changes ? get(id) : null;
      });
    },
    async remove(id) {
      return tx(() => db.prepare('DELETE FROM movements WHERE id = ?').run(id).changes > 0);
    },
    async getSettings() {
      return Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map((r) => [r.key, r.value]));
    },
    async setSetting(key, value) {
      tx(() => db.prepare('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value)));
    },
    async close() { db.close(); },
  };
}

/* ------------------------------------------------------------- PostgreSQL */

async function postgresStore(url) {
  const { default: pg } = await import('pg');
  const ssl = process.env.DATABASE_SSL === 'false' ? false
    : process.env.DATABASE_SSL === 'true' || /sslmode=require/.test(url) ? { rejectUnauthorized: false }
      : undefined;
  const pool = new pg.Pool({ connectionString: url.replace(/[?&]sslmode=require/, ''), ssl, max: 5 });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS movements (
      id BIGSERIAL PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('ingreso','egreso')),
      cents BIGINT NOT NULL CHECK (cents > 0),
      category TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      method TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS movements_date_idx ON movements(date);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT INTO settings(key, value) VALUES ('rev', '0') ON CONFLICT (key) DO NOTHING;
  `);

  const tx = async (fn) => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const r = await fn(c);
      await c.query("UPDATE settings SET value = (value::bigint + 1)::text WHERE key = 'rev'");
      await c.query('COMMIT');
      return r;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      c.release();
    }
  };

  return {
    engine: 'postgres',
    location: url.replace(/\/\/([^:@/]+):[^@]+@/, '//$1:***@'),
    async list() {
      const r = await pool.query(`SELECT ${COLS} FROM movements ORDER BY date, id`);
      return r.rows.map(rowToMovement);
    },
    async get(id) {
      const r = await pool.query(`SELECT ${COLS} FROM movements WHERE id = $1`, [id]);
      return r.rows[0] ? rowToMovement(r.rows[0]) : null;
    },
    async create(v) {
      const now = new Date().toISOString();
      return tx(async (c) => {
        const r = await c.query(
          `INSERT INTO movements(type, cents, category, description, date, method, created_at, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$7) RETURNING ${COLS}`,
          [v.type, v.cents, v.category, v.description, v.date, v.method, now],
        );
        return rowToMovement(r.rows[0]);
      });
    },
    async update(id, v) {
      const now = new Date().toISOString();
      return tx(async (c) => {
        const r = await c.query(
          `UPDATE movements SET type=$1, cents=$2, category=$3, description=$4, date=$5, method=$6, updated_at=$7
           WHERE id=$8 RETURNING ${COLS}`,
          [v.type, v.cents, v.category, v.description, v.date, v.method, now, id],
        );
        return r.rows[0] ? rowToMovement(r.rows[0]) : null;
      });
    },
    async remove(id) {
      return tx(async (c) => (await c.query('DELETE FROM movements WHERE id = $1', [id])).rowCount > 0);
    },
    async getSettings() {
      const r = await pool.query('SELECT key, value FROM settings');
      return Object.fromEntries(r.rows.map((x) => [x.key, x.value]));
    },
    async setSetting(key, value) {
      await tx((c) => c.query(
        'INSERT INTO settings(key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
        [key, String(value)],
      ));
    },
    async close() { await pool.end(); },
  };
}

export async function openStore({ databaseUrl = process.env.DATABASE_URL, sqliteFile } = {}) {
  if (databaseUrl) return postgresStore(databaseUrl);
  return sqliteStore(sqliteFile || process.env.SQLITE_FILE || path.resolve('data', 'finanzas.db'));
}
