import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, PASOS, inicioVoz, momento, pistaVoz } from "../config";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { InsigniaPaso } from "../../serie/componentes/InsigniaPaso";
import { ALTO_SUBTITULOS, Subtitulos } from "../../serie/componentes/Subtitulos";
import { Chispas } from "../../serie/componentes/efectos";
import { Banda } from "../componentes/Banda";

const PASO = PASOS.activacion;
/** La banda empieza a estirarse al decir "despierta"; las opciones entran al nombrarlas. */
export const DESPIERTA = momento("activacion", "despierta");
export const ENTRADAS_OPCIONES = PASO.opciones.map((o) => momento("activacion", o.palabra));
const PERIODO = 36; // frames por estiramiento (lento y controlado)

/** Escena 4: paso 2, activación sin peso o con banda. */
export const Activacion: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = Math.max(0, frame - DESPIERTA);
  const tension = frame < DESPIERTA ? 0 : Easing.inOut(Easing.sin)(0.5 - 0.5 * Math.cos((t / PERIODO) * Math.PI * 2));

  return (
    <Escena duracion={duracion} fundidoSalida={false}>
      <ZonaSegura gap={34} abajoExtra={ALTO_SUBTITULOS}>
        <InsigniaPaso numero={PASO.numero} inicio={2} />
        <TextoCinetico texto={PASO.titulo} resaltar={PASO.titulo} tamano={110} inicio={momento("activacion", "activación") - 4} />
        <div style={{ margin: "10px 0" }}>
          <Banda tension={tension} ancho={780} />
        </div>
        <TextoCinetico texto={PASO.nota} tamano={64} peso={600} inicio={DESPIERTA} escalonado={4} />
        <div style={{ position: "relative", display: "flex", gap: 26, marginTop: 10 }}>
          {PASO.opciones.map((o, i) => {
            const s = spring({ frame: frame - ENTRADAS_OPCIONES[i], fps, config: { damping: 9, mass: 0.6 } });
            return (
              <div
                key={o.texto}
                style={{
                  padding: "14px 32px",
                  borderRadius: 999,
                  fontSize: 62,
                  fontWeight: 800,
                  color: COLORES.fondo,
                  background: i ? COLORES.primario : COLORES.secundario,
                  whiteSpace: "nowrap",
                  opacity: Math.min(1, s * 2),
                  transform: `scale(${interpolate(s, [0, 1], [0.2, 1])})`,
                }}
              >
                {o.texto}
              </div>
            );
          })}
          <Chispas en={ENTRADAS_OPCIONES[1]} x={560} y={50} semilla="banda" cantidad={16} />
        </div>
      </ZonaSegura>
      <Subtitulos bloques={pistaVoz("activacion").subtitulos} desde={inicioVoz("activacion")} />
    </Escena>
  );
};
