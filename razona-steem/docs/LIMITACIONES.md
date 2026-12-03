# Registro de errores y limitaciones — versión 0.2.0 (2D caricatura)

Este documento dice con precisión qué está terminado y qué no. Nada de lo que aparece como
"pendiente" se presenta como funcional dentro del juego.

## Alcance entregado (verificado)

- Mundo 2D estilo caricatura (vista 3/4) del Colegio Educar 2000 reconstruido desde la fotografía satelital, con perímetro
  físico, colisiones, recuperación automática del personaje, minimapa basado en la misma
  geometría y mapa holográfico con viaje rápido.
- Protagonista caricatura personalizable con animaciones procedurales (caminar, correr, saltar, esquivar,
  agacharse, examinar, escanear, usar terminales, recoger, hablar).
- **Investigación 01 completa** (10 fases): expediente, anomalía, exploración, escáner con
  evidencias ocultas, panel de evidencias con dibujo rotable y ampliable, marcado de fragmentos, comparación de fuentes,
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
| Sprites dibujados por un ilustrador | No | Todo el arte es vectorial procedural en estilo caricatura (0 descargas de imágenes). |
| Aplicación ejecutable de escritorio | No | Se distribuye como web estática (funciona sin conexión tras la primera carga). |
| Clasificaciones con alias | No | No requeridas para la investigación 01. |

## Errores conocidos / limitaciones técnicas

- El rendimiento solo se midió en un contenedor sin GPU (43–60 FPS); falta medir en los equipos del
  colegio con el monitor integrado (ver `INFORME_PRUEBAS.md`).
- Los edificios se ven desde una perspectiva 3/4 fija; no se puede girar la cámara (decisión de diseño 2D).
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

## Cambio de versión 0.1 → 0.2

A pedido del equipo, el juego pasó de 3D (Three.js) a **2D estilo caricatura** (Canvas 2D). Se
conservaron sin cambios la misión, el tablero, las preguntas, el motor adaptativo, el guardado, los
idiomas y la accesibilidad. Mejoras derivadas: ya no hay captura del puntero (los diálogos se pueden
pulsar con el ratón), se puede caminar haciendo clic o tocando el mapa, y el paquete pasó de 206 KB a
66 KB.

## Cambio de versión 0.2 → 0.3

- Arte menos infantil: paleta natural, contornos finos, sombreado en paredes y techos, personaje con
  proporciones juveniles (no chibi) y animación de respiración, parpadeo, inclinación al correr.
- Más animación: 9 estudiantes que caminan por los caminos y saludan, aves, hojas que caen, sombras de
  nubes, polvo al correr y saltar, chispas al recoger y revelar evidencias, textos flotantes de puntos,
  onda del escáner, transiciones de pantalla y plano de cámara al aparecer la reconstrucción.
- Interfaz directa: botón JUGAR, flecha al objetivo, evidencias que se guardan solas, diálogos que
  avanzan solos, barra de acciones mínima y menú de pausa con el resto de opciones.

## Cambio de versión 0.3 → 0.4

- **Rendimiento:** el suelo y todos los objetos fijos se dibujan una sola vez en imágenes en caché
  (antes se redibujaban cientos de trazos por fotograma); la creación de esas imágenes se reparte
  entre fotogramas para evitar picos; la viñeta y los filtros pasan a una capa CSS estática; la
  interfaz ya no se reconstruye en cada fotograma; se eliminó el cambio dinámico de resolución (que
  causaba saltos). Medición en CI sin GPU: lógica del juego 1,2 ms (mediana) y 3,4 ms (p95) por fotograma.
- **Claridad:** pantalla «Cómo se juega» con 4 pasos al empezar, lista de pasos siempre visible con
  contadores, aviso contextual grande que dice qué tecla pulsar, etiqueta sobre el objeto cercano y
  anuncio animado al completar cada paso.
- **Color:** paleta viva y luminosa con sombras frías.
- **Animación:** pistas que flotan con halo pulsante, árboles que se mecen, transiciones.

## Cambio de versión 0.4 → 0.5

