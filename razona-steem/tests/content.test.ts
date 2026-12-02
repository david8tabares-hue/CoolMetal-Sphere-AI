import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { validateBank } from '../src/systems/QuestionEngine';
import { evaluateBoard } from '../src/systems/HypothesisEngine';
import type { MissionDef, QuestionBank } from '../src/systems/types';

const root = new URL('../public/data/', import.meta.url);
const read = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const manifest = read('questions/manifest.json');
const banks: QuestionBank[] = manifest.files.map((f: string) => read('questions/' + f));
const A01: MissionDef = read('missions/A01.json');
const catalog = read('missions/catalog.json');

describe('Banco de preguntas', () => {
  it('cada banco es estructuralmente válido (4 opciones, distractores explicados, pistas, bilingüe)', () => {
    for (const b of banks) expect(validateBank(b), b.bank).toEqual([]);
  });
  it('IDs únicos globalmente y sin enunciados duplicados', () => {
    const all = banks.flatMap(b => b.questions);
    expect(new Set(all.map(q => q.id)).size).toBe(all.length);
    expect(new Set(all.map(q => q.es.stem + q.es.context)).size).toBe(all.length);
  });
  it('la respuesta correcta no es sistemáticamente la opción más larga', () => {
    const all = banks.flatMap(b => b.questions);
    for (const lang of ['es', 'en'] as const) {
      const longest = all.filter(q => { const L = q[lang].options.map(o => o.length); return L[q.answer] === Math.max(...L); }).length;
      // tolerancia: menos del 40 % de las preguntas
      expect(longest / all.length, lang).toBeLessThan(0.4);
    }
  });
  it('ninguna pregunta presenta códigos curriculares no verificados', () => {
    for (const q of banks.flatMap(b => b.questions)) { expect(q.skillCode).toBeNull(); expect(q.indicatorCode).toBeNull(); }
    for (const b of banks) expect(b.curriculum.status).toBe('pending_validation');
  });
  it('el banco de A01 cubre las cuatro dificultades y ≥ count preguntas', () => {
    const a = banks.find(b => b.bank === 'alpha-a01')!.questions;
    expect(a.length).toBeGreaterThanOrEqual(A01.challenge.count * 2);
    for (const d of ['basic', 'intermediate', 'advanced', 'expert']) expect(a.some(q => q.difficulty === d)).toBe(true);
  });
  it('ninguna pregunta es de memoria pura (enunciado con contexto y evidencias)', () => {
    for (const q of banks.flatMap(b => b.questions)) { expect(q.es.evidence.length).toBeGreaterThan(0); expect(q.es.stem).not.toMatch(/^¿(En qué año|Quién fue|Cuál fue el nombre|Qué significa)/); }
  });
});

describe('Misión A01', () => {
  const collectedAll = { ...A01 };
  it('todas las referencias del tablero apuntan a nodos existentes', () => {
    const ids = new Set([...A01.evidences.map(e => e.id), ...A01.board.nodes.map(n => n.id)]);
    for (const l of [...A01.board.validLinks, ...A01.board.misconceptions]) { expect(ids.has(l.from), l.from).toBe(true); expect(ids.has(l.to), l.to).toBe(true); }
  });
  it('existe al menos una configuración que cumple todos los criterios (misión completable)', () => {
    const links = [{ from: 'E1', to: 'H1', type: 'evidence' }, { from: 'E3', to: 'H1', type: 'evidence' }, { from: 'E4', to: 'H2', type: 'evidence' }, { from: 'E3', to: 'H3', type: 'contradiction' }, { from: 'P1', to: 'P2', type: 'cause' }] as any;
    const flagged = { E6c: 'contra', E6d: 'contra', E6e: 'contra' };
    expect(evaluateBoard(collectedAll, links, flagged, 'es').solved).toBe(true);
  });
  it('acepta explicaciones alternativas igualmente sustentadas (P2 causa P1)', () => {
    const links = [{ from: 'E2', to: 'H1', type: 'evidence' }, { from: 'E7', to: 'H1', type: 'evidence' }, { from: 'E5', to: 'H2', type: 'evidence' }, { from: 'E3', to: 'H3', type: 'contradiction' }, { from: 'P2', to: 'P1', type: 'cause' }] as any;
    expect(evaluateBoard(A01, links, { E6c: 'contra', E6d: 'contra', E6e: 'contra' }, 'es').solved).toBe(true);
  });
  it('rechaza conexiones sin sustento y da retroalimentación específica', () => {
    const ev = evaluateBoard(A01, [{ from: 'E6', to: 'H3', type: 'evidence' }] as any, {}, 'es');
    expect(ev.links[0].valid).toBe(false);
    expect(ev.links[0].message).toMatch(/evidencia material/);
    expect(ev.solved).toBe(false);
  });
  it('marcar como contradicción un dato verdadero impide cumplir R5', () => {
    const ev = evaluateBoard(A01, [], { E6a: 'contra', E6c: 'contra', E6d: 'contra', E6e: 'contra' }, 'es');
    expect(ev.requirements.find(r => r.req.id === 'R5')!.met).toBe(false);
  });
  it('todo fragmento manipulado tiene corrección bilingüe (no queda información falsa sin explicar)', () => {
    for (const f of A01.evidences.flatMap(e => e.fragments)) if (f.kind === 'manipulated') { expect(f.correction?.es).toBeTruthy(); expect(f.correction?.en).toBeTruthy(); }
  });
  it('catálogo: 3 cursos × 6 investigaciones = 18; la A01 es jugable', () => {
    expect(catalog.courses.length).toBe(3);
    expect(catalog.courses.flatMap((c: any) => c.missions).length).toBe(18);
    expect(catalog.courses[0].missions[0]).toMatchObject({ id: 'A01', status: 'playable' });
  });
});
