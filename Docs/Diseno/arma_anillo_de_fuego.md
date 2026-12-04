# Anillo de fuego (arma temporal)

Estado: **programado con dibujos provisorios** (2026-12-04). Falta: los gráficos de Mariano (y él mira cómo funcionaba en el juego que lo inspiró). Código: `entidades/AnilloFuego.js`, `CONFIG.ANILLO_FUEGO`; prueba `anillo_fuego`.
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
- Dibujo provisorio: 8 llamas del fuego que se abren en 200 ms, dan 1,5 vueltas y se apagan a los 600 ms; el ítem y el
  ícono son un aro naranja hecho por código. Carta y grabado: copias de los del fuego azul.

## Qué hay que dibujar
- El ítem en el piso (lo que cae en lugar de la moneda).
- El ícono del HUD (16x16, como los de shuriken, bumerán y bomba).
- La animación de las llamas: nacen, se abren, giran y desaparecen.
- La carta y el grabado del pergamino.
- Sonido: a elegir en el laboratorio.

## Números iniciales (para calibrar en el gimnasio)
- Munición: 3.
- Radio: 40 px (dos tiles y medio), a ajustar con el dibujo.
- Chance por moneda con el pergamino: 5 % (`CONFIG.ANILLO_FUEGO.prob`).
