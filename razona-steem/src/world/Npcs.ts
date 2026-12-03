/**
 * Personajes secundarios con nombre. Cada uno tiene un lugar en el colegio, una animación propia
 * (tableta, libro, escoba, escáner, carpeta) y diálogos que cambian según el capítulo de la historia.
 * Al acercarse se giran hacia el jugador; un «!» indica que tienen algo nuevo que decir.
 * Los diálogos dan contexto y pistas de razonamiento, no respuestas.
 */
import type { Appearance } from '../systems/GameState';
import type { CollisionWorld } from './Collision';
import type { Entity, Interactable } from './Campus2D';
import { drawCharacter, type Outfit } from '../player/Player2D';
import type { Vec2 } from './CampusLayout';

type T = { es: string; en: string };
type Lines = { es: string[]; en: string[] };
type Idle = 'tablet' | 'book' | 'broom' | 'scanner' | 'clipboard';

export interface NpcDef {
  id: string; name: T; role: T; ap: Appearance; outfit: Outfit; idle: Idle;
  /** Diálogo por capítulo (0 La alarma … 4 Epílogo). Si falta, usa el último definido. */
  chapters: Lines[];
  /** Pasea a lo largo de un pequeño recorrido (en metros desde su punto). */
  patrol?: number;
}

export const NPC_DEFS: NpcDef[] = [
  {
    id: 'quishpe', idle: 'tablet',
    name: { es: 'Dra. Elena Quishpe', en: 'Dr. Elena Quishpe' }, role: { es: 'Directora de HISTORY PROTOCOL', en: 'HISTORY PROTOCOL director' },
    ap: { skin: 2, hair: 1, hairColor: 0, jacket: 0, accent: 0, accessory: 0 },
    outfit: { coat: '#f4f6fb', jacket: '#3a6ea5', pants: '#3a3f4f', glasses: true, bun: true, prop: 'tablet' },
    chapters: [
      { es: ['Soy la Dra. Quishpe. Dirijo HISTORY PROTOCOL desde esta central.', 'NULL alteró la reconstrucción de la aldea en las canchas. Ve allí: la flecha naranja te guía.', 'Cuidado con las criaturas NULL. Pulsa Q: la onda las purifica y, si están lejos, el escáner lanza un rayo a la más cercana.'],
        en: ["I'm Dr. Quishpe. I run HISTORY PROTOCOL from this centre.", 'NULL altered the village reconstruction at the courts. Go there: the orange arrow guides you.', 'Watch out for NULL creatures. Press Q: the pulse purifies them and, if they are far, the scanner fires a bolt at the nearest one.'] },
      { es: ['Reúne las siete pistas. Examina cada una con E y lee qué dice realmente.', 'Una fuente sola no prueba nada. Busca qué otras fuentes la confirman o la contradicen.'],
        en: ['Gather all seven clues. Examine each with E and read what it really says.', 'A single source proves nothing. Look for other sources that confirm or contradict it.'] },
      { es: ['Ya tienes las pistas. Ahora únelas en el tablero (Tab).', 'Pregúntate: ¿esta evidencia apoya la hipótesis, o solo es compatible con ella?'],
        en: ['You have the clues. Now connect them on the board (Tab).', 'Ask yourself: does this evidence support the hypothesis, or is it merely compatible with it?'] },
      { es: ['NULL te pondrá a prueba con preguntas. No hay límite de tiempo: razona antes de responder.'], en: ['NULL will test you with questions. There is no time limit: reason before answering.'] },
      { es: ['Lo lograste. La reconstrucción ahora se apoya en evidencias, no en suposiciones.', 'Quedan más expedientes por investigar. Vuelve a esta central cuando quieras.'],
        en: ['You did it. The reconstruction now rests on evidence, not assumptions.', 'More case files remain. Come back to this centre whenever you like.'] },
    ],
  },
  {
    id: 'mateo', idle: 'scanner', patrol: 2.5,
    name: { es: 'Mateo Andrade', en: 'Mateo Andrade' }, role: { es: 'Técnico del escáner · 2.º BGU', en: 'Scanner technician · Year 11' },
    ap: { skin: 3, hair: 2, hairColor: 0, jacket: 4, accent: 2, accessory: 2 },
    outfit: { jacket: '#e0782f', pants: '#2c3446', prop: 'scanner' },
    chapters: [
      { es: ['¡Hey! Soy Mateo, calibro los escáneres. Las criaturas rojas salen de la anomalía.', 'Truco: cuando una se encoge y aparece un círculo rojo, va a embestir. Pulsa Q en ese momento o apártate.', 'Si se queda aturdida (con estrellitas), ¡remátala!'],
        en: ["Hey! I'm Mateo, I calibrate the scanners. The red creatures come out of the anomaly.", 'Tip: when one shrinks and a red circle appears, it is about to charge. Press Q right then or step aside.', 'If it is stunned (little stars), finish it off!'] },
      { es: ['El escáner (Q) también revela pistas ocultas bajo el suelo. Prueba cerca de la anomalía.', 'El coloso grande necesita tres impactos. Mira su barra.'],
        en: ['The scanner (Q) also reveals clues hidden underground. Try near the anomaly.', 'The big colossus needs three hits. Watch its bar.'] },
      { es: ['Las criaturas desaparecen cuando el tablero esté resuelto. ¡Ánimo!'], en: ['The creatures vanish once the board is solved. Keep going!'] },
      { es: ['Ya no quedan criaturas. Ahora el problema son las preguntas de NULL.'], en: ['No creatures left. Now the problem is NULL’s questions.'] },
      { es: ['¡Qué onda la reconstrucción! Se ve muchísimo mejor sin los datos falsos.'], en: ['That reconstruction is awesome! It looks so much better without the false data.'] },
    ],
  },
  {
    id: 'cevallos', idle: 'book',
    name: { es: 'Prof. Andrés Cevallos', en: 'Mr. Andrés Cevallos' }, role: { es: 'Profesor de Historia', en: 'History teacher' },
    ap: { skin: 1, hair: 3, hairColor: 1, jacket: 0, accent: 1, accessory: 0 },
    outfit: { jacket: '#e9e3d4', vest: '#6b4a3a', pants: '#4a3f36', beard: '#5a3a24', glasses: true, prop: 'book' },
    chapters: [
      { es: ['Buenos días. En el archivo guardamos lo que ya se ha investigado.', 'Un historiador no pregunta «¿qué pasó?», sino «¿cómo sabemos que pasó?».'],
        en: ['Good morning. The archive keeps what has already been investigated.', 'A historian does not ask "what happened?" but "how do we know it happened?"'] },
      { es: ['Distingue la fuente primaria —un objeto o resto de la época— de la interpretación que alguien hizo después.', 'Y fíjate en la fecha: lo que ocurre antes no puede ser efecto de lo que ocurre después.'],
        en: ['Tell apart the primary source —an object or remains from the time— from the interpretation someone made later.', 'And check the date: what happens earlier cannot be an effect of what happens later.'] },
      { es: ['Que dos cosas aparezcan juntas no significa que una cause la otra. Busca el mecanismo.'], en: ['Two things appearing together does not mean one causes the other. Look for the mechanism.'] },
      { es: ['Si dudas en una pregunta, vuelve a las evidencias. La respuesta correcta se puede justificar con ellas.'], en: ['If you hesitate on a question, go back to the evidence. The right answer can be justified with it.'] },
      { es: ['Bien hecho. Fíjate que la conclusión es más modesta que el «imperio» de NULL… y por eso es más sólida.'], en: ['Well done. Notice the conclusion is more modest than NULL’s "empire"… and that is why it is stronger.'] },
    ],
  },
  {
    id: 'valeria', idle: 'clipboard',
    name: { es: 'Valeria Ortiz', en: 'Valeria Ortiz' }, role: { es: 'Estudiante · Club de debate', en: 'Student · Debate club' },
    ap: { skin: 0, hair: 1, hairColor: 1, jacket: 3, accent: 3, accessory: 1 },
    outfit: { jacket: '#7a52c7', pants: '#2c3446', prop: 'clipboard' },
    chapters: [
      { es: ['¡Hola! Me preparo para el debate. En el Centro de Entrenamiento practicas por habilidad.', '¿Ya fuiste a las canchas? Dicen que la aldea antigua se ve rarísima.'],
        en: ["Hi! I'm preparing for the debate. At the Training Centre you practise skill by skill.", 'Have you been to the courts yet? They say the ancient village looks really weird.'] },
      { es: ['En debate aprendí algo: si una afirmación suena muy espectacular, pide la prueba.', 'NULL exagera. Las contradicciones suelen estar en los informes, no en los objetos.'],
        en: ['Debate taught me something: if a claim sounds too spectacular, ask for the proof.', 'NULL exaggerates. Contradictions tend to be in the reports, not in the objects.'] },
      { es: ['En el tablero no hay una sola forma correcta: varias conexiones pueden ser válidas si las justificas.'], en: ['There is no single right way on the board: several links can be valid if you can justify them.'] },
      { es: ['Si fallas una pregunta, lee la explicación de cada opción. Ahí se aprende de verdad.'], en: ['If you miss a question, read the explanation of each option. That is where you really learn.'] },
      { es: ['¡Felicidades! Ojalá el próximo expediente sea sobre nuestra propia historia.'], en: ['Congratulations! I hope the next case file is about our own history.'] },
    ],
  },
  {
    id: 'luis', idle: 'broom', patrol: 4,
    name: { es: 'Don Luis', en: 'Don Luis' }, role: { es: 'Conserje del colegio', en: 'School caretaker' },
    ap: { skin: 3, hair: 3, hairColor: 0, jacket: 1, accent: 0, accessory: 0 },
    outfit: { jacket: '#4f6a52', pants: '#3b3a36', hat: '#2f5d8a', beard: '#d8d8d8', prop: 'broom' },
    chapters: [
      { es: ['Buenos días, joven. Treinta años barriendo este patio y nunca vi algo como esa luz roja en las canchas.', 'Tenga cuidado por allá.'],
        en: ['Good morning, young one. Thirty years sweeping this yard and I never saw anything like that red light at the courts.', 'Be careful over there.'] },
      { es: ['Yo de historia no sé mucho, pero sí sé algo: el polvo no miente. Donde la gente vive, deja rastro.'], en: ["I don't know much about history, but I know this: dust doesn't lie. Where people live, they leave traces."] },
      { es: ['Mi abuelo sembraba maíz en Imbabura. Decía que la tierra cuenta lo que se cultivó en ella.'], en: ['My grandfather grew maize in Imbabura. He said the soil tells what was grown in it.'] },
      { es: ['Ánimo, que ya casi. Yo le guardo el patio limpio.'], en: ["Keep going, you're nearly there. I'll keep the yard clean for you."] },
      { es: ['¡Se fue la luz roja! Ahora sí, a barrer tranquilo.'], en: ['The red light is gone! Now I can sweep in peace.'] },
    ],
  },
];