- **Criaturas NULL (mobs):** distorsiones que patrullan la zona de la anomalía, detectan al jugador
  (aviso «!»), lo persiguen (más lentas que él al caminar) y le restan **integridad**. Se purifican con
  la onda del escáner (Q, recarga 0,9 s); el «coloso» necesita tres impactos. Si la integridad llega a
  cero, el jugador vuelve a un punto seguro sin perder pistas. Desaparecen al resolver el tablero.
  Accesibilidad: Configuración → Criaturas NULL (normales / pasivas / desactivadas).
- **Modo concurso rehecho:** cada paso abre una tarjeta con «Qué demuestra» (para el jurado) y
  «Qué hacer»; un panel fijo muestra paso n/6, instrucción, progreso en vivo, «Hacerlo por mí» y
  «Siguiente paso»; termina con un resumen de los diferenciadores del proyecto.
- **Personaje ilustrado:** extremidades curvas, manos, sudadera con capucha, bolsillo y cordones,
  zapatillas, pelo con mechones, ojos con iris, sombreado suave y contornos de color.
- **Escenario:** textura de césped y flores, bancas, maceteros, papeleras, bicicletero, letrero del
  colegio, puertas con marquesina y rejillas en los techos.
- **Fallas corregidas:** en móvil los controles táctiles tapaban la barra, el aviso y los diálogos;
  los botones superiores se encimaban con la lista de pasos; el aviso pedía «WASD» en pantallas
  táctiles; el indicador de FPS se estiraba en el modo concurso; huecos en el suelo al cargar zonas.

## Cambio de versión 0.5 → 0.6

- **Error corregido (iPhone/Safari):** «InvalidStateError: The database connection is closing». Safari
  cierra la conexión de IndexedDB en segundo plano. Ahora el guardado se reconecta y reintenta solo,
  las escrituras van en cola (no se pisan), se guarda además una copia en localStorage, se guarda al
  pasar a segundo plano y nunca se muestra un error técnico. Verificado cerrando la conexión a la
  fuerza en mitad de la partida.
- **Momento de misión:** al empezar y al completar cada paso, el objetivo aparece grande en el centro
  (con barras cinematográficas) y luego se encoge volando hasta su recuadro; el recuadro de misión es
  compacto (paso actual + barra de progreso; lista completa al pasar el ratón).
- **Más animación y acabado:** capa de luz (resplandores en terminales, balizas, farolas, IRIS,
  pistas, criaturas y anomalía), motas de luz, gradación cálida, las pistas vuelan al recuadro al
  recogerlas, logotipo y botón JUGAR con brillo animado, entrada escalonada del menú.
- **Rendimiento:** se retiró el desenfoque de fondo de los paneles (muy costoso en iOS) y la capa de
  luz se limita a las 14 luces más cercanas (desactivada en el perfil Rendimiento).

## Cambio de versión 0.6 → 0.7 — historia clara, orden cronológico, interfaz simple

- **Trama en orden:** Prólogo (3 escenas narradas con la cámara recorriendo el colegio: el año 2045 y
  HISTORY PROTOCOL → NULL altera la aldea → tu misión) → Capítulo 1 «La alarma» → Capítulo 2 «Las
  pistas» → Capítulo 3 «La verdad» → Capítulo 4 «El desafío de NULL» → Epílogo. Cada capítulo abre con
  una tarjeta de una frase que luego se encoge hacia la barra de objetivo.
- **Epílogo cronológico:** «Lo que realmente pasó», línea de tiempo del Sitio A (recolección → almacenamiento
  y vida fija → expansión de cultivos → aldea agrícola, no imperio), el Sitio B en paralelo y lo que NULL inventó.
- **Interfaz mínima:** una sola barra arriba (capítulo, objetivo, progreso y teclas útiles), minimapa y
  flecha. Se retiraron la barra de herramientas, la lista de pasos, los avisos duplicados y el contador
  de FPS (opcional en Configuración). La integridad solo aparece si recibes daño. IRIS habla con
  subtítulos breves sin botones. Menú de pausa con 5 opciones (Continuar, Diario, Entrenamiento,
  Configuración, Menú principal). Menú principal: JUGAR, Modo concurso, Configuración e idioma.
