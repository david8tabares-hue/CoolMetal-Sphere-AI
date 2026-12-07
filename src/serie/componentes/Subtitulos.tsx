import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, FUENTE, TEXTO_MIN, ZONA_SEGURA } from "../tema";

type Palabra = { texto: string; inicio: number; fin: number };
type Bloque = { inicio: number; fin: number; palabras: Palabra[] };

/** Alto reservado para los subtítulos encima de la zona inferior (usar como `abajoExtra` en ZonaSegura). */
export const ALTO_SUBTITULOS = 220;

/**
 * Subtítulos tipo karaoke de la voz en off: muestra el bloque que se está diciendo,
 * la palabra actual en amarillo y las siguientes atenuadas. Tiempos en segundos
 * relativos al inicio de la pista de voz; `desde` = frame local en que empieza la voz.
 */
export const Subtitulos: React.FC<{ bloques: Bloque[]; desde: number; tamano?: number }> = ({
  bloques,
  desde,
  tamano = TEXTO_MIN,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame - desde) / fps;
  // Bloque activo: el último que ya empezó (se mantiene hasta que empieza el siguiente).
  let i = -1;
  for (let k = 0; k < bloques.length; k++) if (t >= bloques[k].inicio - 0.05) i = k;
  if (i < 0) return null;
  const b = bloques[i];
  const ultimo = i === bloques.length - 1;
  // El último bloque se desvanece poco después de la última palabra.
  const salida = ultimo ? interpolate(t, [b.fin + 0.5, b.fin + 0.8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const entrada = spring({ frame: frame - desde - Math.round(b.inicio * fps), fps, config: { damping: 14, mass: 0.5 } });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: ZONA_SEGURA.abajo,
        paddingLeft: ZONA_SEGURA.izquierda,
        paddingRight: ZONA_SEGURA.derecha,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          height: ALTO_SUBTITULOS - 40,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: tamano * 0.3,
            padding: "14px 30px",
            borderRadius: 26,
            background: "rgba(10,10,20,0.62)",
            fontFamily: FUENTE,
            fontWeight: 800,
            fontSize: tamano,
            lineHeight: 1.2,
            textAlign: "center",
            opacity: salida * Math.min(1, entrada * 1.5),
            transform: `translateY(${(1 - entrada) * 30}px) scale(${interpolate(entrada, [0, 1], [0.9, 1])})`,
          }}
        >
          {b.palabras.map((w, k) => {
            const dicha = t >= w.inicio;
            // Solo una palabra activa: desde su inicio hasta que empieza la siguiente (o poco después de acabar).
            const siguiente = b.palabras[k + 1];
            const actual = dicha && (siguiente ? t < siguiente.inicio : t < w.fin + 0.3 || !ultimo);
            return (
              <span
                key={k}
                style={{
                  display: "inline-block",
                  color: actual ? COLORES.secundario : COLORES.texto,
                  opacity: dicha ? 1 : 0.42,
                  transform: `translateY(${actual ? -4 : 0}px)`,
                }}
              >
                {w.texto}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
