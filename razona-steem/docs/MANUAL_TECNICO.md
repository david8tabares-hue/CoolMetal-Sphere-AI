# Manual técnico — RAZONA STEEM

## Decisión de arquitectura

Versión 0.2: el juego pasó de 3D a **2D estilo caricatura** por decisión del equipo.

| Opción | Evaluación | Decisión |
|---|---|---|
| Unity / Godot | Exportación web pesada y flujo de compilación con editor. | Descartado |
| Phaser / PixiJS | Útiles para sprites en mapa de bits; el juego usa dibujo vectorial procedural. | No necesario |
| **Canvas 2D + TypeScript + Vite** | Sin dependencias de motor, 66 KB gzip en total, funciona sin GPU, dibujo vectorial nítido a cualquier resolución. | **Elegido** |

Motor de dibujo propio (`src/render/View.ts` + `Toon.ts`): vista cenital en perspectiva 3/4, contornos gruesos,
sombras planas, ordenación por profundidad (los objetos más al sur se dibujan encima) y descarte de lo que
queda fuera de pantalla. Sin dependencias de servicios externos ni de IA en línea.

## Estructura de módulos (`src/`)

| Módulo del documento de diseño | Archivo |
|---|---|
| Game Engine | `core/Game.ts` (bucle, estados, orquestación) |
| Rendering Engine | `render/View.ts` (cámara, perfiles, resolución dinámica, filtros de ambiente) + `render/Toon.ts` (estilo caricatura) |
| Player Controller | `player/Player2D.ts` (personaje caricatura, animaciones procedurales, física, clic para moverse) |
| Camera System | `Game.followCamera` (seguimiento suave con anticipación) y `cinematic/Intro.ts` (planos de cámara) |
| Physics / Collision System | `world/Collision.ts` (círculos, cajas orientadas, perímetro poligonal, raycast) |
| Campus Manager | `world/CampusLayout.ts` (datos medidos de la foto) + `world/Campus2D.ts` |
| Historical Simulation Manager | `world/Reconstruction2D.ts` |
| Investigation Engine / Mission Manager | `systems/MissionRuntime.ts` + `core/Game.ts` (fases 1–10) |
| Evidence System | `systems/MissionRuntime.ts`, `ui/EvidencePanel.ts`, `world/Sprites.ts` |
| Hypothesis Engine | `systems/HypothesisEngine.ts` + `ui/Board.ts` |
| Question Engine | `systems/QuestionEngine.ts` + `ui/Challenge.ts` |
| Adaptive Learning System | `systems/Adaptive.ts` |
| Inventory System | `ui/Screens.ts → openInventory` + `GameState.rewards` |
| Audio System | `systems/Audio.ts` (síntesis Web Audio, 4 buses) |
| Save System | `systems/Save.ts` (IndexedDB + checksum + backup) |
| Localization System | `systems/I18n.ts` (+ contenido bilingüe en JSON) |
| Accessibility System | `systems/Settings.ts`, `Game.applyAccessibility`, CSS |
| Performance Monitor | `systems/Perf.ts` |
| User Interface | `ui/*` |
| Automated Testing | `tests/*.test.ts` (Vitest), `tests/e2e/smoke.mjs` (Playwright) |

## Reconstrucción del colegio

`CampusLayout.ts` contiene **todas** las coordenadas en píxeles de la fotografía satelital
(1170 × 1564 px), para que cualquiera pueda verificarlas o corregirlas. Escala estimada
0,15 m/px (un domo de aula ≈ 55 px ≈ 8 m; estimación visual, no topográfica).
Se modelaron: perímetro (línea negra), edificio central de tres alas, 22 domos
(circulares y poligonales con su color aproximado), edificios rectangulares (incluido el
gran edificio en «L»), explanada de canchas con sus franjas de color, cancha de césped,
quioscos amarillos, caminos, estacionamiento, ~47 árboles en sus posiciones y el contexto
urbano exterior (no jugable), todo dibujado en estilo caricatura. La foto **no** se usa como textura. Las etiquetas, marcadores y la
línea negra de la captura no aparecen. Los interiores no se modelan (no son visibles en la foto).

## Añadir contenido sin tocar código

- **Preguntas:** crear un JSON en `public/data/questions/` con el mismo esquema y añadirlo a
  `manifest.json`. `validateBank()` comprueba la estructura al cargar; `npm test` también.
- **Misiones:** `public/data/missions/<ID>.json` define evidencias (posición en píxeles de la
  foto, modelo, fragmentos), nodos del tablero, relaciones válidas, errores frecuentes con su
  retroalimentación, criterios de evaluación, banco del desafío y recompensas. El catálogo
  (`catalog.json`) controla qué misiones son jugables. Actualmente el cargador registra `A01`;
  registrar una nueva misión requiere añadir su ID a la lista de carga en `Game.boot`.

## Motor de hipótesis (reglas transparentes)

Cada conexión se evalúa contra `validLinks` (incluye explicaciones alternativas igualmente
sustentadas), luego contra `misconceptions` (retroalimentación específica), luego contra
"mismos nodos, otro tipo" y, por último, una pregunta orientadora genérica por tipo. Los
criterios (`requirements`) se muestran al jugador con su progreso.

## Motor adaptativo

Modelo tipo Elo/Rasch por habilidad (8 habilidades). Solo el **primer intento** actualiza θ;
los aciertos tras ayuda se registran aparte. La velocidad **no** se usa. La selección busca
habilidades débiles o no evaluadas y una dificultad ligeramente superior al nivel estimado.
Tras un error resuelto con ayuda se presenta una pregunta equivalente (mismo grupo o
habilidad). Es una heurística pedagógica, no una medición psicométrica validada.

## Rendimiento

Dibujo vectorial con `Path2D` en unidades de mundo, descarte de entidades fuera de pantalla,
una sola ordenación por profundidad por fotograma, resolución dinámica y sin recursos que descargar
(todo es procedural). Tres perfiles: rendimiento (resolución 1×, sin sombras) · equilibrado (1,5×) ·
cinematográfico (2×), con recomendación automática según el dispositivo. El monitor mide FPS,
percentil 95 del tiempo de fotograma, número de sprites dibujados y memoria JS (si el navegador la
expone) y exporta un informe JSON.