- **Diario de la investigación:** los capítulos en orden con su estado.
- La introducción cinematográfica ya no se impone al abrir: el prólogo cuenta la historia al empezar.

## Cambio de versión 0.7 → 0.8 — combate claro, personajes secundarios y animación

- **Fallas al atacar corregidas:**
  - El anillo del escáner medía 2,6 m en pantalla pero el alcance real era 7 m: ahora el anillo y el
    círculo punteado de alcance coinciden exactamente con el área que purifica (8 m).
  - Las pulsaciones durante la recarga se perdían sin aviso: ahora se guardan y se disparan solas, y la
    recarga (0,55 s) se ve como un arco bajo el personaje.
  - Si las criaturas estaban lejos, Q no hacía nada: ahora un rayo automático alcanza a la más cercana (15 m).
  - En iPhone, el botón «Escáner» no respondía mientras se usaba el joystick (iOS no genera «click» con otro
    dedo en pantalla): los botones táctiles ahora responden al tocar (pointerdown).
  - Cada Q mostraba avisos del escáner que tapaban la pantalla: en combate ya no se muestran y los avisos
    repetidos no se apilan.
- **Criaturas legibles:** se preparan antes de embestir (círculo rojo con flecha), embisten, quedan aturdidas
  (estrellas) tras atacar o recibir un impacto; destello al recibir daño; barra de vida del coloso siempre visible.
- **Animaciones nuevas del personaje:** ataque con el escáner (brazo extendido y destello, se gira hacia la
  criatura), golpe recibido (retroceso y ojos cerrados), celebración al vencer al coloso, saludo, mirar el
  escáner en reposo. Los estudiantes que caminan saludan con la mano.
- **Personajes secundarios:** Dra. Elena Quishpe, Mateo Andrade, Prof. Andrés Cevallos, Valeria Ortiz y Don Luis,
  con vestuario propio (bata, chaleco, gorra, gafas, barba), objeto animado (tableta, escáner, libro, carpeta,
  escoba), diálogos distintos en cada capítulo (ES/EN) y aviso «!» cuando tienen algo nuevo.
  Sus diálogos son pistas de razonamiento y contexto narrativo, no contenido curricular validado.

## Cambio de versión 0.8 → 0.9 — Lumi y tareas claras por todo el colegio

- **Pistas repartidas por todo el mapa** (modo historia): canchas (postes e informe ARCH-7), domos del
  Laboratorio Beta, edificio lateral del Laboratorio Omega, jardín del Centro de Entrenamiento (oculta), patio del
  Archivo Histórico y cancha de fútbol suroeste (oculta). Narrativa: NULL dispersó los fragmentos. El modo concurso
  conserva la disposición compacta junto a la anomalía para caber en 5 minutos.
- **Pistas ocultas señalizadas** con un círculo punteado y «?»: se revelan escaneando a menos de 12 m.
- **Instrucciones en cada tarea:** barra de objetivo según la situación («Ve a: Domos · Laboratorio Beta»,
  «Pulsa el escáner junto al «?»», «Examina…», «Marca las 3 frases FALSAS 0/3»); letrero con lugar y distancia bajo
  la flecha; recuadros «TU TAREA» en el panel de evidencias, en el informe ARCH-7 y en el tablero.
- **Lumi** (antes IRIS): presentación animada al empezar; va delante con flecha y estela; globos con la tarea;
  expresiones (saludo, alegría, alerta, tristeza, señalar); ayuda paso a paso con H, tocándola o con el botón
  «✦ Lumi»; avisa de los personajes con novedades y comenta lo que dicen.
- **Personajes secundarios más vivos:** saludan con la mano al acercarte, gesticulan mientras hablan (con puntos
  «…»), y tienen gestos propios en reposo (mirar la tableta, pasar página, celebrar, escanear, saludar).
- Las criaturas NULL rondan la pista que estás buscando.

## Cambio de versión 0.9 → 0.10 — más interacción con Lumi y más animación

- **Menú de conversación con Lumi** (H, tocarla o botón «✦ Lumi»), sin bloquear el juego: ¿Qué hago ahora?,
  Muéstrame dónde (vuelo + plano de cámara), Resumen de la historia, ¿Quién es quién?, ¡Chócala!, ¡Haz un truco!
