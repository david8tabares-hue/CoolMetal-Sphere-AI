/**
 * Niveles de la historia: cada lugar del colegio es un nivel con su mini-historia y tareas en orden.
 * Al completar todas las tareas de un nivel aparece la pantalla de «nivel completado» y la del siguiente.
 * (El contenido histórico vive en las misiones; aquí solo hay narrativa y guía de juego.)
 */
import type { Game } from '../core/Game';

type L2 = { es: string; en: string };
type V2 = { x: number; z: number };
export type TaskKind = 'talk' | 'go' | 'collect' | 'reveal' | 'flags' | 'board' | 'challenge' | 'quiz';
export interface Task { kind: TaskKind; ref?: string; text: L2; /** Pregunta del banco para la puerta de razonamiento. */ qid?: string }
export interface Level { n: number; title: L2; place: L2; story: L2; tasks: Task[] }

const T = (kind: TaskKind, ref: string | undefined, es: string, en: string): Task => ({ kind, ref, text: { es, en } });
/** Puerta de razonamiento: para pasar de nivel hay que acertar una pregunta (a la primera, o la equivalente). */
const Q = (lv: string, qid: string): Task => ({ kind: 'quiz', ref: lv, qid, text: { es: '🧠 Puerta de razonamiento: responde bien la pregunta', en: '🧠 Reasoning gate: answer the question correctly' } });

export const LEVELS: Level[] = [
  { n: 1, title: { es: 'La alarma', en: 'The alarm' }, place: { es: 'Central de Operaciones', en: 'Operations Centre' },
    story: { es: 'Suena la alarma: NULL alteró la historia de una aldea antigua. La Dra. Quishpe te espera en la Central para explicarte la misión.', en: 'The alarm goes off: NULL altered the history of an ancient village. Dr. Quishpe is waiting at the Centre to brief you.' },
    tasks: [T('talk', 'quishpe', 'Habla con la Dra. Quishpe', 'Talk to Dr. Quishpe')] },
  { n: 2, title: { es: 'La anomalía', en: 'The anomaly' }, place: { es: 'Canchas · Laboratorio Alpha', en: 'Courts · Alpha Lab' },
    story: { es: 'La anomalía apareció en las canchas. Mateo vio lo que pasó. Allí quedan las primeras pistas y el informe que NULL manipuló.', en: 'The anomaly appeared on the courts. Mateo saw what happened. The first clues and the report NULL tampered with are there.' },
    tasks: [T('talk', 'mateo', 'Habla con Mateo, el vigilante', 'Talk to Mateo, the guard'), T('go', 'anomaly', 'Llega a la anomalía de las canchas', 'Reach the anomaly on the courts'),
      T('collect', 'E3', 'Examina la primera pista de las canchas', 'Examine the first clue on the courts'), T('collect', 'E6', 'Guarda el Informe ARCH-7', 'Save the ARCH-7 report'), Q('L2', 'A01-Q01')] },
  { n: 3, title: { es: 'Los domos', en: 'The domes' }, place: { es: 'Domos · Laboratorio Beta', en: 'Domes · Beta Lab' },
    story: { es: 'NULL escondió un fragmento entre los domos del Laboratorio Beta.', en: 'NULL hid a fragment among the Beta Lab domes.' },
    tasks: [T('collect', 'E1', 'Encuentra y examina la pista de los domos', 'Find and examine the clue at the domes'), Q('L3', 'A01-Q02')] },
  { n: 4, title: { es: 'El laboratorio lateral', en: 'The side lab' }, place: { es: 'Edificio lateral · Laboratorio Omega', en: 'Side building · Omega Lab' },
    story: { es: 'Otro fragmento acabó junto al Laboratorio Omega, en el edificio lateral.', en: 'Another fragment ended up next to the Omega Lab, in the side building.' },
    tasks: [T('collect', 'E2', 'Encuentra y examina la pista del Laboratorio Omega', 'Find and examine the clue at the Omega Lab'), Q('L4', 'A01-Q03')] },
  { n: 5, title: { es: 'El jardín', en: 'The garden' }, place: { es: 'Jardín del Centro de Entrenamiento', en: 'Training Centre garden' },
    story: { es: 'Valeria detectó algo raro en el jardín. Hay una pista que no se ve a simple vista: necesitarás el escáner.', en: 'Valeria noticed something odd in the garden. One clue cannot be seen with the naked eye: you will need the scanner.' },
    tasks: [T('talk', 'valeria', 'Habla con Valeria', 'Talk to Valeria'), T('reveal', 'E7', 'Escanea junto al «?» para revelar la pista oculta', 'Scan next to the «?» to reveal the hidden clue'), T('collect', 'E7', 'Examina la pista revelada', 'Examine the revealed clue'), Q('L5', 'A01-Q05')] },
  { n: 6, title: { es: 'El archivo', en: 'The archive' }, place: { es: 'Patio del Archivo Histórico', en: 'Historical Archive yard' },
    story: { es: 'El profesor Cevallos custodia el Archivo. Cerca de su patio hay otra pista.', en: 'Professor Cevallos looks after the Archive. Another clue lies near its yard.' },
    tasks: [T('talk', 'cevallos', 'Habla con el profesor Cevallos', 'Talk to Professor Cevallos'), T('collect', 'E4', 'Encuentra y examina la pista del Archivo', 'Find and examine the Archive clue'), Q('L6', 'A01-Q07')] },
  { n: 7, title: { es: 'La cancha de fútbol', en: 'The football pitch' }, place: { es: 'Cancha de fútbol (suroeste)', en: 'Football pitch (south-west)' },
    story: { es: 'La última pista está enterrada en la cancha de fútbol. También está oculta.', en: 'The last clue is buried in the football pitch. It is hidden too.' },
    tasks: [T('reveal', 'E5', 'Escanea junto al «?» para revelar la pista oculta', 'Scan next to the «?» to reveal the hidden clue'), T('collect', 'E5', 'Examina la pista revelada', 'Examine the revealed clue'), Q('L7', 'A01-Q08')] },
  { n: 8, title: { es: 'La verdad', en: 'The truth' }, place: { es: 'Canchas · Informe ARCH-7', en: 'Courts · ARCH-7 report' },
    story: { es: 'Con las 7 pistas reunidas, vuelve al informe de NULL: descubre sus mentiras y demuestra qué pasó de verdad.', en: 'With all 7 clues, go back to NULL’s report: uncover its lies and prove what really happened.' },
    tasks: [T('flags', undefined, 'Marca las 3 frases FALSAS del Informe ARCH-7', 'Flag the 3 FALSE statements in the ARCH-7 report'), T('board', undefined, 'Une las pistas con las hipótesis en el tablero', 'Link the clues to the hypotheses on the board'), Q('L8', 'A01-Q10')] },
  { n: 9, title: { es: 'El desafío de NULL', en: "NULL's challenge" }, place: { es: 'Canchas · Informe ARCH-7', en: 'Courts · ARCH-7 report' },
    story: { es: 'NULL se resiste y te pone a prueba. Razona bien para vencerlo. No hay límite de tiempo.', en: 'NULL resists and puts you to the test. Reason well to defeat it. There is no time limit.' },
    tasks: [T('challenge', undefined, 'Responde las preguntas de NULL', "Answer NULL's questions")] },
];

