import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, PASOS, STICKERS, inicioVoz, momento, pistaVoz } from "../config";
import { Sticker } from "../../serie/componentes/Sticker";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { InsigniaPaso } from "../../serie/componentes/InsigniaPaso";
import { ALTO_SUBTITULOS, Subtitulos } from "../../serie/componentes/Subtitulos";
import { GiroSuave } from "../componentes/GiroSuave";

const PASO = PASOS.movilidad;
/** Cada tarjeta entra cuando la voz nombra la zona. */
export const ENTRADAS_ZONAS = PASO.zonas.map((z) => momento("movilidad", z));

/** Escena 3: paso 1, movilidad de hombros, cadera y tobillos. */
export const Movilidad: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <Escena duracion={duracion} fundidoSalida={false}>
      <ZonaSegura gap={34} abajoExtra={ALTO_SUBTITULOS}>
        <InsigniaPaso numero={PASO.numero} inicio={2} />
        <TextoCinetico texto={PASO.titulo} resaltar={PASO.titulo} tamano={110} inicio={momento("movilidad", "movilidad") - 4} />
        <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 16, width: 700 }}>
          {PASO.zonas.map((zona, i) => {
            const en = ENTRADAS_ZONAS[i];
            const s = spring({ frame: frame - en, fps, config: { damping: 12, mass: 0.6 } });
            const activa = interpolate(frame, [en, en + 6, en + 24], [0, 1, 0.35], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div
                key={zona}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 34,
                  padding: "20px 36px",
                  borderRadius: 30,
                  background: COLORES.superficie,
                  border: `4px solid rgba(61,245,255,${0.25 + activa * 0.75})`,
                  boxShadow: `0 0 ${activa * 50}px rgba(61,245,255,0.6)`,
                  opacity: Math.min(1, s * 2),
                  transform: `translateX(${(1 - s) * (i % 2 ? 300 : -300)}px) translateY(${Math.sin((frame + i * 9) / 11) * 5}px)`,
                }}
              >
                {/* Gira despacio y sin parar: "con calma". */}
                <GiroSuave angulo={(frame - en) * 4} tamano={110} />
                <span style={{ fontSize: 80, fontWeight: 800 }}>{zona}</span>
              </div>
            );
          })}
        </div>
      </ZonaSegura>
      <Sticker texto={STICKERS.movilidad.texto} en={momento("movilidad", STICKERS.movilidad.palabra)} x={760} y={1245} giro={-6} hasta={ENTRADAS_ZONAS[2]} fondo={COLORES.cian} />
      <Subtitulos bloques={pistaVoz("movilidad").subtitulos} desde={inicioVoz("movilidad")} />
    </Escena>
  );
};