- **Lumi reacciona a todo:** escanea contigo, salta cuando saltas, celebra cada pista con confeti y un mensaje con el
  contador, celebra cada capítulo, se ríe con cosquillas (3 toques), te llama la atención si estás quieto 14 s.
  Nuevas expresiones: rizo con notas musicales, choque de manos, risa con mejillas sonrosadas.
- **Personaje:** nuevas animaciones de estirarse, bailar, chocar los cinco, celebrar al guardar una pista y
  elasticidad al saltar; en reposo alterna mirar el escáner, estirarse y saludar.
- **Mundo:** mariposas que revolotean y huyen al acercarte, dos estudiantes jugando a la pelota en la cancha de
  fútbol, confeti en las celebraciones.

## Cambio de versión 0.10 → 0.11 — 2D plano y secuencia por niveles

- **Vista 2D plana desde arriba (como un mapa)**: edificios, domos, torre central y núcleo NULL se dibujan sin altura; los domos son círculos vistos desde arriba. Los personajes siguen como figuras (estilo RPG cenital).
- **Historia por niveles** (`src/systems/Levels.ts`): cada lugar del colegio es un nivel con mini-historia y tareas EN ORDEN:
  1. La alarma (Central de Operaciones) · 2. La anomalía (Canchas) · 3. Los domos (Lab Beta) · 4. El laboratorio lateral (Lab Omega) · 5. El jardín (pista oculta) · 6. El archivo · 7. La cancha de fútbol (pista oculta) · 8. La verdad (informe ARCH-7 + tablero) · 9. El desafío de NULL.
- **Pantalla entre niveles** (`src/ui/LevelCard.ts`): «✓ Nivel n completado», barra de progreso de 9 niveles, lugar, historia, lista de tareas y botón «¡Vamos!».
- Las pistas de niveles futuros permanecen escondidas; el tablero solo se abre en el nivel 8.
- La barra superior muestra «NIVEL n/9 · título», la tarea actual y el progreso del nivel; la flecha, Lumi y la ayuda (H) siguen la tarea actual. Hablar con los personajes cuenta como tarea.
- El modo concurso (showcase) conserva su recorrido compacto sin niveles.
- Verificado: Vitest 23/23, E2E completo por niveles (`tests/e2e/smoke.mjs`), recorrido de los 9 niveles en escritorio e iPhone sin errores de consola, modo concurso OK.

## Cambio de versión 0.11 → 0.12 — cada nivel es una escena cerrada

- Cada nivel es una **escena**: solo se ve y se recorre el lugar del nivel (el resto del colegio queda oscuro tras un borde punteado). Al pulsar «¡Vamos!» el jugador aparece en la escena siguiente.
- No se puede salir de la escena ni usar el viaje rápido hasta terminar las tareas del nivel.
- Vista más plana: sin sombras proyectadas de edificios, domos y árboles; techos de un solo color.
- Mateo espera junto a las canchas (escena del nivel 2).
- El service worker revalida siempre con el servidor (evita ver versiones viejas en caché).

## Cambio de versión 0.12 → 0.13 — puertas de razonamiento

- Los niveles 2 a 8 terminan con una **Puerta de razonamiento**: una pregunta del banco A01 (no se inventó contenido nuevo) que hay que **acertar a la primera** para pasar al siguiente nivel.
- Si se falla, se muestra por qué cada opción no es correcta, una pista de Lumi y una **pregunta equivalente**; si se acierta esa, la puerta se abre. Si se cierra sin responder, E/«Usar» o la barra superior la vuelven a abrir con otra pregunta.
- Preguntas iniciales por nivel: L2 A01-Q01 · L3 Q02 · L4 Q03 · L5 Q05 · L6 Q07 · L7 Q08 · L8 Q10 (las ya vistas se sustituyen por otras no vistas del banco). El nivel 9 sigue siendo el desafío final de NULL con las preguntas restantes.
- Las respuestas de las puertas se guardan en `gateAnswers` y alimentan el perfil de destrezas.
- Verificado: E2E con las 7 puertas (incluido un fallo seguido de la equivalente), recorrido de niveles sin errores, modo concurso OK, Vitest 23/23.
