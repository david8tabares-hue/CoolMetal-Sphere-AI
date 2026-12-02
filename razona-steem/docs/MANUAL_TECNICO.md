# Manual técnico — RAZONA STEEM

## Decisión de arquitectura

| Opción | Evaluación | Decisión |
|---|---|---|
| Unity / Godot | Excelentes editores, pero exigen exportación WebGL pesada (decenas de MB), licencias/flujo de compilación y no se pueden construir ni probar en este entorno sin editor. | Descartado |
| Babylon.js | Motor completo, buen rendimiento. | Válido, pero no necesario |
| **Three.js + TypeScript + Vite** | Un solo motor gráfico, WebGL 2, paquete ligero (~180 KB gzip), carga rápida en el navegador del colegio, sin instalación, probado automáticamente con Playwright. | **Elegido** |

Un único motor gráfico (Three.js r170). Sin dependencias de servicios externos ni de IA en línea.

## Estructura de módulos (`src/`)

| Módulo del documento de diseño | Archivo |
|---|---|
| Game Engine | `core/Game.ts` (bucle, estados, orquestación) |
| Rendering Engine | `core/Renderer.ts` (perfiles, cielo, sombras, bloom, resolución dinámica) |
| Player Controller | `player/Player.ts` (modelo procedural, animaciones, física) |
| Camera System | `core/CameraRig.ts` (tercera persona con colisión) |
| Physics / Collision System | `world/Collision.ts` (círculos, cajas orientadas, perímetro poligonal, raycast) |
| Campus Manager | `world/CampusLayout.ts` (datos medidos de la foto) + `world/CampusBuilder.ts` |
| Historical Simulation Manager | `world/Reconstruction.ts` |
| Investigation Engine / Mission Manager | `systems/MissionRuntime.ts` + `core/Game.ts` (fases 1–10) |
| Evidence System | `systems/MissionRuntime.ts`, `ui/EvidencePanel.ts`, `world/Props.ts` |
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
urbano exterior (no jugable). La foto **no** se usa como textura. Las etiquetas, marcadores y la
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

Instancing (árboles, arbustos, postes), LOD en domos, frustum culling, sombras con mapa
pequeño que sigue al jugador, bloom solo en perfiles equilibrado/cinematográfico, resolución
dinámica, `three` separado en su propio chunk, texturas procedurales (sin descargas).
Tres perfiles: rendimiento · equilibrado · cinematográfico, con recomendación automática según
la GPU detectada. El monitor mide FPS, percentil 95 del tiempo de fotograma, draw calls,
triángulos y memoria JS (si el navegador la expone) y exporta un informe JSON.
