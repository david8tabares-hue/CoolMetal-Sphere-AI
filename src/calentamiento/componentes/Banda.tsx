import React from "react";
import { interpolate, interpolateColors } from "remotion";
import { COLORES } from "../config";

/** Banda elástica con dos asas. `tension` 0 = suelta (cuelga), 1 = estirada. Ilustrativo. */
export const Banda: React.FC<{ tension: number; ancho: number }> = ({ tension, ancho }) => {
  const mitad = interpolate(tension, [0, 1], [190, 330]);
  const caida = interpolate(tension, [0, 1], [70, 4]);
  const color = interpolateColors(tension, [0, 1], [COLORES.cian, COLORES.primario]);
  const x1 = 400 - mitad;
  const x2 = 400 + mitad;
  const Y = 110;
  const banda = (dy: number) => `M ${x1 + 30} ${Y + dy} Q 400 ${Y + dy + caida * 2} ${x2 - 30} ${Y + dy}`;
  return (
    <svg viewBox="0 0 800 260" style={{ width: ancho, height: (ancho * 260) / 800, overflow: "visible" }}>
      <path d={banda(-10)} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" opacity={0.35} style={{ filter: `blur(${6 + tension * 8}px)` }} />
      <path d={banda(-10)} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" />
      <path d={banda(10)} fill="none" stroke={color} strokeWidth={12} strokeLinecap="round" opacity={0.75} />
      {[x1, x2].map((x, i) => (
        <g key={i} transform={`translate(${x}, ${Y})`}>
          <rect x={-22} y={-62} width={44} height={124} rx={20} fill={COLORES.fondo2} stroke={COLORES.texto} strokeWidth={6} />
          <rect x={-8} y={-44} width={16} height={88} rx={8} fill={color} />
        </g>
      ))}
    </svg>
  );
};
