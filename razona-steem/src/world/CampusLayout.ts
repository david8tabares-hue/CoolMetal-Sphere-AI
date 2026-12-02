/**
 * CampusLayout — datos espaciales del Colegio Educar 2000.
 *
 * Todas las coordenadas se tomaron a mano de la fotografía satelital de referencia
 * (1170 × 1564 px) y se expresan en PÍXELES de esa imagen para que cualquier persona
 * pueda verificarlas o corregirlas comparando con la foto. La conversión a metros
 * del mundo 3D se hace con `toWorld()`.
 *
 * Escala estimada: un domo de aula (~55 px) ≈ 8 m  →  0,15 m/px.
 * Es una estimación visual, no una medición topográfica.
 */

export const PX_TO_M = 0.15;
export const ORIGIN_PX = { x: 600, y: 800 };

export type Vec2 = { x: number; z: number };

export function toWorld(px: number, py: number): Vec2 {
  return { x: (px - ORIGIN_PX.x) * PX_TO_M, z: (py - ORIGIN_PX.y) * PX_TO_M };
}
export const m = (px: number) => px * PX_TO_M;

/** Perímetro autorizado (línea negra de la foto), en px, sentido horario. */
export const PERIMETER_PX: [number, number][] = [
  [560, 218], [760, 210], [960, 222], [1015, 262], [1045, 360], [1062, 470],
  [1100, 600], [1135, 780], [1150, 1000], [1152, 1240],
  [960, 1250], [760, 1276], [560, 1326], [380, 1388], [200, 1424], [14, 1434],
  [14, 800], [140, 790], [300, 776], [395, 762], [426, 722], [430, 560],
  [436, 420], [470, 318], [520, 250],
];

export type SectorId = 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07';

export interface BoxBuilding {
  id: string;
  kind: 'box';
  cx: number; cy: number; w: number; h: number; rot?: number; // px, rot en grados
  height: number; // metros
  roof: 'gable' | 'flat';
  sector?: SectorId;
  color?: string;
}

export interface Dome {
  id: string;
  cx: number; cy: number; r: number; // px
  tint: 'blue' | 'yellow' | 'black' | 'pink' | 'green' | 'white';
  sides?: number; // si existe → construcción poligonal (cúpula facetada)
  sector?: SectorId;
}

export interface Sector {
  id: SectorId;
  cx: number; cy: number; // px — punto de llegada / viaje rápido
  radius: number; // px — área aproximada para el minimapa
  color: string;
  lockedUntil?: 'allCodes';
}

/** Edificaciones rectangulares visibles en la foto. */
export const BUILDINGS: BoxBuilding[] = [
  // Edificio de acceso "Colegio Educar" (borde oeste)
  { id: 'gate', kind: 'box', cx: 452, cy: 716, w: 120, h: 62, rot: -2, height: 5, roof: 'flat' },
  // Bloque central-derecho con techo a dos aguas (junto a domos superiores) → Centro de Entrenamiento
  { id: 'trainA', kind: 'box', cx: 895, cy: 690, w: 112, h: 92, rot: 2, height: 6, roof: 'gable', sector: 'S06' },
  { id: 'trainB', kind: 'box', cx: 905, cy: 765, w: 70, h: 60, rot: 2, height: 5, roof: 'gable', sector: 'S06' },
  // Edificio lateral largo (este) → Laboratorio Omega
  { id: 'omegaA', kind: 'box', cx: 1053, cy: 735, w: 112, h: 232, rot: -3, height: 7, roof: 'gable', sector: 'S04' },
  // Gran edificio en "L" (sureste) → Laboratorio Omega (anexo)
  { id: 'omegaB', kind: 'box', cx: 950, cy: 905, w: 225, h: 56, rot: -3, height: 7, roof: 'gable', sector: 'S04' },
  { id: 'omegaC', kind: 'box', cx: 895, cy: 1035, w: 105, h: 250, rot: -3, height: 7, roof: 'gable', sector: 'S04' },
  { id: 'omegaD', kind: 'box', cx: 1020, cy: 1180, w: 250, h: 52, rot: -3, height: 6, roof: 'gable', sector: 'S04' },
  // Edificio largo central-inferior → Archivo Histórico
  { id: 'archive', kind: 'box', cx: 686, cy: 1135, w: 102, h: 248, rot: -4, height: 7, roof: 'gable', sector: 'S05' },
  // Caseta inferior
  { id: 'shed', kind: 'box', cx: 897, cy: 1298, w: 55, h: 42, rot: 0, height: 4, roof: 'gable' },
];

