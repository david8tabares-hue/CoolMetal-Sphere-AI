import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import {
  DURACION_TOTAL_FRAMES,
  ESCENAS,
  FRAMES_BARRIDO,
  FRAMES_PUENTE_BUCLE,
  GANCHO_ACTIVO,
  ORDEN,
  PROGRESO,
  RECURSOS,
  STICKERS,
  VOLUMEN_VOZ,
  momento,
  inicioVoz,
  pistaVoz,
  seg,
} from "./config";
import { Fondo } from "../serie/componentes/Fondo";
import { InsigniaSerie } from "../serie/componentes/InsigniaSerie";
import { Barrido } from "../serie/componentes/efectos";
import { PuenteBucle } from "../serie/componentes/PuenteBucle";
import { PistaSonido, type TipoEfecto } from "../serie/componentes/PistaSonido";
import { Gancho, IMPACTOS_GANCHO } from "./escenas/Gancho";
import { Porque, TRES } from "./escenas/Porque";
import { Movilidad, ENTRADAS_ZONAS } from "./escenas/Movilidad";
import { Activacion, ENTRADAS_OPCIONES } from "./escenas/Activacion";
import { Aproximacion, ENTRADAS_SERIES } from "./escenas/Aproximacion";
import { Cierre, CTA, PREGUNTA } from "./escenas/Cierre";
import { Regancho, IMPACTO_REGANCHO } from "./escenas/Regancho";
import { CamaraViva } from "../serie/componentes/CamaraViva";
import { ProgresoPasos } from "../serie/componentes/ProgresoPasos";

export type CalentamientoProps = { indiceGancho: number };

const CORTES = ORDEN.slice(1).map((e) => ESCENAS[e].desde);
const pops = (escena: keyof typeof ESCENAS, frames: readonly number[]) =>
  frames.map((f): [TipoEfecto, number] => ["pop", ESCENAS[escena].desde + f]);

/** Efectos de sonido en los mismos frames que las animaciones (y que las palabras de la voz). */
const EFECTOS: [TipoEfecto, number][] = [
  ...CORTES.map((c): [TipoEfecto, number] => ["whoosh", c - FRAMES_BARRIDO / 2]),
  ...IMPACTOS_GANCHO.map((f): [TipoEfecto, number] => ["golpe", ESCENAS.gancho.desde + f]),
  ["golpe", ESCENAS.porque.desde + TRES],
  ...pops("movilidad", ENTRADAS_ZONAS),
  ...pops("activacion", ENTRADAS_OPCIONES),
  ...pops("aproximacion", ENTRADAS_SERIES),
  ["golpe", ESCENAS.regancho.desde + IMPACTO_REGANCHO],
  // Stickers de retención: cada uno entra con un "pop".
  ["pop", ESCENAS.gancho.desde + STICKERS.gancho.en],
  ["pop", ESCENAS.movilidad.desde + momento("movilidad", STICKERS.movilidad.palabra)],
  ["pop", ESCENAS.aproximacion.desde + momento("aproximacion", STICKERS.aproximacion.palabra)],
  ["golpe", ESCENAS.cierre.desde + CTA + 4],
  ["pop", ESCENAS.cierre.desde + PREGUNTA],
];

const FRAMES_BEAT = 15; // 120 BPM a 30 fps: la cámara late con la música
const TRAMOS_PROGRESO = PROGRESO.pasos.map((p) => ({ desde: ESCENAS[p].desde, hasta: ESCENAS[p].desde + ESCENAS[p].duracion }));

/** Tramos (frames globales) en los que habla la voz → la música baja (ducking). */
const tramosVoz = (indiceGancho: number) =>
  ORDEN.map((e) => {
    const p = pistaVoz(e, indiceGancho).palabras;
    const ini = ESCENAS[e].desde + inicioVoz(e) + seg(p[0].inicio);
    return [ini, ESCENAS[e].desde + inicioVoz(e) + seg(p[p.length - 1].fin)] as const;
  });