/** Nivel al que pertenece cada pista (las de niveles futuros siguen escondidas). */
export const CLUE_LEVEL: Record<string, number> = { E3: 2, E6: 2, E1: 3, E2: 4, E7: 5, E4: 6, E5: 7 };

export function taskDone(g: Game, task: Task): boolean {
  const m = g.mission; if (!m) return false;
  const p = m.prog;
  switch (task.kind) {
    case 'talk': return !!p.talked?.includes(task.ref!);
    case 'go': return p.phase >= 3;
    case 'collect': return p.collected.includes(task.ref!);
    case 'reveal': return p.revealed.includes(task.ref!) || p.collected.includes(task.ref!);
    case 'flags': return g.reportFlags() >= 3;
    case 'board': return p.boardSolved;
    case 'challenge': return p.completed;
    case 'quiz': return !!p.gates?.includes(task.ref!);
  }
}

/** Índice (0..) del nivel actual = primero con tareas pendientes; LEVELS.length si todo está hecho. */
export function levelIndex(g: Game): number {
  for (let i = 0; i < LEVELS.length; i++) if (!LEVELS[i].tasks.every(t => taskDone(g, t))) return i;
  return LEVELS.length;
}

/** Tarea actual: la primera pendiente del nivel (en orden). */
export function currentTask(g: Game): { level: Level; li: number; task: Task | null; ti: number; done: number } | null {
  const li = levelIndex(g); if (li >= LEVELS.length) return null;
  const level = LEVELS[li];
  const ti = level.tasks.findIndex(t => !taskDone(g, t));
  return { level, li, task: ti >= 0 ? level.tasks[ti] : null, ti, done: level.tasks.filter(t => taskDone(g, t)).length };
}

/** Escena del nivel: zona circular que contiene todas sus tareas (el resto del colegio queda oscuro). */
export function levelScene(g: Game, li: number): { x: number; z: number; r: number } | null {
  const lv = LEVELS[li]; if (!lv) return null;
  const pts = lv.tasks.map(t => taskTarget(g, t.kind === 'board' ? { kind: 'flags', text: t.text } : t)).filter((p): p is V2 => !!p);
  if (!pts.length) return null;
  const x = pts.reduce((a, p) => a + p.x, 0) / pts.length, z = pts.reduce((a, p) => a + p.z, 0) / pts.length;
  const r = Math.max(20, ...pts.map(p => Math.hypot(p.x - x, p.z - z) + 12));
  return { x, z, r };
}

export function taskTarget(g: Game, task: Task): V2 | null {
  const m = g.mission; if (!m) return null;
  if (task.kind === 'talk') return g.npcs?.list.find(n => n.def.id === task.ref)?.pos ?? null;
  if (task.kind === 'go') return m.anomalyPos;
  if (task.kind === 'collect' || task.kind === 'reveal') return m.evidences.find(e => e.def.id === task.ref)?.pos ?? null;
  if (task.kind === 'flags' || task.kind === 'challenge') return m.evidences.find(e => e.def.id === 'E6')?.pos ?? null;
  return null;
}