/** Construcciones circulares (domos geodésicos) y poligonales. */
export const DOMES: Dome[] = [
  // Racimo superior (noreste) → Laboratorio Beta
  { id: 'b1', cx: 832, cy: 362, r: 30, tint: 'blue', sector: 'S03' },
  { id: 'b2', cx: 896, cy: 370, r: 28, tint: 'yellow', sector: 'S03' },
  { id: 'b3', cx: 948, cy: 418, r: 29, tint: 'blue', sector: 'S03' },
  { id: 'b4', cx: 1008, cy: 395, r: 38, tint: 'black', sector: 'S03' },
  { id: 'b5', cx: 1018, cy: 468, r: 32, tint: 'black', sector: 'S03' },
  { id: 'b6', cx: 954, cy: 486, r: 26, tint: 'yellow', sector: 'S03' },
  { id: 'b7', cx: 922, cy: 542, r: 28, tint: 'blue', sector: 'S03' },
  { id: 'b8', cx: 858, cy: 560, r: 27, tint: 'yellow', sector: 'S03' },
  { id: 'b9', cx: 880, cy: 618, r: 24, tint: 'blue', sector: 'S03' },
  // Racimo central alrededor del edificio en "Y" → Central de Operaciones
  { id: 'c1', cx: 607, cy: 764, r: 27, tint: 'green', sector: 'S01' },
  { id: 'c2', cx: 545, cy: 800, r: 27, tint: 'pink', sector: 'S01' },
  { id: 'c3', cx: 598, cy: 830, r: 26, tint: 'pink', sector: 'S01' },
  { id: 'c4', cx: 500, cy: 842, r: 30, tint: 'white', sides: 8, sector: 'S01' },
  { id: 'c5', cx: 548, cy: 882, r: 28, tint: 'white', sides: 6, sector: 'S01' },
  { id: 'c6', cx: 588, cy: 924, r: 28, tint: 'white', sides: 6, sector: 'S01' },
  { id: 'c7', cx: 636, cy: 884, r: 26, tint: 'green', sector: 'S01' },
  { id: 'c8', cx: 696, cy: 908, r: 27, tint: 'pink', sector: 'S01' },
  { id: 'c9', cx: 762, cy: 880, r: 27, tint: 'green', sector: 'S01' },
  { id: 'c10', cx: 798, cy: 828, r: 28, tint: 'pink', sector: 'S01' },
  { id: 'c11', cx: 652, cy: 950, r: 30, tint: 'black', sides: 8, sector: 'S01' },
  { id: 'c12', cx: 748, cy: 950, r: 30, tint: 'black', sides: 8, sector: 'S01' },
  // Domo blanco aislado (suroeste) → Núcleo NULL (zona restringida)
  { id: 'null', cx: 510, cy: 970, r: 34, tint: 'white', sector: 'S07' },
];

/** Edificio central de tres alas (forma de "Y") — Central de Operaciones. */
export const HUB = { cx: 700, cy: 800, armLength: 58, armWidth: 50, height: 6.5 };

/** Gran explanada de canchas (norte) — Laboratorio Alpha. */
export const COURT = { cx: 652, cy: 448, w: 214, h: 380, rot: 3 };

/** Cancha de fútbol de césped (suroeste). */
export const FIELD = { cx: 260, cy: 1180, w: 260, h: 170, rot: -6 };

