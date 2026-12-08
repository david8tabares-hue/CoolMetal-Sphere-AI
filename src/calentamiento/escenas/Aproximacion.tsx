import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
import { COLORES, PASOS, STICKERS, inicioVoz, momento, pistaVoz } from "../config";
import { Sticker } from "../../serie/componentes/Sticker";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { InsigniaPaso } from "../../serie/componentes/InsigniaPaso";
import { ALTO_SUBTITULOS, Subtitulos } from "../../serie/componentes/Subtitulos";

const PASO = PASOS.aproximacion;
const N = PASO.discos.length;
// La primera serie entra con "poco peso" y la última con "a poco": las intermedias se reparten entre ambas.
const PRIMERA = momento("aproximacion", "poco", 0);
const ULTIMA = momento("aproximacion", "poco", 2);
export const ENTRADAS_SERIES = PASO.discos.map((_, i) => Math.round(PRIMERA + ((ULTIMA - PRIMERA) * i) / (N - 1)));
export const SUBELO = momento("aproximacion", "súbelo");

const DISCO = { ancho: 150, alto: 52, hueco: 8 };
const ALTO_COLUMNA = Math.max(...PASO.discos) * (DISCO.alto + DISCO.hueco) + 40;

/** Escena 5: paso 3, series de aproximación con cada vez más discos (ilustrativo, sin cargas reales). */
export const Aproximacion: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flecha = interpolate(frame, [SUBELO, SUBELO + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const trazo = evolvePath(flecha, "M 40 250 C 240 230 480 150 700 30");

  return (
    <Escena duracion={duracion} fundidoSalida={false}>
      <ZonaSegura gap={30} abajoExtra={ALTO_SUBTITULOS}>
        <InsigniaPaso numero={PASO.numero} inicio={2} />
        <TextoCinetico texto={PASO.titulo} resaltar={PASO.titulo} tamano={100} inicio={momento("aproximacion", "aproximación") - 4} />
        <div style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 30, height: ALTO_COLUMNA, marginTop: 20 }}>
          {PASO.discos.map((discos, i) => {
            const en = ENTRADAS_SERIES[i];
            return (
              <div key={i} style={{ position: "relative", width: DISCO.ancho, display: "flex", flexDirection: "column-reverse", alignItems: "center", gap: DISCO.hueco }}>
                {/* Barra vertical (el eje donde se apilan los discos) */}
                <div style={{ position: "absolute", bottom: 0, width: 16, height: ALTO_COLUMNA - 10, borderRadius: 8, background: "rgba(255,255,255,0.18)" }} />
                {Array.from({ length: discos }).map((_, d) => {
                  const s = spring({ frame: frame - en - d * 3, fps, config: { damping: 11, mass: 0.5 } });
                  return (
                    <div
                      key={d}
                      style={{
                        width: DISCO.ancho - d * 8,
                        height: DISCO.alto,
                        borderRadius: 16,
                        background: d % 2 ? COLORES.secundario : COLORES.primario,
                        boxShadow: `0 0 24px ${d % 2 ? "rgba(255,210,63,0.5)" : "rgba(255,90,31,0.5)"}`,
                        opacity: Math.min(1, s * 2),
                        transform: `translateY(${(1 - s) * -260 + Math.sin((frame + i * 7) / 10) * 3}px)`,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
          {/* Flecha que sube, al decir "súbelo" */}
          <svg viewBox="0 0 740 280" style={{ position: "absolute", left: -10, top: -20, width: 740, height: 280, overflow: "visible" }}>
            <path d="M 40 250 C 240 230 480 150 700 30" fill="none" stroke={COLORES.cian} strokeWidth={14} strokeLinecap="round"
              strokeDasharray={trazo.strokeDasharray} strokeDashoffset={trazo.strokeDashoffset} style={{ filter: `drop-shadow(0 0 14px ${COLORES.cian})` }} />
            <path d="M 664 22 L 712 24 L 694 68" fill="none" stroke={COLORES.cian} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={flecha > 0.95 ? 1 : 0} />
          </svg>
        </div>
        <div style={{ marginTop: 16 }}>
          <TextoCinetico texto={PASO.nota} resaltar="poco a poco" tamano={72} inicio={SUBELO} escalonado={4} />
        </div>
      </ZonaSegura>
      <Sticker texto={STICKERS.aproximacion.texto} en={momento("aproximacion", STICKERS.aproximacion.palabra)} x={760} y={1215} giro={-6} hasta={SUBELO}
        fondo={COLORES.alerta} color={COLORES.texto} />
      <Subtitulos bloques={pistaVoz("aproximacion").subtitulos} desde={inicioVoz("aproximacion")} />
    </Escena>
  );
};
