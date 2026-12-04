# Anillo de fuego (arma temporal)

Estado: **programado con los gráficos de Mariano** (2026-12-04): `ItemArmaFuego` (ítem e ícono del HUD) y `ArmaFuegoAmarillo` / `ArmaFuegoAzul` (la llama dando la vuelta). Falta: carta, grabado y sonidos. Código: `entidades/AnilloFuego.js`, `CONFIG.ANILLO_FUEGO`; prueba `anillo_fuego`.
Nombre provisorio.

## Idea
Un arma muy potente que no se elige como las otras: aparece rara vez en el nivel, reemplaza por un rato el arma que
tenés y, cuando se gasta, volvés a la de antes.

## Cómo llega
- Pergamino **positivo nuevo**. Con él, en cada nivel hay una chance chica de que caiga el arma en lugar de una moneda
  (como las minas y las bombas especiales de los pergaminos negativos, pero a favor). **Una sola vez por nivel.**
- Al tocarla, se equipa y **reemplaza por un rato** el arma que tenías (con su munición guardada).

## Cómo se usa
- El botón de tirar la dispara: **mata todo en un círculo alrededor de Moncho**.
- Se ve como llamas que nacen de Moncho, se abren, giran a su alrededor y desaparecen (gráficos de Mariano).
- **Munición: 3** para empezar (1 es poco, 2 es un número raro). Se calibra jugando.
- Al gastar el último, la pierde y **vuelve el arma que tenía**, con la munición que le quedaba.

## Con qué se combina (en el mapa de interacciones)
- Parry devuelve: los tiros enemigos que toca salen para afuera, tuyos.
- Fuego azul: las monedas que empuja dejan fuego azul al caer.
- Rebotes: lo que empuja es letal más rebotes.
- Fuego amigo: golpea al compañero (sin fuego amigo, lo empuja, como la katana).
- Sin decidir: trampas y tiles de fuego (hoy no les hace nada).

## Decidido (Mariano, 2026-12-04)
- En la Recolección **no mata nunca**: aturde, como todo. En la Cacería mata.
- El fantasma: lo frena una sola vez (como un golpe o un pisotón) y se enoja, como siempre.
- Rompe los tiros enemigos que toca (como el parry; con "parry devuelve", los devuelve).
- Moncho **no** queda protegido mientras giran las llamas.
- Se pierde al usar todos los tiros o si te matan; en los dos casos vuelve el arma de antes. En el HUD se ve el anillo y,
  al lado, la de antes transparente.
- El pergamino lo toma uno, pero el efecto es de todos; lo que cae lo agarra cualquiera.
- Cada moneda que cae tiene una chance (5 %, quizás menos) hasta que sale una vez en el nivel.
- Empuja monedas y talismanes, que salen como proyectiles de quien tiró.

## Hecho así (para revisar)
- No pasa al nivel siguiente: el nivel arranca con el arma de la partida (los tiros que sobraron se pierden).
- "Munición gratis" y la munición infinita de la Cacería no le cuentan (solo el gimnasio).
- Al jefe le pega (daño 3, como la explosión). Pendiente confirmar.
- Carga al agarrarlo: 4 llamas en cruz aparecen a 72 px, dan una vuelta y se juntan sobre Moncho en 500 ms, arrancando lento y acelerando (solo se ve).
- Tiro: al revés, salen de Moncho, dan una vuelta y se abren hasta 56 px en 400 ms, saliendo rápido y frenando (entre tiros, 500 ms); quema lo que queda dentro del
  círculo (más media llama), sin importar las paredes. Giran en sentido antihorario, como está dibujada la llama: cada
  llama usa el cuadro que corresponde a su lugar en el círculo, así una vuelta recorre los 16.
- Color: `CONFIG.ANILLO_FUEGO.color` ('amarillo' o 'azul'). Carta y grabado: copias de los del fuego azul.

## Qué hay que dibujar
- ~~El ítem, el ícono y la llama~~ (hechos).
- La carta y el grabado del pergamino.
- Sonido: a elegir en el laboratorio.

## Números iniciales (para calibrar en el gimnasio)
- Munición: 3.
- Radio: 56 px (tres tiles y medio); carga desde 72 px.
- Chance por moneda con el pergamino: 5 % (`CONFIG.ANILLO_FUEGO.prob`).
