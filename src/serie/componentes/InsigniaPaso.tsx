import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, TEXTO_MIN } from "../tema";

/** Etiqueta "PASO N" que entra con rebote. */
export const InsigniaPaso: React.FC<{ numero: number; inicio?: number }> = ({ numero, inicio = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - inicio, fps, config: { damping: 10, mass: 0.6 } });
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 18,
        padding: "8px 34px",
        borderRadius: 999,
        background: `linear-gradient(135deg, ${COLORES.primario}, ${COLORES.alerta})`,
        boxShadow: `0 0 40px ${COLORES.primario}`,
        fontSize: TEXTO_MIN,
        fontWeight: 800,
        letterSpacing: 4,
        opacity: Math.min(1, s * 2),
        transform: `scale(${interpolate(s, [0, 1], [0.3, 1])}) rotate(${(1 - s) * -12}deg)`,
      }}
    >
      PASO <span style={{ color: COLORES.secundario }}>{numero}</span>
    </div>
  );
};
