# Registro de errores y limitaciones — versión 0.1.0

Este documento dice con precisión qué está terminado y qué no. Nada de lo que aparece como
"pendiente" se presenta como funcional dentro del juego.

## Alcance entregado (verificado)

- Mundo 3D del Colegio Educar 2000 reconstruido desde la fotografía satelital, con perímetro
  físico, colisiones, recuperación automática del personaje, minimapa basado en la misma
  geometría y mapa holográfico 3D con viaje rápido.
- Protagonista personalizable con animaciones procedurales (caminar, correr, saltar, esquivar,
  agacharse, examinar, escanear, usar terminales, recoger, hablar).
- **Investigación 01 completa** (10 fases): expediente, anomalía, exploración, escáner con
  evidencias ocultas, panel de evidencias 3D, marcado de fragmentos, comparación de fuentes,
  documento alterado por NULL, tablero de hipótesis con reglas transparentes y alternativas
  válidas, desafío adaptativo con pistas y pregunta equivalente, reconstrucción holográfica
  completa o incompleta según el razonamiento, recompensas y resultados.
- IRIS (diálogos, preguntas orientadoras, voz sintetizada opcional del navegador), NULL.
- Menú, introducción cinematográfica (~44 s, omitible), selección de curso, central de
  operaciones, archivo histórico con búsqueda y filtros, entrenamiento por habilidad, perfil con
  gráfico radial y evolución, exportación de informe, configuración completa, pausa, inventario.
- Modo concurso de 5 minutos con mecánicas reales y estado aislado.
- Guardado automático/manual con integridad y copia de respaldo; ES/EN; accesibilidad.

## Pendiente (no implementado todavía)

| Elemento | Estado | Motivo / siguiente paso |
|---|---|---|
| Validación curricular oficial | **Pendiente** | educacion.gob.ec y recursos.educacion.gob.ec bloqueados en el entorno de desarrollo. Ver `MATRIZ_CURRICULAR.md`. |
| Investigaciones A02–A06, B07–B12, O13–O18 | Planificadas (visibles como "en producción") | El documento de diseño exige validar los temas antes de producirlas y validar primero la experiencia principal. El motor ya es data-driven. |
| Banco de 600 preguntas | **22 de 600** | Las preguntas requieren validación curricular para asignar curso, unidad y destreza. |
| Misión final Protocolo Omega / Núcleo NULL | Zona bloqueada visible; misión no implementada | Depende de los tres códigos. |
| Código Alpha | No se obtiene aún | Se otorgará al completar A06 (evaluación final ≥ 80 %). A01 entrega el fragmento ALPHA-1. |
| Interiores de edificios | No modelados | No son visibles en la foto; las terminales están en exteriores. |
| Música con instrumentos históricos reales | Aproximación sintetizada (flauta generada) | Toda la música es original y generada en tiempo real; no hay grabaciones. |
| Voces humanas de IRIS | No (subtítulos + voz sintetizada del navegador, opcional) | Requiere grabación/licencia de voz. |
| Modelos GLB/glTF externos, compresión de texturas | No usados | Todos los modelos y texturas son procedurales (0 descargas de recursos). |
| WebGPU, Web Workers, oclusión por hardware | No implementados | No necesarios para la escena actual; frustum culling + LOD + instancing. |
| Aplicación ejecutable de escritorio | No | Se distribuye como web estática (funciona sin conexión tras la primera carga). |
| Clasificaciones con alias | No | No requeridas para la investigación 01. |

## Errores conocidos / limitaciones técnicas

- Con el puntero capturado (modo exploración en PC), los botones de los diálogos de IRIS se
  activan con **Enter** (el clic va a la cámara). Al abrir cualquier panel el puntero se libera.
- En el entorno de pruebas automatizadas (GPU por software SwiftShader) el juego corre a
  3–10 FPS; **no es representativo** del rendimiento en un equipo real. Las cifras reales deben
  medirse en los equipos del colegio con el monitor integrado (ver `INFORME_PRUEBAS.md`).
- El tiempo de juego se limita a pasos de 50 ms: con FPS muy bajos, las animaciones avanzan más
  despacio que el tiempo real (evita saltos de física); el cronómetro del modo concurso usa el
  reloj real.
- Escala del campus estimada visualmente (0,15 m/px), no topográfica.
- Errores críticos conocidos: **ninguno** en el recorrido de la investigación 01 (la prueba E2E
  la completa de principio a fin).

## Errores encontrados y corregidos durante las pruebas

1. Esc con el foco fuera del panel no cerraba el panel y abría la pausa → pila global de modales.
2. Carrera entre la captura del puntero y la apertura de paneles → la captura se cancela si hay un panel.
3. Las líneas del tablero eran difíciles de eliminar → área de clic ampliada + lista accesible con ✕.
4. Etiquetas de conexiones tapadas por los nodos → capa de etiquetas superior.
5. En el 95 % de las preguntas la respuesta correcta era la opción más larga → distractores
   reescritos; prueba automática que lo impide (< 40 % en cada idioma; hoy 0 %).
6. Reconstrucción holográfica casi invisible a pleno día → mezcla normal y mayor opacidad.
7. Parpadeo (z-fighting) en caminos superpuestos → polygon offset + orden de dibujo.
8. Contador de draw calls medía solo el último pase de posprocesado → contadores acumulados.
9. El foco inicial caía en el botón ✕ (Enter cerraba el panel) → foco en la acción principal o el panel.
10. La cámara de la intro atravesaba las tiendas holográficas; el logotipo se superponía a la alerta → corregidos.
