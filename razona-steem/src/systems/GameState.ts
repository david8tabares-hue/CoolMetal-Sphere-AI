/** Estado persistente del jugador (sin datos personales: solo un alias opcional). */
import { newSkillModel, type SkillModel } from './Adaptive';
import type { BoardLink, Lang } from './types';

export interface AnswerRecord {
  qid: string; skill: string; difficulty: string;
  firstCorrect: boolean; solvedAfterHelp: boolean; hintsUsed: number; attempts: number; ms: number; t: number;
  context: 'mission' | 'training' | 'showcase';
}
export interface MissionProgress {
  phase: number;            // 1..10 (fases de investigación)
  collected: string[];
  revealed: string[];
  examined: string[];
  flagged: Record<string, 'key' | 'contra'>;
  links: BoardLink[];
  invalidAttempts: number;
  boardSolved: boolean;
  challengeIds: string[];
  answers: AnswerRecord[];
  completed: boolean;
  reconstruction: 'none' | 'partial' | 'full';
  timeMs: number;
  hintsUsed: number;
  /** Personajes con los que ya habló (para las tareas de los niveles). */
  talked?: string[];
  /** Último nivel cuya pantalla de inicio ya se mostró. */
  levelShown?: number;
  /** Puertas de razonamiento superadas (L2…L8) y sus respuestas. */
  gates?: string[];
  gateAnswers?: AnswerRecord[];
}
export interface Appearance { skin: number; hair: number; hairColor: number; jacket: number; accent: number; accessory: number }

export interface GameState {
  version: 1;
  createdAt: number; updatedAt: number;
  alias: string;
  appearance: Appearance;
  course: 'alpha' | 'beta' | 'omega';
  activeMission: string | null;
  missions: Record<string, MissionProgress>;
  skills: SkillModel;
  helpedSkills: SkillModel;
  rewards: { points: number; credits: number; badges: string[]; codes: string[]; fragments: string[]; cosmetics: string[] };
  stats: { evidencesAnalyzed: number; hypothesesCorrect: number; playTimeMs: number };
  training: AnswerRecord[];
  player: { x: number; z: number; rot: number } | null;
  lang: Lang;
  introSeen: boolean;
}

export function newMissionProgress(): MissionProgress {
  return { phase: 1, collected: [], revealed: [], examined: [], flagged: {}, links: [], invalidAttempts: 0, boardSolved: false,
    challengeIds: [], answers: [], completed: false, reconstruction: 'none', timeMs: 0, hintsUsed: 0 };
}

export function newGameState(lang: Lang = 'es'): GameState {
  const now = Date.now();
  return {
    version: 1, createdAt: now, updatedAt: now, alias: '',
    appearance: { skin: 2, hair: 0, hairColor: 0, jacket: 0, accent: 0, accessory: 0 },
    course: 'alpha', activeMission: null, missions: {},
    skills: newSkillModel(), helpedSkills: newSkillModel(),
    rewards: { points: 0, credits: 0, badges: [], codes: [], fragments: [], cosmetics: ['jacket-0', 'jacket-1'] },
    stats: { evidencesAnalyzed: 0, hypothesesCorrect: 0, playTimeMs: 0 },
    training: [], player: null, lang, introSeen: false,
  };
}

export const RANKS = [
  { es: 'Investigador aprendiz', en: 'Apprentice Investigator' },
  { es: 'Analista histórico', en: 'Historical Analyst' },
  { es: 'Especialista en evidencias', en: 'Evidence Specialist' },
  { es: 'Estratega histórico', en: 'Historical Strategist' },
  { es: 'Arquitecto del conocimiento', en: 'Architect of Knowledge' },
  { es: 'Maestro RAZONA STEEM', en: 'RAZONA STEEM Master' },
];

/** El rango combina varios indicadores (no solo puntos): misiones, precisión y amplitud de habilidades. */
export function rankIndex(s: GameState): number {
  const done = Object.values(s.missions).filter(m => m.completed).length;
  const all = [...Object.values(s.missions).flatMap(m => m.answers), ...s.training];
  const acc = all.length ? all.filter(a => a.firstCorrect).length / all.length : 0;
  const skillsUsed = Object.values(s.skills).filter(k => k.attempts > 0 && k.theta > 0).length;
  if (s.rewards.codes.length >= 3 && s.rewards.badges.includes('null-defeated')) return 5;
  let r = 0;
  if (done >= 1 || s.rewards.points >= 300) r = 1;
  if (r >= 1 && all.length >= 15 && acc >= 0.6) r = 2;
  if (r >= 2 && skillsUsed >= 5 && done >= 3) r = 3;
  if (r >= 3 && s.rewards.codes.length >= 2) r = 4;
  return r;
}