/** Quioscos amarillos (toldos). */
export const KIOSKS = [
  { cx: 765, cy: 1140, size: 44 },
  { cx: 830, cy: 1157, size: 44 },
];

/** Caminos peatonales (polilíneas en px) y su ancho en px. */
export const PATHS: { pts: [number, number][]; width: number; kind: 'dirt' | 'paved' }[] = [
  { pts: [[540, 250], [470, 330], [455, 470], [452, 620], [452, 680]], width: 34, kind: 'dirt' },
  { pts: [[452, 716], [540, 730], [620, 720], [700, 700]], width: 26, kind: 'paved' },
  { pts: [[700, 700], [760, 650], [820, 640]], width: 22, kind: 'paved' },
  { pts: [[652, 640], [680, 700]], width: 22, kind: 'paved' },
  { pts: [[800, 760], [830, 830], [840, 880]], width: 20, kind: 'paved' },
  { pts: [[700, 990], [700, 1010]], width: 20, kind: 'paved' },
  { pts: [[740, 1000], [800, 1080], [840, 1140]], width: 20, kind: 'paved' },
  { pts: [[960, 640], [975, 760], [970, 860]], width: 22, kind: 'paved' },
  { pts: [[540, 980], [600, 1040], [640, 1110]], width: 18, kind: 'paved' },
];

/** Estacionamiento (borde sur interno). */
export const PARKING = { cx: 1040, cy: 1226, w: 200, h: 34, rot: -2 };

/** Árboles: [px, py, escala]. */
export const TREES: [number, number, number][] = [
  // franja oeste junto al camino de tierra
  [505, 300, 1.2], [492, 360, 1.0], [520, 420, 1.1], [500, 480, 0.9], [512, 540, 1.2],
  [498, 600, 1.0], [530, 650, 1.1], [560, 300, 1.0], [540, 600, 0.9],
  // borde norte
  [720, 270, 1.1], [810, 290, 1.0], [760, 300, 0.8],
  // entre domos y explanada
  [770, 520, 1.3], [790, 600, 1.1], [812, 470, 0.9], [780, 400, 1.0], [740, 680, 1.2],
  [612, 680, 1.0], [680, 650, 0.8], [585, 700, 1.0], [790, 700, 1.4], [830, 760, 1.0],
  // centro y alrededor del racimo central
  [460, 880, 1.2], [470, 950, 1.0], [858, 820, 1.2],
  // campo suroeste (árboles grandes)
  [70, 880, 1.6], [160, 860, 1.4], [260, 850, 1.3], [80, 1000, 1.5], [200, 980, 1.2],
  [330, 1000, 1.4], [420, 1050, 1.6], [440, 1140, 1.3], [400, 1260, 1.5], [90, 1180, 1.4],
  [60, 1320, 1.3], [210, 1350, 1.1], [330, 900, 1.0], [520, 1100, 1.0], [560, 1200, 0.9],
  // sureste
  [1010, 1040, 1.4], [1080, 1000, 1.2], [1100, 900, 1.0], [800, 1230, 1.0], [600, 1290, 1.0],
  [1110, 560, 1.0], [1090, 480, 0.8], [1060, 300, 0.8],
];

export const SECTORS: Sector[] = [
  { id: 'S01', cx: 700, cy: 735, radius: 150, color: '#00E5FF' },
  { id: 'S02', cx: 652, cy: 600, radius: 170, color: '#F2A33A' },
  { id: 'S03', cx: 925, cy: 600, radius: 150, color: '#3478FF' },
  { id: 'S04', cx: 990, cy: 800, radius: 160, color: '#9B6BFF' },
  { id: 'S05', cx: 640, cy: 1060, radius: 90, color: '#7FE0D2' },
  { id: 'S06', cx: 870, cy: 730, radius: 70, color: '#F0F6FF' },
  { id: 'S07', cx: 560, cy: 1000, radius: 90, color: '#B0182B', lockedUntil: 'allCodes' },
];

/** Punto de aparición del jugador (frente a la Central de Operaciones). */
export const SPAWN_PX = { x: 690, y: 700 };
