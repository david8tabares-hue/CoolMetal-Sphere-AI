import React from "react";
import { CIERRE, FPS, FRAMES_PUENTE_BUCLE, FRAMES_SALIDA_CIERRE, inicioVoz, momento, pistaVoz } from "../config";
import { CierreSerie } from "../../serie/componentes/CierreSerie";

const PALABRAS = pistaVoz("cierre").palabras;
const FRASE = PALABRAS.slice(0, CIERRE.mensaje.split(" ").length);
/** El mensaje aparece al ritmo medio de la voz; el CTA, al decir "Guárdalo". */
const ESCALONADO = Math.round(((FRASE[FRASE.length - 1].inicio - FRASE[0].inicio) * FPS) / (FRASE.length - 1));
const INICIO = inicioVoz("cierre") + Math.round(FRASE[0].inicio * FPS);
export const CTA = momento("cierre", "guárdalo");

/** Escena 6: frase de cierre + CTA. Se desvanece y da paso al gancho (bucle). */
export const Cierre: React.FC<{ duracion: number }> = ({ duracion }) => (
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
);
