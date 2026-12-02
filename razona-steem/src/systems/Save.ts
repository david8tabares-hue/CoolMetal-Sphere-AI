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

function idb(): Promise<KV> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('no idb'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const tx = (mode: IDBTransactionMode) => db.transaction(STORE, mode).objectStore(STORE);
      const p = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
      resolve({
        get: async k => (await p(tx('readonly').get(k))) ?? null,
        set: async (k, v) => { await p(tx('readwrite').put(v, k)); },
        del: async k => { await p(tx('readwrite').delete(k)); },
      });
    };
  });
}

function ls(): KV {
  return {
    get: async k => { try { const v = localStorage.getItem(`${DB}:${k}`); return v ? JSON.parse(v) : null; } catch { return null; } },
    set: async (k, v) => { try { localStorage.setItem(`${DB}:${k}`, JSON.stringify(v)); } catch { /* cuota o modo privado */ } },
    del: async k => { try { localStorage.removeItem(`${DB}:${k}`); } catch { /* */ } },
  };
}

export class SaveSystem {
  private kv: KV | null = null;
  lastSavedAt = 0;
  lastError = '';

  async init() {
    try { this.kv = await idb(); } catch { this.kv = ls(); }
  }

  async save(state: GameState, slot = 'main') {
    if (!this.kv) await this.init();
    state.updatedAt = Date.now();
    try {
      const prev = unwrap(await this.kv!.get(slot));
      if (prev) await this.kv!.set(`${slot}.backup`, wrap(prev));
      await this.kv!.set(slot, wrap(state));
      this.lastSavedAt = Date.now();
      this.lastError = '';
      return true;
    } catch (e) {
      this.lastError = String(e);
      return false;
    }
  }

  /** Carga la partida; si la principal está corrupta, recupera la copia de respaldo. */
  async load(slot = 'main'): Promise<{ state: GameState | null; recovered: boolean }> {
    if (!this.kv) await this.init();
    const main = unwrap(await this.kv!.get(slot));
    if (main) return { state: main, recovered: false };
    const backup = unwrap(await this.kv!.get(`${slot}.backup`));
    return { state: backup, recovered: !!backup };
  }

  async has(slot = 'main') { const r = await this.load(slot); return !!r.state; }

  /** Solo se llama tras confirmación explícita del usuario. */
  async erase(slot = 'main') { if (!this.kv) await this.init(); await this.kv!.del(slot); await this.kv!.del(`${slot}.backup`); }
}
