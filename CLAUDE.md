# Ninja Moncho Plus

Juego de plataformas en pixel art hecho con **Phaser 3.80.1** (copia local en `lib/phaser.min.js`), en JavaScript plano
con módulos ES. No usa npm ni build. Lo desarrollan Mariano Trod y Santiago Tornau (repo `marianotrod/NinjaMonchoPlus`).

## Cómo correrlo
Hace falta un servidor estático (los módulos ES no cargan desde `file://`):
- VS Code Live Server (puerto 5501, ver `.vscode/settings.json`), o
- `python -m http.server 5501` desde la raíz del repo, y abrir http://localhost:5501
- Modo desarrollo: `?debug` (teclas de prueba) y `?debug&nivel=5&jugadores=2&jefe=oni` para arrancar en un nivel (`&mapa=n-valle` elige el mapa).
  `?debug&nivel=2&sala&mapa=sala-pergaminos` arranca en una sala de pergaminos.
  `?debug&gimnasio` (con `&jugadores=2` o `&mapa=`): gimnasio para calibrar (`sistemas/Gimnasio.js`). Tab o Select abre un menú
  que pausa: spawns, habilidades, armas y todos los números (default = el de hoy). Descarga `ajustes_gimnasio.json`:
  lista de `archivo`, `objeto`, `ruta`, `default` y `valor` para pasar al código como nuevos defaults.

## Estructura
- `main.js`: configuración de Phaser (512x288, arcade physics, gamepad), lista de escenas y escalado entero del canvas.
- `config.js`: `CONFIG` (vidas, tiempos, niveles, bonos), `FISICA` (salto, velocidades) y `PAD` (botones). Calibrar acá.
- `i18n.js`: textos es/en. Todo texto visible pasa por `i18n.t()` (que quita tildes de mayúsculas: la fuente no las tiene).
  En `v2` los textos salen solo de `i18n.js`. La API de Traducila fue un pedido para la entrega y quedó apagada (`TRADUCCIONES.activa` en `config.js`); `main` la sigue usando.
- `escenas/`: `BootScene` (carga todo, texturas, animaciones, preferencias) → `TitleScene` → `NinjaMonchoScene` (juego)
  con `UIScene` (HUD, carteles, paneles) y `PauseScene` encima; `HowToPlayScene`, `OptionsScene`, `CreditsScene`.
  Entre un nivel y el siguiente, `NinjaMonchoScene` arma la sala de pergaminos (nivel `sala-pergaminos`, fase `sala`).
- `entidades/`: `Ninja` (jugador, katana; máquina de estados `ESTADO` y protección en un solo lugar), `Enemigo` (rasgos saltarín/caminante/volador/lanzador), `Jefe`, `Fantasma`, `Armas` (proyectiles del jugador).
- `datos/`: `Bestiario` (enemigos), `Eventos` (catálogo de eventos), `Graficos` (los PNG sueltos de `public/assets/graficos/`), `Animaciones` (cuadros de cada animación de los enemigos con hoja), `Pergaminos` (catálogo de efectos: agregar uno es agregar una entrada). `reglas/`: `Partida` (estado de la partida en el registry, con el build), `Pergaminos` (modificadores, qué puede salir y armado de cartas), `Fases` (qué vale en cada fase), `Resolvedor` (qué hace cada golpe), `Malabar` (combos en el aire con la katana, `FISICA.malabar`). `mundo/`: `Niveles` (carga y valida `public/niveles/`), `CargadorNivel` (arma el nivel en la escena), `Mundo` (wrap; por ahora solo en niveles con `"wrap": true`, como `n-wrap`), `Fuego` (tiles de fuego, bolas y llamas), `Fondo` (el fondo del mapa; el jefe y la sala tienen PNG propio en `public/assets/fondos/`, con fundido), `Ambiente` (efectos por fase sobre el fondo del mapa: Cacería rojiza, niebla con el fantasma; `CONFIG.AMBIENTES`).
- `sistemas/`: `Sonido` (volúmenes, música, beeps WebAudio), `Guardado` (localStorage), `Estilo` (texto), `PuertaPruebas`. `entrada/`: `Control` (teclado y joystick de cada jugador en acciones; teclas en `TECLAS` de `config.js`), `MenuInputManager`.
- Fases de `NinjaMonchoScene`: intro → recoleccion → transicion → caceria → nivelCompletado (o intro → jefe → nivelCompletado);
  perdiendoVida y fin interrumpen. La UI se entera por eventos (`this.events.emit(...)`).
- Reglas de juego: se consulta `this.reglas` (tabla de `reglas/Fases.js`), no `this.fase`. Todo golpe pasa por `resolverGolpe` (`reglas/Resolvedor.js`).
  La protección es de cada personaje (`PROTECCION`: normal, invulnerable = aturdible sin daño, intocable): `Ninja.proteccion`
  y `Enemigo.proteccion` parten de la de su bando en la fase (`ninjas`, `enemigos`) y su estado la sube. Se pregunta al
  personaje, no a la fase (enfoque sistémico: características de los personajes, no excepciones en las armas).
  Los proyectiles viven en un solo grupo (`this.proyectiles`), cada uno con `bando` y `duenio`.
