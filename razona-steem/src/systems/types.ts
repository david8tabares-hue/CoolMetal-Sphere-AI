export type Lang = 'es' | 'en';
export type Loc = { es: string; en: string };
export type Difficulty = 'basic' | 'intermediate' | 'advanced' | 'expert';
export type Skill =
  | 'causal' | 'documentary' | 'comparison' | 'argument'
  | 'contradiction' | 'critical' | 'perspective' | 'hypothesis';

export const SKILLS: Skill[] = ['causal', 'documentary', 'comparison', 'argument', 'contradiction', 'critical', 'perspective', 'hypothesis'];

export interface QuestionLang {
  topic: string; subtopic: string; context: string; evidence: string[]; stem: string;
  options: string[]; justification: string; distractors: Record<string, string>; hints: string[];
}
export interface Question {
  id: string; course: string; mission: string | null; difficulty: Difficulty; reasoning: string; group: string;
  unit: string | null; skillCode: string | null; indicatorCode: string | null; page: number | null;
  source: { type: string; note: string };
  answer: number; es: QuestionLang; en: QuestionLang;
}
export interface QuestionBank { bank: string; version: number; curriculum: any; questions: Question[] }

export type LinkType = 'evidence' | 'contradiction' | 'cause' | 'consequence' | 'continuity' | 'change' | 'perspective' | 'hypothesis';
export const LINK_TYPES: LinkType[] = ['evidence', 'contradiction', 'cause', 'consequence', 'continuity', 'change', 'perspective', 'hypothesis'];
export interface BoardLink { from: string; to: string; type: LinkType }

export interface Fragment { id: string; kind: 'observation' | 'inference' | 'manipulated'; es: string; en: string; correction?: Loc }
export interface EvidenceDef {
  id: string; model: string; px: [number, number]; site: string; hidden: boolean; essential: boolean;
  manipulated?: boolean; title: Loc; fragments: Fragment[];
  /** Lugar en el colegio en el modo historia (px de la foto) y su nombre. `px` se usa en el modo concurso (compacto). */
  spot?: [number, number]; place?: Loc;
}
export interface BoardNodeDef { id: string; kind: 'hypothesis' | 'null' | 'process'; es: string; en: string }
export interface Requirement {
  id: string; kind: 'support' | 'pair' | 'fragments' | 'noInvalid';
  node?: string; type?: LinkType; min?: number; a?: string; b?: string; types?: LinkType[]; evidence?: string;
  es: string; en: string;
}
export interface MissionDef {
  id: string; course: string; sector: string; title: Loc; mechanics: string[];
  curriculum: any; briefing: { es: string[]; en: string[] }; anomaly: { px: [number, number] };
  fictionNotice: Loc; evidences: EvidenceDef[];
  board: {
    nodes: BoardNodeDef[];
    validLinks: (BoardLink & { note?: Loc })[];
    misconceptions: { from: string; to: string; type: LinkType | '*'; es: string; en: string }[];
    requirements: Requirement[];
  };
  challenge: { bank: string; count: number; passAccuracy: number };
  reconstruction: { type: string; disclaimer: Loc };
  rewards: { points: number; credits: number; badge: string; fragment: string };
}

export function skillOf(reasoning: string): Skill {
  switch (reasoning) {
    case 'causal': case 'process': return 'causal';
    case 'documentary': case 'map': return 'documentary';
    case 'comparison': case 'continuity': return 'comparison';
    case 'argument': return 'argument';
    case 'contradiction': return 'contradiction';
    case 'critical': return 'critical';
    case 'perspective': return 'perspective';
    case 'hypothesis': case 'decision': return 'hypothesis';
    default: return 'critical';
  }
}

export const DIFF_VALUE: Record<Difficulty, number> = { basic: -1, intermediate: 0, advanced: 1, expert: 2 };