export interface NpcState { def: NpcDef; home: Vec2; pos: Vec2; facing: number; t: number; speed: number; phase: number; talkT: number; dir: 1 | -1; along: number;
  greetT: number; gest: string; gestT: number; nextGest: number; near: boolean; }

export class Npcs {
  list: NpcState[] = [];
  heard = new Set<string>();

  constructor(private world: CollisionWorld, places: Record<string, Vec2>) {
    for (const def of NPC_DEFS) {
      const p0 = places[def.id]; if (!p0) continue;
      const p = world.nearestFree(p0.x, p0.z, 0.5, 8) ?? p0;
      this.list.push({ def, home: { ...p }, pos: { ...p }, facing: 0, t: Math.random() * 10, speed: 0, phase: 0, talkT: 0, dir: 1, along: 0, greetT: 0, gest: 'none', gestT: 0, nextGest: 4 + Math.random() * 6, near: false });
      if (!def.patrol) world.add({ type: 'circle', x: p.x, z: p.z, r: 0.45 });
    }
  }

  update(dt: number, player: Vec2) {
    for (const n of this.list) {
      n.t += dt; n.talkT = Math.max(0, n.talkT - dt); n.greetT = Math.max(0, n.greetT - dt); n.gestT = Math.max(0, n.gestT - dt);
      const dx = player.x - n.pos.x, dz = player.z - n.pos.z, d = Math.hypot(dx, dz);
      // saluda con la mano cuando llegas
      if (d < 5 && !n.near) n.greetT = Math.max(n.greetT, 1.3);
      n.near = d < 6;
      // gestos propios en reposo
      n.nextGest -= dt;
      if (n.nextGest <= 0 && n.talkT <= 0) {
        n.nextGest = 5 + Math.random() * 7;
        const opts: Record<Idle, string[]> = { tablet: ['look', 'talk'], book: ['look', 'examine'], broom: ['wave', 'look'], scanner: ['scan', 'cheer', 'look'], clipboard: ['cheer', 'look', 'talk'] };
        const o = opts[n.def.idle]; n.gest = o[Math.floor(Math.random() * o.length)]; n.gestT = 1.4;
      }
      if (d < 4.5 || n.talkT > 0) {
        // se gira hacia el jugador y se detiene
        n.speed = 0;
        n.facing = Math.atan2(dx, dz);
      } else if (n.def.patrol) {
        n.along += n.dir * 0.9 * dt;
        if (Math.abs(n.along) > n.def.patrol) { n.dir = (n.dir * -1) as 1 | -1; n.along = Math.sign(n.along) * n.def.patrol; }
        const nx = n.home.x + n.along, r = this.world.resolve(nx, n.home.z, 0.35);
        n.speed = Math.hypot(r.x - n.pos.x, r.z - n.pos.z) / Math.max(dt, 1e-3);
        n.pos = { x: r.x, z: r.z }; n.facing = n.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        n.phase += dt * 6;
      } else {
        n.speed = 0;
        n.facing = Math.sin(n.t * 0.25) > 0.6 ? Math.PI / 2 * Math.sign(Math.sin(n.t * 0.11)) : 0; // mira alrededor de vez en cuando
      }
    }
  }

