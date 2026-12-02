# Matriz de correspondencia curricular — RAZONA STEEM

> **Estado: VALIDACIÓN PENDIENTE.** Durante el desarrollo no fue posible acceder a
> `educacion.gob.ec` ni a `recursos.educacion.gob.ec` (el dominio está bloqueado por la
> política de red del entorno de desarrollo). Por eso **ningún** código de destreza
> (CS.H.5.x.x), criterio (CE.CS.H.5.x), indicador (I.CS.H.5.x.x), unidad o número de página
> aparece en el juego como verificado: esos campos están en `null` en los archivos JSON.
> No se inventó ningún código.

## Procedimiento de validación (para el equipo docente)

1. Descargar el currículo vigente de Ciencias Sociales – Historia (BGU) y el currículo
   priorizado aplicable a 2026-2027 desde las fuentes oficiales.
2. Descargar los textos oficiales de Historia de 1.º, 2.º y 3.º BGU.
3. Para cada investigación de la tabla, confirmar el curso, la unidad, la destreza con
   criterio de desempeño y el indicador de evaluación, y anotar la página.
4. Completar en `public/data/questions/*.json` los campos `unit`, `skillCode`,
   `indicatorCode` y `page`, y cambiar `curriculum.status` a `validated`.
5. Ejecutar `npm run validate:content`.

## Matriz propuesta

| Investigación | Curso propuesto | Tema propuesto | Habilidades de razonamiento | Destreza oficial | Indicador | Estado |
|---|---|---|---|---|---|---|
| A01 El asentamiento desaparecido | 1.º BGU | Revolución neolítica: de la caza-recolección a la producción de alimentos; sedentarismo, excedente | Interpretación documental, causalidad, comparación, contradicciones, hipótesis | — | — | **Jugable · validación pendiente** |
| A02 El enigma de los primeros agricultores | 1.º BGU (propuesta) | Domesticación de plantas y animales | — | — | — | Planificada |
| A03 Las evidencias contradictorias | 1.º BGU (propuesta) | Historia e historiografía: fuentes y métodos | — | — | — | Planificada |
| A04 El origen de las jerarquías | 1.º BGU (propuesta) | Organización social y del trabajo | — | — | — | Planificada |
| A05 La civilización fragmentada | 1.º BGU (propuesta) | Primeras civilizaciones | — | — | — | Planificada |
| A06 El código del origen (final) | 1.º BGU | Integración Alpha (≥ 80 % de precisión) | — | — | — | Planificada |
| B07–B12 | 2.º BGU (propuesta) | Transformaciones políticas, económicas, culturales y revolucionarias | — | — | — | Planificadas |
| O13–O18 | 3.º BGU (propuesta) | América andina, conquista, colonia, independencia, Ecuador republicano | — | — | — | Planificadas |

La asignación de temas a cursos de B07–O18 **no** debe tomarse como definitiva: el documento de
diseño pide verificarla con el currículo antes de producir esas investigaciones.

## Banco de preguntas

| Banco | Preguntas | Básica | Intermedia | Avanzada | Experta | Estado |
|---|---|---|---|---|---|---|
| `alpha-a01.json` | 16 | 3 | 5 | 5 | 3 | Revisión interna completada · validación curricular pendiente |
| `training-examples.json` | 6 | 1 | 3 | 2 | 0 | Ejemplos 2–7 del documento de diseño |
| **Total** | **22** de 600 | | | | | |

Todas las preguntas tienen: ID único, contexto, evidencias, enunciado, 4 opciones, respuesta,
justificación, explicación de cada distractor, 3 pistas progresivas, dificultad, fuente y
traducción completa al inglés. Las pruebas automáticas verifican la estructura, la unicidad, que
la respuesta correcta no sea la opción más larga y que no haya preguntas de memoria pura.
