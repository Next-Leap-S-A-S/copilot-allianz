# Formación Copilot, equipos Allianz

**Publicado en:** https://next-leap-s-a-s.github.io/copilot-allianz/

Página con entrada (nombre y área), cuatro recuadros de sesión y la sesión 1 abierta: **Copilot para productividad**. Pestañas: Licencia, Retos (laboratorio de 6 retos con el caso transversal Siniestro 0417), Prompting, Chats, Reunión, Facilitator, Planner y OneNote. Cada herramienta trae qué hace, sus límites y 4 prompts largos por área y por necesidad (9 áreas).

Se edita en `src/` y se genera con `python3 src/build.py`, que revisa las reglas de redacción y escribe `index.html` como un único archivo:

- `template.html`: marcado, estilos y lógica.
- `sesion1.js`: áreas, sesiones, licencias.
- `retos.js`: los 6 retos y sus ejemplos de pantalla.
- `secciones/*.js`: prompt base por área para cada herramienta.
- `areas/*.js`: 3 prompts adicionales por herramienta y por área (`node src/check_area.js src/areas/<area>.js` los valida).
- `videos_app.js`: búsqueda, reproductor y enlaces directos de los videos de consulta.
- `videos_datos.js`: capítulos, preguntas y palabras clave. Se genera, no se edita.
- `videos_config.json`: una dirección por video.

## Videos de consulta

La sección se abre sin entrar con nombre y área. Para actualizarla cuando hay videos nuevos o cambiados:

    python3 src/videos_datos.py

El script lee `~/Documents/ALLIANZ` (o la carpeta que reciba como argumento), reescribe `videos_datos.js`, agrega los videos nuevos a `videos_config.json` y reconstruye `index.html`.

Este repositorio es público. La transcripción y los subtítulos no se copian. Los nombres propios que no estén en la lista `TERMINOS` del script se retiran y se informan. Revisa ese informe antes de publicar.

**Publicar un video.** Escribe en `videos_config.json` la dirección directa del archivo (MP4 H.264 recomendado) y corre `python3 src/build.py`. Con la dirección vacía el video aparece como pendiente, con sus capítulos. Los subtítulos se buscan junto al video, con el mismo nombre y extensión `.vtt`. Si el video vive en otro dominio, ese servidor debe permitir CORS para que carguen.

**Probar en local.** Abre `index.html` en el navegador. En local aparece una opción para elegir el video y el `.vtt` desde el computador. `python3 -m http.server` sirve para revisar la página, pero no permite saltar de minuto en un video servido por él porque ignora las peticiones por rangos.

**Enlaces directos** (los puede construir un agente externo):

| Enlace | Abre |
| --- | --- |
| `#videos` | La biblioteca |
| `#videos&q=plantilla%20de%20acta` | La biblioteca con la búsqueda hecha |
| `#video=3&cap=v3-c5` | El video 3 en ese capítulo |
| `#video=3&t=117` | El video 3 en el segundo 117 |

Si el video se vuelve a editar, los segundos cambian. El enlace por capítulo aguanta mejor mientras no se agreguen ni quiten capítulos.

La entrada no es una cuenta: guarda nombre, área y avance en el navegador (localStorage).
