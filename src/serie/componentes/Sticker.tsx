import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORES, FUENTE, TEXTO_MIN } from "../tema";

/**
 * Sticker inclinado tipo redes (retención): entra con rebote, se balancea y opcionalmente se va.
 * Posición absoluta por su centro (x, y en px del lienzo 1080×1920).
 */
export const Sticker: React.FC<{
  texto: string;
  en: number;
  x: number;
  y: number;
  giro?: number;
  hasta?: number;
  fondo?: string;
  color?: string;
  tamano?: number;
}> = ({ texto, en, x, y, giro = -6, hasta, fondo = COLORES.texto, color = COLORES.fondo, tamano = TEXTO_MIN }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < en) return null;
  const s = spring({ frame: frame - en, fps, config: { damping: 8, mass: 0.6 } });
  const salida = hasta === undefined ? 1 : interpolate(frame, [hasta - 8, hasta], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const balanceo = Math.sin((frame - en) / 9) * 2.5;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${giro + balanceo}deg) scale(${interpolate(s, [0, 1], [2.4, 1]) * (0.7 + 0.3 * salida)})`,
        opacity: Math.min(1, s * 3) * salida,
        padding: "10px 30px",
        borderRadius: 18,
        background: fondo,
        color,
        fontFamily: FUENTE,
        fontWeight: 800,
        fontSize: tamano,
        whiteSpace: "nowrap",
        boxShadow: `0 10px 0 rgba(0,0,0,0.35), 0 0 40px ${fondo}66`,
        pointerEvents: "none",
      }}
    >
      {texto}
    </div>
  );
};
