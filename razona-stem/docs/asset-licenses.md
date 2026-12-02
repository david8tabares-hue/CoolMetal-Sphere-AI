# Registro de recursos y licencias

## 1. Resumen

Todos los recursos gráficos y sonoros del proyecto son **originales y se generan por código** dentro del propio repositorio. No se descargaron fotografías de actores, imágenes de películas, la banda sonora oficial, ni bibliotecas de terceros. La única excepción (v1.4) son dos fuentes tipográficas libres incluidas en el propio sitio. El juego no realiza ninguna solicitud de red a otros dominios.

| Recurso | Ubicación | Origen | Licencia / estado |
|---|---|---|---|
| Logotipo «RAZONA STEM» | `js/scenes.js` (`RS.Art.logo`) y copia estática `assets/icons/logo.svg` (generada desde el mismo código) | Diseño vectorial original creado para este proyecto. No reproduce el logotipo cinematográfico de Harry Potter. | Propio del proyecto |
| Favicon (cristal) | `assets/icons/favicon.svg` | Original | Propio del proyecto |
| Retratos y figuras de personajes | `js/characters.js` | Ilustraciones SVG originales generadas por código: proporciones juveniles/adultas, rostro con volumen (degradados, sombra lateral, luz de contorno), ojos con iris, manos, túnicas con forro y pliegues, uniforme con corbata y bufanda de la casa | Arte propio. **No elimina los derechos asociados a los personajes representados** |
| Escenarios (castillo, Gran Comedor, Biblioteca, Pociones, Bosque, Sala de los Menesteres, Cámara) | `js/scenes.js` | SVG por capas generado por código con semillas deterministas | Propio del proyecto |
| Iconos de interfaz, glifos de hechizos, cristales e insignias | `js/scenes.js` (`RS.Art`) | Originales | Propio del proyecto |
| Ilustraciones de cada problema | `js/interactions.js` (`RS.Visuals`) | Originales, generadas a partir de los datos de cada pregunta | Propio del proyecto |
| Partículas, haces de hechizo, niebla, relámpagos, haces de luz volumétrica, gradación de color y grano | `js/animations.js`, `css/animations.css`, `css/main.css` | Canvas 2D y CSS (el grano es un filtro SVG en línea, sin archivos) | Propio del proyecto |
| Música y efectos de sonido | `js/audio.js` | Síntesis en tiempo real con Web Audio API (osciladores y ruido filtrado) | Propio del proyecto; sin archivos de audio |
| Tipografías | Fredoka (títulos) y Nunito (texto), subconjunto latino en `assets/fonts/*.woff2`, obtenidas del paquete npm @fontsource | Se distribuyen con el sitio | SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`) |
| Diálogos y narrativa | `js/scenes.js`, `js/question-bank.js`, `js/main.js` | Textos originales escritos para esta adaptación (incluye los diálogos indicados en la especificación) | Propio del proyecto |

Las carpetas `assets/characters`, `assets/backgrounds`, `assets/effects`, `assets/audio` y `assets/fonts` de la estructura sugerida **no se crearon** porque no hay archivos que guardar en ellas; no se generaron recursos ficticios para completar la estructura.

## 2. Propiedad intelectual de terceros

- Los nombres y características reconocibles de los personajes y lugares (Harry Potter, Hermione Granger, Ron Weasley, Luna Lovegood, Neville Longbottom, Draco Malfoy, Albus Dumbledore, Minerva McGonagall, Severus Snape, Rubeus Hagrid, Filius Flitwick, Lord Voldemort, Hogwarts, etc.) pertenecen a sus titulares de derechos (obra de J. K. Rowling y licenciatarios).
- Este es un **proyecto educativo no oficial**, sin fines comerciales, que no está afiliado, patrocinado ni aprobado por dichos titulares. El aviso aparece en la pantalla principal y en *Créditos*.
- Haber creado ilustraciones propias **no elimina** los derechos asociados a los personajes representados.
- **Cualquier publicación o comercialización deberá considerar los derechos correspondientes** y, en su caso, obtener las autorizaciones necesarias.

## 3. Cómo sustituir las ilustraciones por recursos autorizados

1. Coloca las imágenes autorizadas en `assets/characters/` (créala si no existe), por ejemplo `assets/characters/harry-retrato.png` y `assets/characters/harry-figura.png`.
2. En `js/characters.js`, en el personaje correspondiente, asigna:
   ```js
   portraitSrc: 'assets/characters/harry-retrato.png', // busto, proporción 200×240
   figureSrc: 'assets/characters/harry-figura.png'     // cuerpo entero, proporción 200×420, fondo transparente
   ```
3. El juego usará automáticamente `<img>` con esas rutas relativas en lugar del SVG generado. Las animaciones de aparición, lanzamiento y victoria se aplican al contenedor.
4. Documenta aquí el origen, el autor y la licencia de cada archivo nuevo.

Para escenarios, añade la imagen como primera capa del SVG correspondiente en `js/scenes.js` (elemento `<image href="assets/backgrounds/…">`) y documenta su licencia en esta tabla.
