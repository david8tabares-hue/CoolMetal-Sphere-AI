import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Cámara que nunca está quieta: deriva lenta + pequeño "latido" en cada beat de la música.
 * La deriva vale 0 en el primer y el último frame (no rompe el bucle); el latido solo
 * suena entre `desde` y `hasta`.
 */
export const CamaraViva: React.FC<{
  children: React.ReactNode;
  framesBeat: number;
  desde: number;
  hasta: number;
  latido?: number;
  deriva?: number;
}> = ({ children, framesBeat, desde, hasta, latido = 0.014, deriva = 14 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const fase = (frame / durationInFrames) * Math.PI * 2;
  const x = Math.sin(fase * 2) * deriva;
  const y = Math.sin(fase * 3) * deriva * 0.6;
  const r = Math.sin(fase * 2) * 0.35;
  const dentro = frame >= desde && frame < hasta;
  const pulso = dentro ? latido * Math.exp(-((frame - desde) % framesBeat) / 4) : 0;
  return (
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${1 + Math.abs(Math.sin(fase)) * 0.02 + pulso})` }}>
      {children}
    </AbsoluteFill>
  );
};
