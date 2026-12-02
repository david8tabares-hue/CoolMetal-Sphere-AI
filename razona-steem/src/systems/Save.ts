/**
 * Save System — IndexedDB con respaldo en localStorage.
 *  - Cada guardado incluye una suma de verificación (FNV-1a) → validación de integridad.
 *  - Antes de sobrescribir, la última copia válida se conserva como "backup".
 *  - Nunca se borra progreso sin confirmación explícita del usuario.
 */
import type { GameState } from './GameState';

const DB = 'razona-steem';
const STORE = 'saves';

export function checksum(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export interface Envelope { data: string; sum: string; savedAt: number }

export function wrap(state: GameState): Envelope {
  const data = JSON.stringify(state);
  return { data, sum: checksum(data), savedAt: Date.now() };
}
export function unwrap(env: Envelope | null | undefined): GameState | null {
  if (!env || typeof env.data !== 'string') return null;
  if (checksum(env.data) !== env.sum) return null;
  try {
    const s = JSON.parse(env.data) as GameState;
    if (s.version !== 1 || typeof s.missions !== 'object') return null;
    return s;
  } catch { return null; }
}

interface KV { get(k: string): Promise<Envelope | null>; set(k: string, v: Envelope): Promise<void>; del(k: string): Promise<void> }

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no idb'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('blocked'));
    req.onsuccess = () => resolve(req.result);
  });
}

/**
 * IndexedDB con reconexión automática. iOS/Safari cierra la conexión cuando la página pasa a
 * segundo plano o por presión de memoria ("The database connection is closing"): en ese caso
 * se vuelve a abrir y se reintenta la operación.
 */
class IdbKV implements KV {
  private db: IDBDatabase | null = null;
  private opening: Promise<IDBDatabase> | null = null;
  private async handle(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (!this.opening) this.opening = openDb().then(db => {
      db.onclose = () => { this.db = null; };
      db.onversionchange = () => { db.close(); this.db = null; };
      this.db = db; this.opening = null; return db;
    }, e => { this.opening = null; throw e; });
    return this.opening;
  }
  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const db = await this.handle();
        return await new Promise<T>((res, rej) => {
          const tx = db.transaction(STORE, mode);
          const r = fn(tx.objectStore(STORE));
          let out: T;
          r.onsuccess = () => { out = r.result; };
          tx.oncomplete = () => res(out);
          tx.onerror = () => rej(tx.error ?? r.error);
          tx.onabort = () => rej(tx.error ?? new Error('abort'));
        });
      } catch (e) {
        // conexión cerrada o transacción inválida → reabrir y reintentar
        this.db = null;
        if (attempt === 2) throw e;
        await new Promise(r => setTimeout(r, 60 * (attempt + 1)));
      }
    }
    throw new Error('unreachable');
  }
  async get(k: string) { return ((await this.run('readonly', s => s.get(k))) as Envelope | undefined) ?? null; }
  async set(k: string, v: Envelope) { await this.run('readwrite', s => s.put(v, k)); }
  async del(k: string) { await this.run('readwrite', s => s.delete(k)); }
}

function ls(): KV {
  return {
    get: async k => { try { const v = localStorage.getItem(`${DB}:${k}`); return v ? JSON.parse(v) : null; } catch { return null; } },
    set: async (k, v) => { localStorage.setItem(`${DB}:${k}`, JSON.stringify(v)); },
    del: async k => { try { localStorage.removeItem(`${DB}:${k}`); } catch { /* */ } },
  };
}

export class SaveSystem {
  private idb: KV | null = null;
  private local = ls();
  lastSavedAt = 0;
  lastError = '';
  private chain: Promise<boolean> = Promise.resolve(true);
  private pending: GameState | null = null;

  async init() {
    try { await openDb().then(db => db.close()); this.idb = new IdbKV(); } catch { this.idb = null; }
  }

  /** Guarda en cola (nunca dos escrituras a la vez) y fusiona guardados seguidos en uno solo. */
  save(state: GameState, slot = 'main'): Promise<boolean> {
    const first = this.pending === null;
    this.pending = state;
    if (!first) return this.chain;
    this.chain = this.chain.then(() => { const st = this.pending!; this.pending = null; return this.write(st, slot); });
    return this.chain;
  }

  private async write(state: GameState, slot: string): Promise<boolean> {
    state.updatedAt = Date.now();
    const env = wrap(state);
    let ok = false;
    if (this.idb) {
      try {
        const prev = unwrap(await this.idb.get(slot));
        if (prev) await this.idb.set(`${slot}.backup`, wrap(prev));
        await this.idb.set(slot, env);
        ok = true;
      } catch (e) { this.lastError = String(e); }
    }
    // copia espejo en localStorage: respaldo si IndexedDB falla o el sistema la borra
    try { await this.local.set(slot, env); ok = true; } catch (e) { if (!ok) this.lastError = String(e); }
    if (ok) { this.lastSavedAt = Date.now(); this.lastError = ''; }
    return ok;
  }

  /** Carga la copia válida más reciente (IndexedDB o localStorage); si la principal está dañada, usa el respaldo. */
  async load(slot = 'main'): Promise<{ state: GameState | null; recovered: boolean }> {
    if (this.idb === null) await this.init();
    let a: GameState | null = null, b: GameState | null = null;
    try { a = this.idb ? unwrap(await this.idb.get(slot)) : null; } catch { a = null; }
    try { b = unwrap(await this.local.get(slot)); } catch { b = null; }
    const best = [a, b].filter(Boolean).sort((x, y) => y!.updatedAt - x!.updatedAt)[0] ?? null;
    if (best) return { state: best, recovered: false };
    let backup: GameState | null = null;
    try { backup = this.idb ? unwrap(await this.idb.get(`${slot}.backup`)) : null; } catch { backup = null; }
    return { state: backup, recovered: !!backup };
  }

  async has(slot = 'main') { const r = await this.load(slot); return !!r.state; }

  /** Solo se llama tras confirmación explícita del usuario. */
  async erase(slot = 'main') {
    try { await this.idb?.del(slot); await this.idb?.del(`${slot}.backup`); } catch { /* */ }
    await this.local.del(slot);
  }
}
