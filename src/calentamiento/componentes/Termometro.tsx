import React from "react";
import { interpolateColors } from "remotion";
import { COLORES } from "../config";

/**
 * Termómetro ilustrativo (sin escala ni números): `nivel` 0 = frío (cian), 1 = caliente (naranja).
 * Representa "cuerpo preparado", no una temperatura real.
 */
export const Termometro: React.FC<{ nivel: number; alto: number; brillo?: number }> = ({ nivel, alto, brillo = 1 }) => {
  const color = interpolateColors(nivel, [0, 0.5, 1], [COLORES.cian, COLORES.secundario, COLORES.primario]);
  const TUBO = { x: 70, y: 30, ancho: 60, alto: 430 };
  const lleno = 30 + nivel * (TUBO.alto - 30);
  return (
    <svg viewBox="0 0 200 600" style={{ height: alto, width: (alto * 200) / 600, overflow: "visible" }}>
      <defs>
        <filter id="brilloTermo" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={10 * brillo} />
        </filter>
      </defs>
      {/* Cristal */}
      <rect x={TUBO.x - 14} y={TUBO.y - 14} width={TUBO.ancho + 28} height={TUBO.alto + 40} rx={44} fill={COLORES.superficie} stroke="rgba(255,255,255,0.35)" strokeWidth={6} />
      <circle cx={100} cy={510} r={74} fill={COLORES.fondo2} stroke="rgba(255,255,255,0.35)" strokeWidth={6} />
      {/* Marcas (sin valores) */}
      {[0.2, 0.4, 0.6, 0.8].map((m) => (
        <line key={m} x1={150} x2={175} y1={TUBO.y + TUBO.alto * (1 - m)} y2={TUBO.y + TUBO.alto * (1 - m)} stroke="rgba(255,255,255,0.4)" strokeWidth={6} strokeLinecap="round" />
      ))}
      {/* Líquido con resplandor */}
      <g filter="url(#brilloTermo)" opacity={0.7}>
        <rect x={TUBO.x} y={TUBO.y + TUBO.alto - lleno} width={TUBO.ancho} height={lleno + 40} rx={30} fill={color} />
        <circle cx={100} cy={510} r={58} fill={color} />
      </g>
      <rect x={TUBO.x} y={TUBO.y + TUBO.alto - lleno} width={TUBO.ancho} height={lleno + 40} rx={30} fill={color} />
      <circle cx={100} cy={510} r={58} fill={color} />
      <rect x={TUBO.x + 12} y={TUBO.y + 20} width={10} height={TUBO.alto - 60} rx={5} fill="rgba(255,255,255,0.35)" />
    </svg>
  );
};
