import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORES, GANCHOS, STICKERS } from "../config";
import { Sticker } from "../../serie/componentes/Sticker";
import { Escena } from "../../serie/componentes/Escena";
import { TextoCinetico } from "../../serie/componentes/TextoCinetico";
import { ZonaSegura } from "../../serie/componentes/ZonaSegura";
import { Chispas, Destello, useGolpe, useSacudida } from "../../serie/componentes/efectos";
import { Termometro } from "../componentes/Termometro";

export const IMPACTOS_GANCHO = [6];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Escena 1: texto del gancho (igual a lo que dice la voz) + termómetro "frío" que tirita. Frame 0 = último frame (bucle). */
export const Gancho: React.FC<{ duracion: number; indice: number }> = ({ duracion, indice }) => {
  const frame = useCurrentFrame();
  const gancho = GANCHOS[indice] ?? GANCHOS[0];
  const sacudida = useSacudida(IMPACTOS_GANCHO, 16);
  const golpe = useGolpe(IMPACTOS_GANCHO, 1.2);
  const t = frame - IMPACTOS_GANCHO[0];
  const glitch = t >= 0 && t < 12 ? (1 - t / 12) * 14 * (t % 2 ? 1 : -1) : 0;
  const zoom = interpolate(frame, [0, duracion], [1.12, 1], clamp);
  // Tirita de frío: vibración pequeña y periódica (vale 0 en el frame 0 para el bucle).
  const tiritar = Math.sin(frame * 1.9) * 5;

  return (
    <Escena duracion={duracion} fundidoEntrada={false}>
      <div style={{ position: "absolute", inset: 0, transform: sacudida }}>
        <ZonaSegura gap={90}>
          <TextoCinetico
            texto={gancho.texto}
            resaltar={gancho.resaltar}
            tamano={100}
            instantaneo
            transformResaltado={`scale(${golpe})`}
            sombraResaltado={glitch ? `${glitch}px 0 0 ${COLORES.alerta}, ${-glitch}px 0 0 ${COLORES.cian}` : undefined}
          />
          <div style={{ transform: `translateX(${tiritar}px) scale(${zoom})` }}>
            <Termometro nivel={0.08} alto={500} />
          </div>
        </ZonaSegura>
        <Chispas en={IMPACTOS_GANCHO[0]} x={540} y={1150} semilla="gancho-calentamiento" fuerza={30}
          colores={[COLORES.cian, COLORES.texto, COLORES.secundario]} />
      </div>
      <Sticker texto={STICKERS.gancho.texto} en={STICKERS.gancho.en} x={790} y={1190} giro={8} fondo={COLORES.secundario} />
      <Destello impactos={IMPACTOS_GANCHO} maximo={0.3} />
    </Escena>
  );
};
