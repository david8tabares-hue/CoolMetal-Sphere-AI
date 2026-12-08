import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, REGANCHO, momento, pistaVoz } from "../config";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { Chispas, Destello, useGolpe, useSacudida } from "../../serie/componentes/efectos";

const PALABRAS = pistaVoz("regancho").palabras;
/** Golpe cuando la voz dice "saltan"; las palabras entran al ritmo medio de la voz. */
export const IMPACTO_REGANCHO = momento("regancho", "saltan");
const ESCALONADO = Math.round((IMPACTO_REGANCHO - momento("regancho", "el")) / (PALABRAS.length - 1));
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Re-gancho (retención): alerta roja + frase corta antes del último paso. La música se queda sin batería. */
export const Regancho: React.FC<{ duracion: number }> = ({ duracion }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sacudida = useSacudida([IMPACTO_REGANCHO], 26);
  const golpe = useGolpe([IMPACTO_REGANCHO], 1.25);
  const t = frame - IMPACTO_REGANCHO;
  const glitch = t >= 0 && t < 14 ? (1 - t / 14) * 16 * (t % 2 ? 1 : -1) : 0;
  const alerta = spring({ frame, fps, config: { damping: 7, mass: 0.5 } });
  // Fondo rojo que late (alarma) y se intensifica con el golpe.
  const latido = 0.22 + 0.12 * Math.max(0, Math.sin((frame / 10) * Math.PI)) + interpolate(t, [0, 3, 18], [0, 0.35, 0], clamp);

  return (
    <Escena duracion={duracion} fundidoSalida={false}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 45%, rgba(255,46,77,${latido}), transparent 70%)` }} />
      <div style={{ position: "absolute", inset: 0, transform: sacudida }}>
        <ZonaSegura gap={70}>
          <svg viewBox="0 0 200 180" style={{ width: 260, transform: `scale(${alerta}) rotate(${(1 - alerta) * 40}deg)` }}>
            <path d="M 100 12 L 190 168 L 10 168 Z" fill={COLORES.alerta} stroke={COLORES.texto} strokeWidth={10} strokeLinejoin="round"
              style={{ filter: `drop-shadow(0 0 24px ${COLORES.alerta})` }} />
            <rect x={91} y={62} width={18} height={60} rx={9} fill={COLORES.texto} />
            <circle cx={100} cy={142} r={11} fill={COLORES.texto} />
          </svg>
          <TextoCinetico
            texto={REGANCHO.texto}
            resaltar={REGANCHO.resaltar}
            tamano={104}
            escalonado={ESCALONADO}
            transformResaltado={`scale(${golpe})`}
            sombraResaltado={glitch ? `${glitch}px 0 0 ${COLORES.alerta}, ${-glitch}px 0 0 ${COLORES.cian}` : undefined}
          />
        </ZonaSegura>
        <Chispas en={IMPACTO_REGANCHO} x={540} y={1150} semilla="regancho" fuerza={36}
          colores={[COLORES.alerta, COLORES.secundario, COLORES.texto]} />
      </div>
      <Destello impactos={[IMPACTO_REGANCHO]} maximo={0.35} />
    </Escena>
  );
};
