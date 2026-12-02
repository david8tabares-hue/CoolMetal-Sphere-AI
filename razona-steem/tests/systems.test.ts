import { describe, expect, it } from 'vitest';
import { CollisionWorld, pointInPolygon } from '../src/world/Collision';
import { PERIMETER_PX, toWorld, BUILDINGS, DOMES, SPAWN_PX, SECTORS, m } from '../src/world/CampusLayout';
import { checksum, unwrap, wrap } from '../src/systems/Save';
import { newGameState } from '../src/systems/GameState';
import { newSkillModel, pickEquivalent, pickNext, recordFirstAttempt } from '../src/systems/Adaptive';
import type { Question } from '../src/systems/types';

function campusWorld() {
  const w = new CollisionWorld();
  w.setPerimeter(PERIMETER_PX.map(([x, y]) => toWorld(x, y)));
  for (const b of BUILDINGS) { const c = toWorld(b.cx, b.cy); w.add({ type: 'box', x: c.x, z: c.z, hw: m(b.w) / 2, hd: m(b.h) / 2, rot: ((b.rot ?? 0) * Math.PI) / 180 }); }
  for (const d of DOMES) { const c = toWorld(d.cx, d.cy); w.add({ type: 'circle', x: c.x, z: c.z, r: m(d.r) }); }
  return w;
}

describe('Colisiones y límites del mapa', () => {
  const w = campusWorld();
  it('el punto de aparición está dentro del perímetro y libre', () => {
    const s = toWorld(SPAWN_PX.x, SPAWN_PX.y);
    expect(w.insidePerimeter(s.x, s.z)).toBe(true);
    expect(w.isFree(s.x, s.z, 0.4)).toBe(true);
  });
  it('el jugador nunca sale del perímetro aunque intente atravesarlo a gran velocidad', () => {
    const poly = w.perimeter;
    for (let i = 0; i < 400; i++) {
      const x = (Math.random() - 0.5) * 300, z = (Math.random() - 0.5) * 300;
      const r = w.resolve(x, z, 0.4);
      expect(pointInPolygon(r.x, r.z, poly)).toBe(true);
    }
  });
  it('no se puede atravesar un edificio', () => {
    const b = BUILDINGS.find(x => x.id === 'archive')!; const c = toWorld(b.cx, b.cy);
    const r = w.resolve(c.x, c.z, 0.4);
    expect(w.isFree(r.x, r.z, 0.39)).toBe(true);
  });
  it('recuperación automática: encuentra posición libre cercana desde dentro de un domo', () => {
    const d = toWorld(DOMES[0].cx, DOMES[0].cy);
    const p = w.nearestFree(d.x, d.z, 0.4)!;
    expect(p).not.toBeNull();
    expect(w.isFree(p.x, p.z, 0.4)).toBe(true);
  });
  it('todos los sectores tienen un punto de viaje rápido accesible', () => {
    for (const s of SECTORS) { const c = toWorld(s.cx, s.cy); expect(w.nearestFree(c.x, c.z, 0.5, 30), s.id).not.toBeNull(); }
  });
  it('la cámara detecta obstáculos entre jugador y cámara', () => {
    const b = BUILDINGS.find(x => x.id === 'omegaA')!; const c = toWorld(b.cx, b.cy);
    expect(w.segmentClearFraction(c.x - 20, c.z, c.x + 20, c.z, 1)).toBeLessThan(1);
  });
});

describe('Sistema de guardado', () => {
  it('detecta corrupción mediante suma de verificación', () => {
    const s = newGameState('es'); s.rewards.points = 123;
    const env = wrap(s);
    expect(unwrap(env)!.rewards.points).toBe(123);
    expect(unwrap({ ...env, data: env.data.replace('123', '999') })).toBeNull();
    expect(checksum('abc')).toBe(checksum('abc'));
    expect(unwrap(null)).toBeNull();
  });
});

const q = (id: string, difficulty: any, reasoning: string, group = 'g'): Question => ({ id, difficulty, reasoning, group, course: 'alpha', mission: 'A01', unit: null, skillCode: null, indicatorCode: null, page: null, source: { type: '', note: '' }, answer: 0, es: {} as any, en: {} as any });

describe('Aprendizaje adaptativo', () => {
  const pool = [q('a', 'basic', 'causal'), q('b', 'intermediate', 'causal'), q('c', 'advanced', 'causal'), q('d', 'expert', 'causal'), q('e', 'intermediate', 'critical', 'x'), q('f', 'basic', 'critical', 'x')];
  it('sube la dificultad tras aciertos y la baja tras errores (solo primer intento)', () => {
    const m = newSkillModel();
    for (let i = 0; i < 4; i++) recordFirstAttempt(m, pool[1], true);
    const hi = pickNext(pool.filter(x => x.reasoning === 'causal'), m, new Set(), () => 0)!;
    expect(['advanced', 'expert']).toContain(hi.difficulty);
    const m2 = newSkillModel();
    for (let i = 0; i < 4; i++) recordFirstAttempt(m2, pool[1], false);
    const lo = pickNext(pool.filter(x => x.reasoning === 'causal'), m2, new Set(), () => 0)!;
    expect(lo.difficulty).toBe('basic');
  });
  it('no repite preguntas vistas', () => {
    const seen = new Set(pool.map(x => x.id)); expect(pickNext(pool, newSkillModel(), seen)).toBeNull();
  });
  it('ofrece una pregunta equivalente del mismo grupo', () => {
    expect(pickEquivalent(pool, pool[4], new Set(['e']))!.id).toBe('f');
  });
});
