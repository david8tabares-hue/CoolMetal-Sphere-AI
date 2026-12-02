# Informe de pruebas y de rendimiento — versión 0.1.0

Fecha: 2026-12-02. Todas las cifras de este documento fueron **medidas**; ninguna es estimada.

## 1. Pruebas automatizadas

### Unitarias y de contenido (`npm test`, Vitest) — **23/23 superadas**

| Suite | Pruebas | Qué verifica |
|---|---|---|
| `tests/systems.test.ts` | 10 | Spawn libre y dentro del perímetro; 400 intentos aleatorios de salir del mapa → el jugador siempre queda dentro; no se atraviesan edificios; recuperación automática desde dentro de un domo; los 7 sectores tienen punto de viaje rápido accesible; raycast de cámara; detección de partidas corruptas (checksum); motor adaptativo sube/baja dificultad usando solo el primer intento; no repite preguntas; pregunta equivalente. |
| `tests/content.test.ts` | 13 | Estructura de cada pregunta (4 opciones, explicación de cada distractor, ≥ 2 pistas, ES/EN); IDs y enunciados únicos; la respuesta correcta no es la opción más larga (0 % en ES y EN); ningún código curricular inventado; ninguna pregunta de memoria pura; A01 cubre las 4 dificultades; referencias del tablero válidas; existe solución; se aceptan explicaciones alternativas; se rechazan conexiones sin sustento con retroalimentación; marcar un dato verdadero como contradicción impide aprobar; toda manipulación de NULL tiene corrección bilingüe; catálogo de 18 investigaciones. |

### De extremo a extremo (`npm run e2e`, Playwright + Chromium) — **SUPERADA**

Recorrido real por la interfaz, sin atajos en las decisiones del jugador:

1. Carga → menú → «Iniciar investigación» → informe de IRIS (Enter).
2. Movimiento con W (el jugador se desplaza; colisiones activas).
3. Viaje rápido al Laboratorio Alpha → fase 3.
4. Escáner (Q) en dos zonas → revela E7 y E5.
5. Examinar las 7 evidencias con E, marcar las 3 alteraciones de ARCH-7, guardar cada una.
6. Tablero: una conexión errónea (E4 → H1, contradicción) recibe la pregunta de IRIS; se elimina;
   se construye la red correcta; «Evaluar reconstrucción» → resuelto.
7. Desafío: primera respuesta incorrecta a propósito → explicación + pista → reintento →
   pregunta equivalente → 6 respuestas (5 correctas al primer intento).
8. Reconstrucción completa → fase 10 → resultados.
9. Recarga de la página → el progreso persiste (misión completada, 1005 puntos).
10. Mapa holográfico abierto y cerrado.

Resultado de la última ejecución: `RESULTADO: OK`, 0 errores de consola.

### Pruebas adicionales con navegador automatizado

- Modo concurso: pasos 1→6 completados con mecánicas reales y desafío adaptativo; al salir, el
  expediente real del estudiante se restaura intacto (alias y puntos verificados).
- Introducción cinematográfica en 5 momentos clave; 6 pantallas (expedientes, archivo,
  entrenamiento, configuración, perfil, inventario) abiertas sin errores de consola.
- `npm run build`: TypeScript estricto sin errores; paquete de producción 206 KB gzip
  (three 135 KB + juego 71 KB) + 5,5 KB CSS.

## 2. Rendimiento medido

| Entorno | Perfil | Carga del motor | FPS medio | p95 tiempo de fotograma | Draw calls | Triángulos |
|---|---|---|---|---|---|---|
| Contenedor de CI, Chromium headless, **GPU por software (SwiftShader)**, 960×600 | Rendimiento + resolución dinámica | 219 ms | 5,8 | 302 ms | 94–338 | 15–23 k |

**Interpretación honesta:** el único entorno disponible durante el desarrollo no tiene GPU, por lo
que estas cifras **no** describen el rendimiento en equipos reales y **no** permiten afirmar que se
cumplen los objetivos de 60 FPS (gama media) o 30 FPS (configuración reducida). La escena es
ligera (≤ 340 draw calls, ≤ 25 k triángulos visibles), lo que es compatible con esos objetivos,
pero debe comprobarse.

### Cómo medir en los equipos del colegio

1. Abrir el juego, Configuración → Gráficos → activar «Mostrar rendimiento».
2. Jugar 5 minutos en cada perfil (Rendimiento / Equilibrado / Cinematográfico).
3. Configuración → Gráficos → «Exportar informe de rendimiento (medido)»: descarga un JSON con
   muestras cada 2 s (FPS, p95, draw calls, triángulos, memoria JS si el navegador la expone,
   perfil y escala de resolución) y el tiempo de carga.
4. Registrar los resultados en la tabla de arriba.

## 3. Pruebas manuales pendientes (requieren hardware real)

- Rendimiento en el equipo de gama media de referencia y en un dispositivo móvil.
- Controles táctiles en tablet/teléfono reales y mando físico.
- Prueba prolongada de estabilidad (≥ 60 min) observando la memoria en el informe exportado.
- Revisión docente del contenido histórico y de las traducciones.
