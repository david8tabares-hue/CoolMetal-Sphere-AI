'use strict';

/**
 * Capa de datos con dos motores intercambiables y la misma interfaz:
 *  - PostgreSQL (si existe DATABASE_URL): base de datos en la nube, accesible
 *    desde varios dispositivos (Neon, Supabase, Railway, Render...).
 *  - SQLite (por defecto): archivo local data/finanzas.db, sin instalar nada.
 * En ambos casos los datos persisten al cerrar la aplicación.
 */

const fs = require('node:fs');
const path = require('node:path');
const { DEFAULT_SETTINGS } = require('./catalog');

const COLUMNS = ['type', 'amount_cents', 'category', 'description', 'payment_method', 'date'];

function normalizeRow(r) {
  if (!r) return null;
  return {
    id: Number(r.id),
    type: r.type,
    amount_cents: Number(r.amount_cents),
    category: r.category,
    description: r.description,
    payment_method: r.payment_method,
    date: r.date,
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

// ───────────────────────────── SQLite ─────────────────────────────
class SqliteStore {
  constructor(file) {
    this.file = file;
    this.engine = 'sqlite';
  }

  async init() {
    const { DatabaseSync } = require('node:sqlite');
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    this.db = new DatabaseSync(this.file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS movements (
        id             INTEGER PRIMARY KEY AUTOINCREMENT,
        type           TEXT    NOT NULL CHECK (type IN ('ingreso','egreso')),
        amount_cents   INTEGER NOT NULL CHECK (amount_cents > 0),
        category       TEXT    NOT NULL,
        description    TEXT    NOT NULL DEFAULT '',
        payment_method TEXT    NOT NULL,
        date           TEXT    NOT NULL,
        created_at     TEXT    NOT NULL,
        updated_at     TEXT    NOT NULL
      );
      CREATE INDEX IF NOT EXISTS movements_date ON movements(date);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
  }

  async list() {
    return this.db.prepare('SELECT * FROM movements ORDER BY date, id').all().map(normalizeRow);
  }

  async get(id) {
    return normalizeRow(this.db.prepare('SELECT * FROM movements WHERE id = ?').get(id));
  }

  _insert(m, now) {
    const r = this.db
      .prepare(`INSERT INTO movements (${COLUMNS.join(',')}, created_at, updated_at)
                VALUES (?,?,?,?,?,?,?,?) RETURNING *`)
      .get(...COLUMNS.map((c) => m[c]), now, now);
    return normalizeRow(r);
  }

  async insert(m) {
    return this._insert(m, new Date().toISOString());
  }

  async update(id, m) {
    const r = this.db
      .prepare(`UPDATE movements SET ${COLUMNS.map((c) => `${c} = ?`).join(', ')}, updated_at = ?
                WHERE id = ? RETURNING *`)
      .get(...COLUMNS.map((c) => m[c]), new Date().toISOString(), id);
    return normalizeRow(r);
  }

  async remove(id) {
    return this.db.prepare('DELETE FROM movements WHERE id = ?').run(id).changes > 0;
  }

  /** Inserta varios movimientos en una sola transacción (todo o nada). */
  async insertMany(rows, { replace = false } = {}) {
    const now = new Date().toISOString();
    this.db.exec('BEGIN');
    try {
      if (replace) this.db.exec("DELETE FROM movements; DELETE FROM sqlite_sequence WHERE name = 'movements';");
      for (const m of rows) this._insert(m, now);
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
    return rows.length;
  }

  async getSettings() {
    const rows = this.db.prepare('SELECT key, value FROM settings').all();
    return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  async setSetting(key, value) {
    this.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
      .run(key, value);
  }

  async close() {
    this.db?.close();
  }
}

// ──────────────────────────── PostgreSQL ────────────────────────────
class PostgresStore {
  constructor(connectionString) {
    this.connectionString = connectionString;
    this.engine = 'postgres';
  }

  async init() {
    const { Pool } = require('pg');
    this.pool = new Pool({ connectionString: this.connectionString, max: 5 });
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS movements (
        id             BIGSERIAL PRIMARY KEY,
        type           TEXT    NOT NULL CHECK (type IN ('ingreso','egreso')),
        amount_cents   BIGINT  NOT NULL CHECK (amount_cents > 0),
        category       TEXT    NOT NULL,
        description    TEXT    NOT NULL DEFAULT '',
        payment_method TEXT    NOT NULL,
        date           DATE    NOT NULL,
        created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS movements_date ON movements(date);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
  }

  static SELECT = `SELECT id, type, amount_cents, category, description, payment_method,
                          to_char(date, 'YYYY-MM-DD') AS date,
                          to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_at,
                          to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS updated_at
                   FROM movements`;

  async list() {
    const { rows } = await this.pool.query(`${PostgresStore.SELECT} ORDER BY date, id`);
    return rows.map(normalizeRow);
  }

  async get(id) {
    const { rows } = await this.pool.query(`${PostgresStore.SELECT} WHERE id = $1`, [id]);
    return normalizeRow(rows[0]);
  }

  async _insert(client, m) {
    const { rows } = await client.query(
      `INSERT INTO movements (${COLUMNS.join(',')}) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      COLUMNS.map((c) => m[c]),
    );
    return rows[0].id;
  }

  async insert(m) {
    const id = await this._insert(this.pool, m);
    return this.get(id);
  }

  async update(id, m) {
    const sets = COLUMNS.map((c, i) => `${c} = $${i + 1}`).join(', ');
    const { rowCount } = await this.pool.query(
      `UPDATE movements SET ${sets}, updated_at = now() WHERE id = $${COLUMNS.length + 1}`,
      [...COLUMNS.map((c) => m[c]), id],
    );
    return rowCount ? this.get(id) : null;
  }

  async remove(id) {
    const { rowCount } = await this.pool.query('DELETE FROM movements WHERE id = $1', [id]);
    return rowCount > 0;
  }

  async insertMany(rows, { replace = false } = {}) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      if (replace) await client.query('TRUNCATE movements RESTART IDENTITY');
      for (const m of rows) await this._insert(client, m);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    return rows.length;
  }

  async getSettings() {
    const { rows } = await this.pool.query('SELECT key, value FROM settings');
    return { ...DEFAULT_SETTINGS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  }

  async setSetting(key, value) {
    await this.pool.query(
      'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value',
      [key, value],
    );
  }

  async close() {
    await this.pool?.end();
  }
}

function createStore({ databaseUrl, dataDir }) {
  if (databaseUrl) return new PostgresStore(databaseUrl);
  return new SqliteStore(path.join(dataDir, 'finanzas.db'));
}

module.exports = { createStore, SqliteStore, PostgresStore };
