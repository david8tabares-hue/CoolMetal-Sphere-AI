import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORES, ZONA_SEGURA } from "../tema";

/** Barra segmentada (uno por paso) bajo la insignia: se llena durante cada paso. Frames globales. */
export const ProgresoPasos: React.FC<{ tramos: { desde: number; hasta: number }[]; aparece: number; desaparece: number }> = ({
  tramos,
  aparece,
  desaparece,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const visible = interpolate(frame, [aparece - 8, aparece, desaparece - 8, desaparece], [0, 1, 1, 0], clamp);
  if (visible <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: ZONA_SEGURA.arriba + 112,
        left: ZONA_SEGURA.izquierda + 60,
        right: ZONA_SEGURA.derecha + 60,
        display: "flex",
        gap: 14,
        opacity: visible,
        transform: `translateY(${(1 - visible) * -20}px)`,
      }}
    >
      {tramos.map((t, i) => {
        const p = interpolate(frame, [t.desde, t.hasta], [0, 1], clamp);
        const activo = frame >= t.desde && frame < t.hasta;
        return (
          <div key={i} style={{ flex: 1, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.18)", overflow: "hidden" }}>
            <div
              style={{
                width: `${p * 100}%`,
                height: "100%",
                borderRadius: 7,
                background: `linear-gradient(90deg, ${COLORES.primario}, ${COLORES.secundario})`,
                boxShadow: activo ? `0 0 18px ${COLORES.secundario}` : undefined,
              }}
            />
          </div>
        );
      })}
    </div>
  );
};
