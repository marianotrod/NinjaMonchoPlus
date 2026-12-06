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
3. **El dibujo de la bomba se parte en bola y chispas** para que el brillo de peligro no tiemble (`separarBomba` en
   `escenas/BootScene.js`, `ponerChispas` en `entidades/Armas.js`). Si se apaga el brillo de las armas, se puede sacar;
   si no, generalizarlo a cualquier dibujo con partes que cambian.
4. **El fuego pregunta `tipo === 'bolaAzul'`** para el color de la llama, y usa `p.rebota` (rebota en los bloques), que
   se confunde con el `alTocar: 'rebota'` del comportamiento (`mundo/Fuego.js`). Pasarlo al comportamiento
   (por ejemplo `dejaLlama`) y renombrar `rebota`.
5. **Jefes con números en el código:** el rey tira 7 por ráfaga y los demás 5; el espectro invoca espíritus cada dos
   ráfagas (`entidades/Jefe.js`, `iniciarRafaga`). Moverlo a los datos de `JEFES`.
6. **Animaciones de enemigos con excepciones:** `preparaArco` no descuenta el último cuadro (`duracionDe`); el samurái
   se hace bolita a mitad del brinco; el pato usa el tambor como aviso solo si tiene rayo; los enemigos sin hoja usan
   cuadros fijos 2 y 3 (`entidades/Enemigo.js`, `animarCaminante` y `animarConHoja`). Pasar cada una a datos.
7. **La carga (mantener apretado) solo existe para la bomba** (`entidades/Ninja.js`, `puedeCargarBomba`). Que el Ninja mire
   si el arma tiene `carga`, no su nombre.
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
