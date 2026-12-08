import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, PORQUE_TEXTO, momento, pistaVoz, inicioVoz } from "../config";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { ALTO_SUBTITULOS, Subtitulos } from "../../serie/componentes/Subtitulos";
import { Chispas, useSacudida } from "../../serie/componentes/efectos";
import { Termometro } from "../componentes/Termometro";

// Sincronizado con la voz: el termómetro se calienta mientras dice "prepara… viene"
// y los tres pasos aparecen al decir "tres".
export const CALOR = { inicio: momento("porque", "prepara"), fin: momento("porque", "viene") + 8 };
export const TRES = momento("porque", "tres");
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Escena 2: por qué calentar → termómetro de frío a caliente + "3 pasos". */
export const Porque: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nivel = interpolate(frame, [CALOR.inicio, CALOR.fin], [0.08, 0.92], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const sacudida = useSacudida([TRES], 14);

  return (
    <Escena duracion={duracion} fundidoSalida={false}>
      <div style={{ position: "absolute", inset: 0, transform: sacudida }}>
        <ZonaSegura gap={60} abajoExtra={ALTO_SUBTITULOS}>
          <TextoCinetico texto={PORQUE_TEXTO.titulo} resaltar={PORQUE_TEXTO.resaltar} tamano={84} inicio={4} />
          <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
            <Termometro nivel={nivel} alto={480} brillo={0.6 + nivel} />
            <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
              {[1, 2, 3].map((n, i) => {
                const s = spring({ frame: frame - (TRES + i * 4), fps, config: { damping: 9, mass: 0.6 } });
                return (
                  <div
                    key={n}
                    style={{
                      width: 130,
                      height: 130,
                      borderRadius: 999,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 80,
                      fontWeight: 800,
                      color: COLORES.fondo,
                      background: COLORES.secundario,
                      boxShadow: `0 0 36px rgba(255,210,63,0.6)`,
                      opacity: Math.min(1, s * 2),
                      transform: `scale(${s * (1 + 0.05 * Math.max(0, Math.sin((frame - TRES - i * 5) / 5)))}) rotate(${(1 - s) * 90}deg)`,
                    }}
                  >
                    {n}
                  </div>
                );
              })}
            </div>
          </div>
        </ZonaSegura>
        <Chispas en={TRES} x={700} y={1000} semilla="tres-pasos" />
      </div>
      <Subtitulos bloques={pistaVoz("porque").subtitulos} desde={inicioVoz("porque")} />
    </Escena>
  );
};