- Tiles de `MapTileSet.png`: 512 px de ancho (32 columnas); crece hacia abajo y no cambia de ancho. Los bloques con nombre
  de la paleta del editor están en `public/assets/tiles/MapTileSet.json` (`secciones`: nombre y rectángulo col, fila, ancho, alto). Los especiales (relleno magenta, trampa, piedra y los 4 cuadros del fuego) están en la última fila, desde el 1504
  (`TILES` en `config.js`): reacomodar el resto de la hoja no los mueve. Respaldo de la hoja anterior en `public/assets/sin_usar/`.
- `public/niveles/`: un JSON por nivel más `indice.json`. Capas: `fondo`, `skin`, `bordes` (opcional: encima del skin, tiles con
  transparencia para contornos irregulares; solo se escribe si tiene algo), `logica` y `objetos`. Todo el dibujo va detrás de Moncho. `public/assets/`: `musica/`, `sonidos/`, `sprites/` (hojas de cuadros),
  `tiles/` (`MapTileSet.png`), `fondos/`, `graficos/` (sueltos), `pergaminos/`; `sin_usar/` no se carga. `Docs/`: GDD, GDD técnico, lore, `Roadmap.md` y `Bitacora.md`.
- `tools/editor/`: editor de niveles. Con el juego servido, abrir http://localhost:5501/tools/editor/ en Chrome o Edge.
  Online, Probar no guarda: le pasa el nivel al juego por localStorage (`?debug&borrador`). Junto a Probar se elige en qué
  fase empieza (`&fase=caceria`), si corre el reloj (`&sinTiempo`) y qué enemigos aparecen (`&enemigos=nivel:5`, `esqueleto:2,samurai:1` o `ninguno`).
- `tools/interacciones/`: mapa de interacciones de los pergaminos (http://localhost:5501/tools/interacciones/): qué sistema
  toca cada uno, combos, huecos. Escrito a mano en `datos.js`: al agregar o cambiar un pergamino, actualizarlo (el
  escenario `interacciones` falla si falta uno).
- `tools/`: scripts de soporte (no son parte del juego). `.venv/` y `node_modules/` no se versionan.

## Para ahorrar tokens
- Probar cambios sin abrir el juego: desde **PowerShell** (desde Git Bash Edge no arranca), `.\tools\navegador\probar.ps1`
  corre todos los escenarios de `tools/navegador/escenarios/` (o `probar.ps1 golpes` uno solo). Usa su propio servidor (`servidor.py`) en el
  puerto 5599, para no chocar con Live Server, que recarga la página al guardarse una captura; usa Edge sin ventana, verifica resultados y termina con ✔/✘ por verificación y un total. Si no hay Node
  instalado, usa el portable de `%LOCALAPPDATA%\node-portable`. **Cuánto correr** (la batería completa tarda más de 10 minutos):
  - Cambio chico o de calibración (números, textos, editor, un enemigo): solo los escenarios relacionados (`probar.ps1 paredes`).
  - La batería completa, **solo con permiso de Mariano**: proponerla y decir por qué hace falta (por ejemplo, después de
    varios incrementos o de un cambio en algo compartido: física o estados del ninja, reglas, golpes, fases, carga de niveles).
- Los escenarios hablan con el juego a través de `window.prueba` (`sistemas/PuertaPruebas.js`, solo con `?debug`), no con
  las variables internas. Al reorganizar código se adapta la puerta, no los escenarios. Formato de los pasos: ver `probar.js`.
- Algo raro en una partida de Mariano: F8 (o "Guardar registro" en la pausa) descarga `registro_FECHA.json` (eventos de la sesión y cuadros de
  los últimos 90 s; cada vez que actúa un pergamino y un resumen por nivel; también se baja solo al perder una vida; `sistemas/Registro.js`). Está en Descargas: leerlo en vez de adivinar.
- Revisar sintaxis rápido: copiar el `.js` a un `.mjs` temporal y `node --check`.
- Inventario de assets en lugar de abrir imágenes: `.venv/Scripts/python tools/assets_info.py`
- Documentos docx/pdf/pptx/xlsx: dejarlos en `Docs/fuentes/` y correr `.venv/Scripts/python tools/convertir_docs.py`;
  leer el `.md` que queda en `Docs/convertidos/`. Un archivo suelto: `.venv/Scripts/markitdown archivo.pdf -o archivo.md`.
- Buscar en el código con ripgrep antes de leer archivos enteros. `NinjaMonchoScene.js` es el más grande.

## Convenciones
- Código, comentarios y commits en español, como el código existente.
- Git guarda los archivos de texto con LF (`core.autocrlf` del sistema los pasa a CRLF en el directorio de trabajo).
- Al final de cada sesión, agregar una entrada breve arriba de todo en `Docs/Bitacora.md` (fecha, quién, qué se hizo, pendientes).
- Trabajar en ramas y no pushear a `main` sin acordarlo con Mariano.
