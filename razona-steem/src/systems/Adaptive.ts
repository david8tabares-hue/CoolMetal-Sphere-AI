/**
 * Adaptive Learning System.
 * Modelo sencillo tipo Elo/Rasch por habilidad: θ ∈ [-2.5, 3].
 *  - Solo el PRIMER intento actualiza θ (los aciertos con ayuda se registran aparte).
 *  - La velocidad de respuesta NO se usa para estimar capacidad.
 *  - Es una heurística pedagógica, no una medición psicométrica validada.
 */
import { DIFF_VALUE, SKILLS, skillOf, type Difficulty, type Question, type Skill } from './types';

export interface SkillState { theta: number; attempts: number; firstCorrect: number; helpedCorrect: number }
export type SkillModel = Record<Skill, SkillState>;

export function newSkillModel(): SkillModel {
  const m = {} as SkillModel;
  for (const s of SKILLS) m[s] = { theta: 0, attempts: 0, firstCorrect: 0, helpedCorrect: 0 };
  return m;
}

export function pCorrect(theta: number, d: Difficulty) {
  return 1 / (1 + Math.exp(-(theta - DIFF_VALUE[d])));
}

export function recordFirstAttempt(model: SkillModel, q: Question, correct: boolean) {
  const s = model[skillOf(q.reasoning)];
  const k = s.attempts < 5 ? 0.6 : 0.35;
  s.theta = clamp(s.theta + k * ((correct ? 1 : 0) - pCorrect(s.theta, q.difficulty)), -2.5, 3);
  s.attempts++;
  if (correct) s.firstCorrect++;
}
export function recordHelped(model: SkillModel, q: Question) { model[skillOf(q.reasoning)].helpedCorrect++; }

export function overallTheta(model: SkillModel) {
  const used = SKILLS.filter(s => model[s].attempts > 0);
  if (!used.length) return 0;
  return used.reduce((a, s) => a + model[s].theta, 0) / used.length;
}

export function targetDifficulty(theta: number): Difficulty {
  const t = theta + 0.4; // apuntar ligeramente por encima del nivel actual (zona de desarrollo próximo)
  if (t < -0.5) return 'basic';
  if (t < 0.5) return 'intermediate';
  if (t < 1.5) return 'advanced';
  return 'expert';
}

/** Selecciona la siguiente pregunta: prioriza habilidades débiles y dificultad cercana al objetivo. */
export function pickNext(pool: Question[], model: SkillModel, seen: Set<string>, rng: () => number = Math.random): Question | null {
  const avail = pool.filter(q => !seen.has(q.id));
  if (!avail.length) return null;
  const scored = avail.map(q => {
    const s = model[skillOf(q.reasoning)];
    const target = DIFF_VALUE[targetDifficulty(s.attempts ? s.theta : overallTheta(model))];
    const diffGap = Math.abs(DIFF_VALUE[q.difficulty] - target);
    const weakness = -s.theta * 0.5 + (s.attempts === 0 ? 0.6 : 0); // explorar habilidades no evaluadas
    return { q, score: -diffGap + weakness + rng() * 0.3 };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].q;
}

/** Pregunta equivalente tras un error: misma habilidad o grupo, no vista. */
export function pickEquivalent(pool: Question[], failed: Question, seen: Set<string>): Question | null {
  const avail = pool.filter(q => !seen.has(q.id) && q.id !== failed.id);
  return avail.find(q => q.group === failed.group)
    ?? avail.find(q => skillOf(q.reasoning) === skillOf(failed.reasoning))
    ?? null;
}

export function weakestSkills(model: SkillModel, n = 3): Skill[] {
  return SKILLS.filter(s => model[s].attempts > 0).sort((a, b) => model[a].theta - model[b].theta).slice(0, n);
}

export function masteryLabel(theta: number, lang: 'es' | 'en') {
  const es = ['Inicial', 'En desarrollo', 'Competente', 'Avanzado', 'Experto'];
  const en = ['Beginning', 'Developing', 'Proficient', 'Advanced', 'Expert'];
  const i = theta < -1 ? 0 : theta < 0 ? 1 : theta < 1 ? 2 : theta < 2 ? 3 : 4;
  return (lang === 'es' ? es : en)[i];
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
