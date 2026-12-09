# Emparches

Lugares donde el código trata un caso puntual por nombre o tapa un problema en vez de resolverlo con una regla
general. Se revisan de a uno con Mariano; al resolver uno, tacharlo (~~así~~) y anotar qué se hizo.
Armada el 2026-12-06 (después del commit 04f1a12).

## A. Casos a medida que podrían ser propiedades

1. ~~**Un tiro que nace metido en la pared se resuelve de dos maneras.**~~ Hecho (2026-12-06): una sola regla para
   todos los tiros, de jugadores y de demonios (`acomodarEnPared` en la escena, `sacarDeLaPared` en
   `mundo/CargadorNivel.js`): nace adelante de quien lo tira, como siempre (sin retraso), y si hay un bloque sólido en
   el medio, contra su cara; choca como cualquiera. Si igual queda metido (nació en una pared sin nadie atrás), se rompe.
2. ~~**El arma recién tirada se oculta**~~ Hecho: ya no hace falta (se fue `ocultarAlSalir`).
3. ~~**El dibujo de la bomba se parte en bola y chispas**~~ Se deja como está (2026-12-06, Mariano): con el brillo apagado
   ya no hace falta, pero no molesta, la estela casi no cambia, y si se vuelve a prender el brillo ya está resuelto
   (`separarBomba` en `escenas/BootScene.js`, `ponerChispas` en `entidades/Armas.js`).
4. ~~**El fuego pregunta `tipo === 'bolaAzul'`**~~ Hecho (2026-12-06): `dejaLlama` y `alChocarPared` ('choca',
   'rebota' o 'atraviesa', que reemplaza a `rebota` y a `atraviesaBloques`) son del comportamiento. El dibujo del fuego
   sale de a quién daña (`dibujoDePeligro` en `mundo/Peligros.js`, `DIBUJOS_FUEGO` en `datos/Graficos.js`): naranja a
   los jugadores, azul a los demonios, magenta a todos; los mismos colores que la estela. Sin tintes.
5. ~~**Jefes con números en el código:**~~ Se deja (2026-12-08, Mariano): los jefes van a ser muy distintos entre sí y
   hay que desarrollarlos de nuevo; se ordena cuando se haga (pendiente en la bitácora). Hoy: el rey tira 7 por ráfaga y
   los demás 5; el espectro invoca espíritus cada dos ráfagas (`entidades/Jefe.js`, `iniciarRafaga`).
6. ~~**Animaciones de enemigos con excepciones:**~~ `preparaArco` no descuenta el último cuadro (`duracionDe`); el samurái
   se hace bolita a mitad del brinco; el pato usa el tambor como aviso solo si tiene rayo; los enemigos sin hoja usan
   cuadros fijos 2 y 3 (`entidades/Enemigo.js`, `animarCaminante` y `animarConHoja`). Pasar cada una a datos.
   Hecho en parte (2026-12-08): `alBajar` en la animación (el brinco del samurái: `brinco` al subir, `carga` al bajar);
   el aviso antes de tirar usa la animación `aviso` si el enemigo la tiene (el pato ya no toca el tambor en el aviso:
   el tambor es el ataque); se borraron los cuadros fijos (código muerto: todos los que caminan tienen hoja).
   Y `sueltaEnElUltimo` (la flecha del samurái y la cuchilla del esqueleto salen al llegar al último cuadro; lo demás,
   como apuntar con `preparaArco`, dura la animación entera).
7. ~~**La carga (mantener apretado) solo existe para la bomba**~~ Hecho (2026-12-09): el Ninja mira si el arma tiene
   `carga` en `ARMAS` (`puedeCargar`, `cargaArma`), no su nombre; cambiar de arma en medio corta la carga. Qué hace la
   fuerza lo decide cada arma al disparar (hoy solo la bomba; las demás, cuando se haga el 8).
8. **El disparo tiene una rama por arma** (shuriken, bumerán, bomba, anillo) y "un solo bumerán a la vez" se controla
   en varios lugares (`entidades/Armas.js`, `dispararArma`). Lo más razonable de la lista; se podría describir cada arma
   por cómo sale (velocidad, ángulo, gravedad, uno a la vez).

## B. Excepciones en las reglas

9. **Nadie en pie:** lo de los jugadores solo aturde y el reloj se frena. Está en tres lugares
   (`reglas/Resolvedor.js`, `nadieEnPie` y `tickReloj` en `escenas/NinjaMonchoScene.js`). Podría ser una fila de
   `reglas/Fases.js`.
10. **El fantasma mata en cualquier fase e ignora la protección** (`reglas/Resolvedor.js`, `golpearNinja`). Decisión de
    diseño escrita como excepción: podría ser una propiedad del golpe (`ignoraProteccion`).
11. **150 ms en que tus proyectiles no le pegan a un aliado ni a vos** (`proyectilGolpea`). Número mágico: a `config.js`.
12. **Un proyectil ignora un segundo choque con el escenario dentro de 120 ms** (`chocarProyectil`). Antirebote; número
    mágico.
13. **`enCaidaPesada = false` en 7 lugares** (`entidades/Ninja.js` y el rebote sobre el compañero en la escena). Estado
    disperso: debería vivir en la máquina de estados `ESTADO`.
14. **`item.tocaba`:** un ítem que sale desde el piso no cuenta ese contacto como rebote (`reglas/Resolvedor.js`,
    `lanzarItem`; `contarRebotesItem` en la escena). Bandera para un caso borde.
15. **La pausa de fase escala la física por 1e6** para frenarla (`sistemas/PausaDeFase.js`). Funciona, pero es un
    truco: Phaser tiene `physics.world.pause()`.
16. **Gimnasio: rellenar las vidas espera un cuadro** (`delayedCall(0)`, `sistemas/Gimnasio.js`). Baja prioridad.

## C. Defensivos razonables (se dejan)

- Recorrer copias de las listas (`.slice()`) cuando algo se puede destruir en el medio (arregló el cuelgue de la moneda
  rota).
- El buffer de botones durante la pausa (`Ninja.entradaConPausa`).
- `hayParedEntre` ignora los 2 px de cada punta, para que algo apoyado contra una pared no cuente como tapado.
