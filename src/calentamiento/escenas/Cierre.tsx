import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CIERRE, COLORES, FPS, FRAMES_PUENTE_BUCLE, FRAMES_SALIDA_CIERRE, STICKERS, inicioVoz, momento, pistaVoz } from "../config";
import { CierreSerie } from "../../serie/componentes/CierreSerie";
import { Sticker } from "../../serie/componentes/Sticker";

const PALABRAS = pistaVoz("cierre").palabras;
const FRASE = PALABRAS.slice(0, CIERRE.mensaje.split(" ").length);
/** El mensaje aparece al ritmo medio de la voz; el CTA, al decir "Guárdalo". */
const ESCALONADO = Math.round(((FRASE[FRASE.length - 1].inicio - FRASE[0].inicio) * FPS) / (FRASE.length - 1));
const INICIO = inicioVoz("cierre") + Math.round(FRASE[0].inicio * FPS);
export const CTA = momento("cierre", "guárdalo");
/** Pregunta para comentarios (engagement), justo después del CTA. */
export const PREGUNTA = momento("cierre", STICKERS.cierre.palabra) + 10;

/** Escena final: frase + CTA + pregunta. Se desvanece y da paso al gancho (bucle). */
export const Cierre: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const fin = duracion - FRAMES_PUENTE_BUCLE;
  const salida = interpolate(frame, [fin - FRAMES_SALIDA_CIERRE, fin], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <CierreSerie
        duracion={duracion}
        datos={CIERRE}
        ctaEn={CTA}
        framesPuente={FRAMES_PUENTE_BUCLE}
        framesSalida={FRAMES_SALIDA_CIERRE}
        tamanoMensaje={84}
        escalonado={ESCALONADO}
        inicio={INICIO}
      />
      <AbsoluteFill style={{ opacity: salida }}>
        <Sticker texto={STICKERS.cierre.texto} en={PREGUNTA} x={540} y={1400} giro={-4} fondo={COLORES.secundario} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