const RAMPA = 8;

export const CalentamientoPrevio: React.FC<CalentamientoProps> = ({ indiceGancho = GANCHO_ACTIVO }) => {
  const tramos = tramosVoz(indiceGancho);
  const volumenMusica = (f: number) => {
    const voz = Math.max(
      ...tramos.map(([a, b]) => interpolate(f, [a - RAMPA, a, b, b + RAMPA * 2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
    );
    return interpolate(voz, [0, 1], [RECURSOS.volumenMusica, RECURSOS.volumenMusicaConVoz]);
  };

  return (
    <AbsoluteFill>
      <Fondo />
      <PistaSonido recursos={{ ...RECURSOS, volumenMusica }} efectos={EFECTOS} />
      {ORDEN.map((e) => (
        <Sequence key={e} name={`voz ${e}`} from={ESCENAS[e].desde + inicioVoz(e)} durationInFrames={ESCENAS[e].duracion - inicioVoz(e)} layout="none">
          <Audio src={staticFile(pistaVoz(e, indiceGancho).audio)} volume={VOLUMEN_VOZ} />
        </Sequence>
      ))}

      <CamaraViva framesBeat={FRAMES_BEAT} desde={ESCENAS.porque.desde} hasta={DURACION_TOTAL_FRAMES - FRAMES_PUENTE_BUCLE}>
      <Sequence name="1 · Gancho" from={ESCENAS.gancho.desde} durationInFrames={ESCENAS.gancho.duracion}>
        <Gancho duracion={ESCENAS.gancho.duracion} indice={indiceGancho} />
      </Sequence>
      <Sequence name="2 · Por qué" from={ESCENAS.porque.desde} durationInFrames={ESCENAS.porque.duracion}>
        <Porque duracion={ESCENAS.porque.duracion} />
      </Sequence>
      <Sequence name="3 · Movilidad" from={ESCENAS.movilidad.desde} durationInFrames={ESCENAS.movilidad.duracion}>
        <Movilidad duracion={ESCENAS.movilidad.duracion} />
      </Sequence>
      <Sequence name="4 · Activación" from={ESCENAS.activacion.desde} durationInFrames={ESCENAS.activacion.duracion}>
        <Activacion duracion={ESCENAS.activacion.duracion} />
      </Sequence>
      <Sequence name="5 · Re-gancho" from={ESCENAS.regancho.desde} durationInFrames={ESCENAS.regancho.duracion}>
        <Regancho duracion={ESCENAS.regancho.duracion} />
      </Sequence>
      <Sequence name="6 · Aproximación" from={ESCENAS.aproximacion.desde} durationInFrames={ESCENAS.aproximacion.duracion}>
        <Aproximacion duracion={ESCENAS.aproximacion.duracion} />
      </Sequence>
      <Sequence name="7 · Cierre" from={ESCENAS.cierre.desde} durationInFrames={ESCENAS.cierre.duracion}>
        <Cierre duracion={ESCENAS.cierre.duracion} />
      </Sequence>
      </CamaraViva>
      <Sequence name="Puente de bucle" from={DURACION_TOTAL_FRAMES - FRAMES_PUENTE_BUCLE} durationInFrames={FRAMES_PUENTE_BUCLE}>
        <PuenteBucle duracion={FRAMES_PUENTE_BUCLE}>
          <Gancho duracion={ESCENAS.gancho.duracion} indice={indiceGancho} />
        </PuenteBucle>
      </Sequence>

      <InsigniaSerie />
      <ProgresoPasos tramos={TRAMOS_PROGRESO} aparece={ESCENAS.movilidad.desde} desaparece={ESCENAS.cierre.desde + 6} />
      {CORTES.map((c) => (
        <Sequence key={c} name="Barrido" from={c - FRAMES_BARRIDO / 2} durationInFrames={FRAMES_BARRIDO}>
          <Barrido duracion={FRAMES_BARRIDO} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