  chapterLines(n: NpcState, ci: number): Lines { const c = n.def.chapters; return c[Math.min(ci, c.length - 1)]; }
  hasNews(n: NpcState, ci: number) { return !this.heard.has(`${n.def.id}:${Math.min(ci, n.def.chapters.length - 1)}`); }

  /** Devuelve las líneas del capítulo actual y marca el diálogo como escuchado. */
  talk(id: string, ci: number, lang: 'es' | 'en'): { name: string; role: string; lines: string[] } | null {
    const n = this.list.find(x => x.def.id === id); if (!n) return null;
    this.heard.add(`${id}:${Math.min(ci, n.def.chapters.length - 1)}`);
    const lines = this.chapterLines(n, ci)[lang];
    n.talkT = Math.max(4, lines.join(' ').length * 0.055); n.greetT = 1.2;
    return { name: n.def.name[lang], role: n.def.role[lang], lines };
  }

  interactables(): Interactable[] {
    return this.list.map(n => ({ id: n.def.id, kind: 'npc' as const, pos: n.pos, radius: 2.4, label: { es: `Hablar con ${n.def.name.es}`, en: `Talk to ${n.def.name.en}` }, enabled: true }));
  }

  entities(ci: number): Entity[] {
    return this.list.map(n => ({
      x: n.pos.x, z: n.pos.z, r: 2.4,
      draw: (ctx: CanvasRenderingContext2D, t: number) => {
        const dir = dirOf(n.facing);
        const talking = n.talkT > 0;
        // prioridad: saludo → hablar (con gestos) → gesto propio → reposo
        let act = 'none', aT = 0, aD = 2;
        if (n.greetT > 0) { act = 'wave'; aT = n.greetT; aD = 1.6; }
        else if (talking) { act = Math.sin(n.t * 0.9) > 0.75 ? 'examine' : 'talk'; aT = 1; aD = 2; }
        else if (n.gestT > 0) { act = n.gest; aT = n.gestT; aD = 1.4; }
        drawCharacter(ctx, n.pos.x, n.pos.z, {
          ap: n.def.ap, outfit: n.def.outfit, dir, phase: n.phase, speed: n.speed, y: 0, crouch: false, dodge: 0,
          action: act, actionT: aT, actionDur: aD, t: t + n.t * 0.01, scale: 1.45, grounded: true, student: true,
        });
        // puntos de «hablando…»
        if (talking) for (let i = 0; i < 3; i++) { ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * ((Math.floor(t * 4) % 3) === i ? 1 : 0)})`; ctx.beginPath(); ctx.arc(n.pos.x - 0.35 + i * 0.35, n.pos.z - 4.3, 0.12, 0, Math.PI * 2); ctx.fill(); }
        // «!» si tiene algo nuevo que contar en este capítulo
        if (this.hasNews(n, ci) && !talking) {
          const y = n.pos.z - 4.6 + Math.sin(t * 4) * 0.12;
          ctx.fillStyle = '#F2A33A'; ctx.beginPath(); ctx.arc(n.pos.x, y, 0.42, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#1a1028'; ctx.lineWidth = 0.08; ctx.stroke();
          ctx.fillStyle = '#1a1028'; ctx.font = '900 0.6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', n.pos.x, y + 0.03);
        }
      },
    }));
  }
}

function dirOf(f: number): 'down' | 'up' | 'left' | 'right' {
  const a = Math.atan2(Math.sin(f), Math.cos(f));
  if (Math.abs(a) < Math.PI / 4) return 'down';
  if (Math.abs(a) > (3 * Math.PI) / 4) return 'up';
  return a > 0 ? 'right' : 'left';
}
