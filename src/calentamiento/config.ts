// ─────────────────────────────────────────────────────────────
// Configuración central del video "Calentamiento en 3 pasos" (con voz en off).
// Textos en pantalla, ganchos, pasos y recursos.
//
// La voz y sus tiempos vienen de voz.generated.json (NO editar a mano):
//   1. Edita el guion hablado en src/calentamiento/guion.json
//   2. python3 scripts/generar_voz.py
//   3. python3 scripts/generar_audio.py --json src/calentamiento/voz.generated.json
// Las duraciones de las escenas se ajustan solas a la voz.
//
// Colores de marca, fuente, zona segura y nombre de la serie: src/serie/tema.ts
// ─────────────────────────────────────────────────────────────
import VOZ from "./voz.generated.json";

export * from "../serie/tema";

// ── Formato ──────────────────────────────────────────────────
export const FPS = 30;
export const ANCHO = 1080;
export const ALTO = 1920;
export const seg = (segundos: number) => Math.round(segundos * FPS);

// ── Escenas (duración = voz + margen, redondeada al beat de la música) ──
export const ORDEN = ["gancho", "porque", "movilidad", "activacion", "regancho", "aproximacion", "cierre"] as const;
export type NombreEscena = (typeof ORDEN)[number];

export const FRAMES_PUENTE_BUCLE = 12;
export const FRAMES_SALIDA_CIERRE = 10;

export const ESCENAS = (() => {
  let desde = 0;
  const res = {} as Record<NombreEscena, { desde: number; duracion: number }>;
  for (const nombre of ORDEN) {
    const duracion = seg(VOZ.duraciones[nombre]);
    res[nombre] = { desde, duracion };
    desde += duracion;
  }
  return res;
})();
export const DURACION_TOTAL_FRAMES = ESCENAS.cierre.desde + ESCENAS.cierre.duracion; // 40 s = 1200 frames

// ── Voz en off ───────────────────────────────────────────────
export type Palabra = { texto: string; inicio: number; fin: number };
export type BloqueSubtitulo = { inicio: number; fin: number; palabras: Palabra[] };
type PistaVoz = { audio: string; duracionAudio: number; palabras: Palabra[]; subtitulos: BloqueSubtitulo[] };
const PISTAS = VOZ.escenas as Record<string, PistaVoz>;

/** Clave de la pista de voz de cada escena (el gancho depende de la variante). */
export const claveVoz = (escena: NombreEscena, indiceGancho = 0) =>
  escena === "gancho" ? `gancho${indiceGancho}` : escena;
export const pistaVoz = (escena: NombreEscena, indiceGancho = 0): PistaVoz => PISTAS[claveVoz(escena, indiceGancho)];

/** Frame (local de la escena) en el que empieza la voz. Gancho y re-gancho empiezan en 0 (golpe directo). */
export const inicioVoz = (escena: NombreEscena) => seg((VOZ.entradas as Record<string, number>)[escena] ?? VOZ.entrada);

const normalizar = (s: string) => s.toLowerCase().replace(/[¿¡?!.,:;]/g, "");
/**
 * Frame local en el que se pronuncia `palabra` dentro de la escena (para sincronizar visuales con la voz).
 * Falla al renderizar si la palabra ya no está en el guion, para no desincronizar en silencio.
 */
export const momento = (escena: NombreEscena, palabra: string, aparicion = 0) => {
  const lista = pistaVoz(escena).palabras.filter((w) => normalizar(w.texto) === normalizar(palabra));
  const w = lista[aparicion];
  if (!w) throw new Error(`La palabra "${palabra}" no está en la voz de "${escena}". Revisa guion.json.`);
  return inicioVoz(escena) + seg(w.inicio);
};

export const VOLUMEN_VOZ = 1;

// ── Textos en pantalla (≥ 60 px) ─────────────────────────────
// Cada gancho tiene su propia pista de voz (gancho0, gancho1, gancho2 en guion.json).
export const GANCHOS = [
  { texto: "¿Entrenas pesado sin calentar?", resaltar: "sin calentar" },
  { texto: "Calentar no es perder el tiempo", resaltar: "no es perder" },
  { texto: "El paso que casi todos se saltan", resaltar: "se saltan" },
] as const;
export const GANCHO_ACTIVO = 0;

/** Re-gancho a mitad de video (retención): misma frase que la voz. */
export const REGANCHO = { texto: "El paso que casi todos se saltan", resaltar: "se saltan", aviso: "OJO" };

/**
 * Stickers de retención (texto ≥ 60 px). `escena` + `palabra` = aparece cuando la voz dice esa palabra;
 * `en` = frame local fijo. Son frases de ánimo/curiosidad, no datos.
 */
export const STICKERS = {
  gancho: { texto: "Mira el paso 3", en: 22 },
  movilidad: { texto: "Sin prisa", palabra: "calma" },
  aproximacion: { texto: "No te lo saltes", palabra: "empieza" },
  cierre: { texto: "¿Cuál te saltabas tú?", palabra: "guárdalo" },
} as const;

/** Barra de progreso de los 3 pasos (visible de "movilidad" a "aproximación"): engancha hasta el final. */
export const PROGRESO = { pasos: ["movilidad", "activacion", "aproximacion"] as const };

export const PORQUE_TEXTO = { titulo: "Prepara tu cuerpo para lo que viene", resaltar: "tu cuerpo" };

export const PASOS = {
  movilidad: {
    numero: 1,
    titulo: "Movilidad",
    nota: "Con calma",
    /** Cada zona aparece cuando la voz la nombra. */
    zonas: ["Hombros", "Cadera", "Tobillos"],
  },
  activacion: {
    numero: 2,
    titulo: "Activación",
    nota: "Los músculos que vas a usar",
    opciones: [
      { texto: "Sin peso", palabra: "peso" },
      { texto: "Con banda", palabra: "banda" },
    ],
  },
  aproximacion: {
    numero: 3,
    titulo: "Aproximación",
    nota: "Sube poco a poco",
    /** Discos por serie (solo ilustrativo: más discos = más peso; no son cargas reales). */
    discos: [1, 2, 3, 4],
  },
} as const;

export const CIERRE = {
  mensaje: "Unos minutos bien usados valen más que una serie mal hecha",
  resaltar: "bien usados",
  cta: "Guárdalo para tu próximo entreno",
  ctaIcono: "📌",
  /** Opcional: p. ej. "Usa el código itsdavid26". null = no se muestra. */
  codigo: null as string | null,
};

// ── Recursos (en /public) ────────────────────────────────────
export const RECURSOS = {
  /** Música original: python3 scripts/generar_audio.py --json src/calentamiento/voz.generated.json */
  musica: "audio/musica-calentamiento.mp3" as string | null,
  /** Volumen de la música sola y mientras habla la voz (ducking). */
  volumenMusica: 0.32,
  volumenMusicaConVoz: 0.11,
  efectos: {
    whoosh: "audio/whoosh.mp3",
    golpe: "audio/golpe.mp3",
    pop: "audio/pop.mp3",
  } as { whoosh: string; golpe: string; pop: string } | null,
  volumenEfectos: { whoosh: 0.25, golpe: 0.28, pop: 0.18 },
};
