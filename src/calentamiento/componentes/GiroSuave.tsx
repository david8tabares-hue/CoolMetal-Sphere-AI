import React from "react";
import { COLORES } from "../config";

/** Flecha circular que gira despacio: "movimiento con calma" (ilustrativo). */
export const GiroSuave: React.FC<{ angulo: number; tamano: number; color?: string }> = ({ angulo, tamano, color = COLORES.cian }) => (
  <svg viewBox="0 0 100 100" style={{ width: tamano, height: tamano, transform: `rotate(${angulo}deg)` }}>
    <circle cx={50} cy={50} r={34} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={10} />
    <path d="M 50 16 A 34 34 0 1 1 18.6 37" fill="none" stroke={color} strokeWidth={10} strokeLinecap="round" />
    <path d="M 8 30 L 20 46 L 32 32 Z" fill={color} />
  </svg>
);
