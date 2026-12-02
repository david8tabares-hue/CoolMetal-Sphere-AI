/**
 * Question Engine — carga bancos JSON desde /data/questions (sin tocar código para
 * añadir preguntas: basta con agregar el archivo al manifest), valida su estructura,
 * baraja opciones y califica.
 */
import type { Lang, Question, QuestionBank } from './types';

export interface PresentedQuestion { q: Question; order: number[]; correctShown: number }

export function validateBank(bank: QuestionBank): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();
  for (const q of bank.questions) {
    if (ids.has(q.id)) errs.push(`${q.id}: id duplicado`);
    ids.add(q.id);
    for (const lang of ['es', 'en'] as Lang[]) {
      const L = q[lang];
      if (!L) { errs.push(`${q.id}: falta idioma ${lang}`); continue; }
      if (!L.stem || !L.justification) errs.push(`${q.id}/${lang}: falta enunciado o justificación`);
      if (L.options?.length !== 4) errs.push(`${q.id}/${lang}: debe tener 4 opciones`);
      if (new Set(L.options).size !== L.options.length) errs.push(`${q.id}/${lang}: opciones repetidas`);
      if ((L.hints?.length ?? 0) < 2) errs.push(`${q.id}/${lang}: se requieren ≥2 pistas progresivas`);
      for (let i = 0; i < 4; i++) if (i !== q.answer && !L.distractors?.[String(i)]) errs.push(`${q.id}/${lang}: falta explicación del distractor ${i}`);
      if (L.distractors?.[String(q.answer)]) errs.push(`${q.id}/${lang}: la respuesta correcta tiene explicación de distractor`);
    }
    if (q.answer < 0 || q.answer > 3) errs.push(`${q.id}: respuesta fuera de rango`);
    if (!['basic', 'intermediate', 'advanced', 'expert'].includes(q.difficulty)) errs.push(`${q.id}: dificultad inválida`);
  }
  return errs;
}

export class QuestionEngine {
  banks = new Map<string, QuestionBank>();
  all: Question[] = [];

  async loadAll(base = './data/questions/') {
    const manifest = await (await fetch(base + 'manifest.json')).json();
    for (const f of manifest.files as string[]) {
      const bank: QuestionBank = await (await fetch(base + f)).json();
      const errs = validateBank(bank);
      if (errs.length) console.warn(`[QuestionEngine] ${f}:`, errs);
      this.banks.set(bank.bank, bank);
      this.all.push(...bank.questions);
    }
  }

  byId(id: string) { return this.all.find(q => q.id === id); }
  bank(id: string) { return this.banks.get(id)?.questions ?? []; }

  present(q: Question, rng: () => number = Math.random): PresentedQuestion {
    const order = [0, 1, 2, 3];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return { q, order, correctShown: order.indexOf(q.answer) };
  }
}
