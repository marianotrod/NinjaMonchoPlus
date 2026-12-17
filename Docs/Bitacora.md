# Bitácora de trabajo

Registro breve de cada sesión: qué se hizo, decisiones y pendientes. Lo más nuevo va arriba.
El detalle fino de cada cambio está en `git log`.

---

## 2026-12-13 - Mariano y Claude: doble toque y curva de muerte

- Mariano: al morir antes de completar el combo caían "derecho" (sobre todo los saltarines): el combo se cortaba 500 ms después del último golpe o al tocar el piso, y recién ahí salía el cuerpo, con el empujón de siempre (sube unos 30 px y cae con la gravedad de Moncho). Charlado y decidido: un katanazo es un golpe común y el combo se empieza con doble toque.
- Un katanazo a un enemigo chico le saca vida (`hp`, `CONFIG.DAÑO_GOLPE`; hoy todos tienen 1). Sin vida, sale enseguida en la curva de muerte: arriba y en diagonal, lejos de Moncho, atravesando el escenario hasta salir de la pantalla (`FISICA.malabar.muerte`: 110, -200, gravedad 300 de más). Con vida, sale empujado y aturdido como siempre. Moncho no hace saltito con ese golpe.
- Doble toque: otro katanazo antes de `dobleToque` (350 ms), en el aire o en el piso, agarra al enemigo si está a menos de `agarre` (56 px), aunque el tajo no lo alcance de lleno (`pendienteDeAgarrar`), y empieza el combo (la unidad de antes). Mientras está en la curva, todavía en juego, no choca, no daña y solo la katana lo toca. Pasado el doble toque, el cuerpo sigue la misma curva.
- Los golpes del combo siguen sacando vida, pero quedarse sin vida no lo corta: solo llegar a `golpes`, y ahí sale como proyectil (sin cambios). Cortado antes: sin vida cae en la curva de muerte; con vida queda aturdido. En la Recolección no pierde vida: termina aturdido. El samurái queda igual (sin aturdir para la katana; aturdido, se le puede hacer el combo). Las otras muertes (armas, boulder, pisotón) siguen como estaban.
- Los cuerpos se borran al salir de la pantalla por abajo (o a los 3 s si la física está quieta). Se saca `malabar.lado`.
- Pruebas: `malabar` 21/21 (verificaciones nuevas: el katanazo que mata sale en la curva, el doble toque desde el piso, enemigo con vida de sobra; las del aire hacen el doble toque a 170 ms: sin el saltito del primer golpe, a 330 ms Moncho ya cayó y quedó lejos). `golpes`, `enemigos`, `katana_atraccion`, `samurai`, `boulder`, `pato_azul` y `armas` bien. `volador`, `esqueleto` y `combate` dan todo bien salvo la espera del arranque de la fase (la intermitente de siempre, tres veces seguidas).
- Mariano, pendiente: hacer el malabar más prolijo; animaciones de muerte propias más adelante.
- 2026-12-14. Mariano: el combo anda muy bien, pero el muerto "salta" y desaparece en el aire. En su registro, pasaba con el último de cada Cacería: al completarse el nivel se congela la física (`completarNivel`) y el cuerpo, que era un sprite con física, quedaba quieto en el aire hasta borrarse a los 3 s. Ahora el cuerpo se mueve solo, sin la física del mundo (`Enemigo.dejarCuerpo`: velocidad y gravedad propias en el `update` de la escena): sigue su curva aunque la física pare, atraviesa el escenario, no hace wrap y se borra al salir de la pantalla por abajo (o a los 5 s). El último de la Cacería, si el katanazo lo mata, muere en el acto (sin esperar el doble toque). Verificación nueva en `malabar` (22/22); `volador`, `esqueleto`, `golpes` y `enemigos` bien.
- Mariano: siguen "saltando y desapareciendo" (esqueletos, en el gimnasio). La lógica andaba (el cuerpo seguía la curva hasta salir de la pantalla): el cuadro de muerto del esqueleto era el 30, que en la hoja está vacío (el último dibujado es el 29): moría invisible, desde antes de estos cambios. Mariano: por ahora todos mueren con el primer cuadro de quieto, sin las animaciones de muerto (las revisamos una por una cuando dibuje las suyas), y nunca un cuadro vacío. Verificación nueva en `enemigos`: ninguna animación usa un cuadro vacío de la hoja (salvo `muerto`, sin usar). `esqueleto`, `pato_azul`, `samurai`, `volador`, `enemigos` y `malabar` bien.
- Prueba (Mariano): al empezar la unidad, en vez de pegarse el enemigo a Moncho, Moncho va hasta el enemigo en `FISICA.malabar.acercarse` (90 ms; la velocidad justa para llegar) y el enemigo espera donde está; después sigue como antes. Si Moncho no entra en ese lugar (o con 0), el enemigo se pega a Moncho como antes. `acercarseAlCombo` en `entidades/Ninja.js`. `malabar` 22/22 (la de la unidad ahora pide que el enemigo casi no se mueva y Moncho sí), `katana_atraccion` bien.
- Mariano: con un saltarín, Moncho se acomodó del otro lado del enemigo. En el registro: el segundo tajo salió hacia adelante con el saltarín 33 px a su espalda; el agarre del doble toque solo miraba la distancia, y Moncho fue a ponerse un tile "detrás" del enemigo según hacia dónde miraba (cruzó 52 px). Ahora el doble toque solo agarra del lado al que pega Moncho (`pendienteDeAgarrar`), y si al unirse el enemigo está a su espalda Moncho no va (se pega el enemigo). Verificación nueva en `malabar` (23/23).
- Mariano: un saltarín disparado "atravesó" un muro de un tile. Simulado en el gimnasio: el proyectil rebota bien contra el muro; lo que cruzaba era el cuerpo, al terminar el proyectil (2 rebotes, 2 s o frenar) moría y salía despedido lejos de Moncho atravesando el escenario, que después de rebotar es hacia el muro. Mariano: el que fue proyectil se desintegra. `terminarLanzamiento` (malabar completo y boulder) lo mata con `{ desintegrar: true }`: sin cuerpo, se parte en pedacitos de 4 px de su propio dibujo que se alejan y se desvanecen (`Enemigo.desintegrar`, `CONFIG.DESINTEGRAR`). Mariano va a hacer una animación: con una animación `desintegrar` en `datos/Animaciones.js`, se usa esa. `malabar` 23/23 tres veces (la de las salidas pide que no quede cuerpo; dos verificaciones que fallaban por tiempos con la máquina cargada ahora hacen el doble toque más rápido o arrancan subiendo), `boulder` y `enemigos` bien.
- Combo de piso y combo aéreo (charlado con Mariano). Empezado en el piso, el combo no sube: cada golpe empuja a Moncho un poco hacia adelante (`piso.avance`; lo frena una pared por la colisión), el enemigo queda a ras del piso y al completarlo sale casi horizontal (`piso.angulo`). Si Moncho se pasa de un borde y queda sin piso más que el coyote, sigue como aéreo. El tajo hacia arriba en el de piso es el lanzador: Moncho sube con el enemigo pegado (`lanzador.subida`) y sigue el juggle de siempre, con la misma cuenta (una vez por combo). En el aéreo, el tajo hacia abajo es el remate, en cualquier momento: Moncho hace un saltito, el enemigo baja como proyectil golpeando lo que encuentra y al tocar el piso suelta la onda de la caída pesada según cuánto cayó (`ondaCaidaPesada` ahora acepta otro origen; el registro anota "onda del remate") y se desintegra. En la Recolección queda aturdido y la onda solo aturde. Unido, el tajo sale siempre derecho; arriba o abajo (stick o flechas: `Ninja.tajoIntencion`) deciden. Mariano: quizá haga falta una pausa o efectos en el remate, y animaciones nuevas de Moncho y de la katana. `FISICA.malabar.piso`, `lanzador`, `remate`. Verificaciones nuevas en `malabar` (28/28): combo de piso, lanzador, remate en la Cacería y en la Recolección, pasarse de un borde. `caida_pesada`, `golpes`, `katana_atraccion`, `enemigos` y `boulder` bien. Las pruebas del malabar que dependen de tiempos reales fallan a veces con la máquina cargada.
- 2026-12-16, charlando (sin cambios todavía). Mariano: se siente fluido y variado (más fácil que antes pero desafiante), pero los movimientos están acartonados. Orden acordado: de a un cambio por vez, probando cada uno.
  - Lo que se vio: al empezar el combo en el piso el enemigo sube (curva de muerte del primer golpe) y después es "atraído" hacia Moncho al pegarse a ras del piso. Idea de Mariano (la original): el doble toque empieza el combo sin que el enemigo salga despedido; el golpe simple lo mata y lo hace saltar. Propuesta: una pausa de golpe en el enemigo (queda clavado y temblando ~200-250 ms); si en ese rato llega el segundo toque, empieza el combo desde donde está; si no, recién ahí sale en la curva de muerte (o empujado y aturdido). En el combo de piso, sin unidad (Mariano: que no formen bloque mientras están en el piso; si quedan en el aire, pasa a aéreo con la unidad). Pendiente: OK de Mariano a la pausa de golpe y su temblor.
  - Preguntas abiertas, para profundizar:
    1. Saltitos visuales del enemigo en el juggle aéreo (pequeños y variados, sin tocar la colisión de la unidad): ¿solo en el aéreo o también un temblorcito en el de piso?
    2. Pausas de Moncho (él quieto, el mundo sigue) en momentos marcados: antes del lanzador (preparación), en el remate (al tocar y quizá al llegar la onda), al disparar el combo completo. ¿Otros? ¿El primer golpe que mata?
    3. Lanzador estilo DMC3: pausa con preparación; el enemigo sale con un salto propio (venciendo la gravedad) hasta una altura; Moncho salta detrás con la misma curva y lo alcanza arriba, donde se vuelven a unir. a. ¿Moncho lo sigue siempre o solo manteniendo el ataque o el salto (si no, el enemigo cae solo)? b. ¿Qué altura (hoy unos 75 px; 3 o 4 tiles)? c. ¿Cuánto tarda Moncho en salir detrás (propuesta: 80-120 ms)?
    4. Animaciones de Moncho que harían falta: preparación del lanzador, tajo hacia arriba, salto detrás del enemigo, golpes del juggle (2 o 3 variantes), tajo del remate.
  - Hecho (sin subir; Mariano lo probó: "muy bien", pero la pausa y después el enemigo volando se ve raro, sobre todo con los saltarines): pausa de golpe (`dobleToque` 220 ms, `temblor` 1 px), doble toque medido por la pulsación (`Ninja.pulsoAtaque`; si se aprieta durante la pausa, el enemigo espera el segundo tajo hasta `esperaTajo` ms), combo de piso sin bloque (Moncho en combo pero sin cuerpo ensanchado; el enemigo va delante por su cuenta; pasa a aéreo si alguno queda sin piso). `malabar` 25/28 (fallan el combo de piso caminando, pasarse de un borde y el de `activo: false`): quedó así esperando el OK de Mariano.
  - Datos para el doble toque: machacando, una persona hace 6-8 pulsaciones por segundo (una cada 125-165 ms); un doble toque a propósito, 100-180 ms entre pulsaciones. Mariano propone una pausa de 125-165 ms. Dos pulsaciones tienen que ser dos tajos (respuesta inmediata).
- 2026-12-16, rediseño de vida, muerte, juggle, aturdimiento y daño (Mariano, charlado y con OK). Cuatro pasos, de a uno, probando cada uno:
  1. Vida y muerte.
  2. Contorno por vida en la Cacería: 1 rojo, 2 naranja, 3 amarillo, 4 o más (o sin golpear) nada; verde (o azul, a ver) para los invulnerables (Moncho intocable, enemigos de la Recolección, samurái sin aturdir; aturdido, rojo).
  3. Daño de las armas y una reacción por punto de daño (sacudón de 2 px con chispa y sonido, ~80 ms cada uno, sin tinte, hasta que Mariano dibuje la suya; si el golpe mata, directo a la muerte). Shuriken 2 sin empuje o mínimo; bumerán 1 con empuje; bomba y las otras explosiones 3 con empuje; dash que daña 1; monedas y talismanes 2 por ahora; fuego 1 al tocarlo y después ese enemigo es inmune a ese fuego un instante (por enemigo y por fuego); anillo 1 por llama (cada llama puede dañar a varios). Los medianos (2x2) y grandes no se empujan. Mariano todavía tiene que calibrar los daños (está bueno que un último proyectil mate al último enemigo).
  4. Aturdimiento nuevo: el pisotón no saca vida, solo aturde a los chicos (1x1); a los medianos y grandes se los pisa pero no se aturden; los que tienen pinchos lastiman al pisarlos. El boulder solo aturde, como el pisotón, pero puede empujar a varios chicos; contra un mediano o un jefe rebota. La onda de la caída pesada aturde. El aturdido cae como moneda con muy poco rebote y el tiempo para recuperarse cuenta recién quieto en el piso. Para que no quede en el loop del wrap vertical: un poco de movimiento de costado si no tiene. El remate (tajo abajo en el aéreo) quizá se saque: se parece mucho a la caída pesada.
  - Paso 1, hecho (sin subir): vida en `datos/Bestiario.js`: esqueleto 3, pato azul 3, murciélago (espíritu volador) 2, lanzador 2, saltarín 1, samurái 1 (invulnerable hasta aturdirlo). Se saca la pausa de golpe (`temblor`, `esperaTajo`, `Ninja.pulsoAtaque`). Un katanazo que deja sin vida mata en el acto, en la curva de muerte, con los puntos (el de 1 de vida no se jugglea). Si le queda vida, sale empujado sin aturdirse (`Enemigo.retroceder`: ese rato no se mueve por su cuenta, pero daña; Moncho no retrocede) con `FISICA.malabar.retroceso` (0,6) del empuje de un golpe común y cayendo como Moncho, y el doble toque (`dobleToque` 220 ms) empieza el juggle. En la Recolección el primer katanazo aturde, como antes. Juggle cortado (dejar de pegar, soltarlo, pegar a otro): cae desde donde está, sin saltar; sin vida muere atravesando el escenario, con vida queda aturdido. Completo: proyectil, como antes. El último enemigo espera a que termine el juggle. En el combo de piso el enemigo ya no queda atrasado cuando Moncho camina. Las armas (salvo la katana) todavía hacen lo de antes: si no matan, aturden (paso 3).
  - Pruebas: `malabar` 28/28; los escenarios de la katana que medían el golpe con "murió" ahora usan enemigos de 1 de vida o miran la vida (`katana_atraccion`, `katana_asistida`, `katana_dirigida`, `katana_pared`). `golpes`, `combate`, `combo_katana`, `katana_fallo`, `esqueleto`, `pato_azul`, `volador`, `samurai`, `enemigos`, `caida_pesada`, `boulder`, `gana_cayendo`, `zoom_golpe_final`, `pisar_desde_alto`, `armas`, `anillo_fuego`, `item_letal`, `proyectiles_buscan`, `proyectil_pared`, `explosiones_lanzan`, `estela`, `aviso_disparo`, `bomba_fuego_amigo`, `enemigos_nuevos`, `enemigos_sin_lugar` y `gimnasio` bien.
  - Paso 1 subido (7262b94). Mariano: el samurái pasa a 2 de vida, para poder jugglearlo (hecho con el paso 2).
  - Paso 2, hecho (sin subir): el contorno de 1 px (`NinjaMonchoScene.contornoDe`, cada cuadro) dice qué le pasa a cada uno. Verde (`COLORES.INMORTAL`, provisorio `#2EE87A`, esmeralda tirando al amarillo; quizá termine azul) reemplaza al dorado: en la intro y la Recolección, ninjas y enemigos (se sigue apagando con los talismanes); Moncho protegido (parpadeo después de un golpe, rodando, aturdido, salto de pared protegido; a ver si distrae o comunica); enemigos invulnerables (samurái sin aturdir). Enemigo ya dañado (`hp < hpMax`), por la vida que le queda (`COLORES_VIDA`, provisorios hasta que Mariano pase los suyos): 3 amarillo, 2 naranja, 1 rojo, 0 o menos gris oscuro (sigue en el juggle); 4 o más, nada. El samurái aturdido muestra su vida y al despertarse vuelve al verde. Sin contorno: recién aparecido (intocable, otra cosa), muerto, jefes, nunca dañado. Escenario nuevo `contorno` (3/3); `visual` (el recién aparecido ya no brilla; la Cacería se mira sin la protección de la prueba) y `brillo` adaptados. `malabar` 28/28 (el samurái aturdido ya abre el doble toque), `samurai`, `samurai_bolita`, `notas_ninja`, `parry_todo`, `golpes`, `combate`, `efectos_recoleccion` bien.
  - Paso 2 subido (a9f9323). Paso 3, respuestas de Mariano: los jefes quedan con el daño de hoy; el toque directo de la bomba sigue rebotando y aturdiendo; el bumerán pega una vez por pasada (ida, vuelta, cada ida nueva), como hoy, con 1; el fuego daña según su color (el azul solo a los enemigos), 1 y 500 ms de inmunidad a esa llama; el anillo: cada llama daña una vez por tiro a lo que toca (el tiro dura 400 ms; hoy es un círculo que crece); enemigo disparado como proyectil, 2 como las monedas; el que sobrevive a un arma no se aturde (reacción, empuje si corresponde, sigue dañando); cada golpe empuja lo mismo que antes y por cada punto hace la reacción (sacudón, chispa, sonido y una animación `daño` de 1 cuadro, por ahora el primero de quieto).
  - Paso 3a, hecho (sin subir; Mariano: "todo el enfoque debería ser así, más sistémico"): la protección es de cada personaje. `PROTECCION` (normal, invulnerable, intocable) pasa a `reglas/Fases.js`; la fase da la de cada bando (`ninjas`, `enemigos`, en lugar de `golpeAlNinja` y `enemigosVulnerables`) y el estado de cada uno la sube: `Ninja.proteccion` (`intocablePorEstado`: aparecer, aturdido, rodando, el parpadeo...; es lo que parpadea) y `Enemigo.proteccion` (entrando, intocable; el samurái sin aturdir, invulnerable). El Resolvedor, el malabar y el contorno le preguntan al personaje. Sin cambios en el juego, salvo que en el gimnasio Moncho lleva el verde (ahí es invulnerable). `prueba.jugador().invulnerable` sigue siendo el parpadeo; `proteccion` nuevo en `prueba.jugador()` y `prueba.enemigo()`. Escenarios adaptados a los nombres nuevos (`reglas`, `fase_prueba`, `peligros`, `explosiones_lanzan`, `malabar`, `contorno`). Bien: `reglas`, `fases`, `fase_prueba`, `peligros`, `explosiones_lanzan`, `contorno`, `malabar`, `visual`, `golpes`, `combate`, `samurai`, `fantasma`, `coop`, `gimnasio`, `notas_ninja`, `efectos_recoleccion`, `boulder`, `pisar_desde_alto`, `sala_probar`, `parry_fuego_amigo`.
  - Batería completa: 793/794. Lo único: `enemigos_nuevos` esperaba que el katanazo matara al samurái aturdido; con 2 de vida (paso 2, ya subido) le saca 1. Prueba ajustada (18/18).
- Idea para más adelante (Mariano): motivar cambios de ritmo, como el "freeflow" de los Batman. Golpe a tiempo: apretar en una ventana corta cuando el tajo anterior conecta da un tajo "a tiempo" (con señal visible y sonora); encadenarlos, aunque sea contra enemigos distintos, sube el flujo, y con flujo la atracción de la katana llega mucho más lejos (saltar de un enemigo a otro), los tajos salen más rápido y quizá suma puntos. Respuestas de Mariano: el premio va por moverse más lejos; machacar no tiene castigo, su premio es el combo que termina con el enemigo como proyectil; el flujo puede cortarse entre la Recolección y la Cacería (la pausa de fase es una pausa visual clara). Idea aparte: otro combo que multiplique todavía más los puntos al final.
- Charlado, para más adelante (Mariano: "ya lo veremos"): hoy un tajo que alcanza a otro enemigo chico en pleno combo corta el combo (el que llevaba muere) y al otro le da el golpe común. Ideas: que no corte (A) y una cola de enemigos en el combo (B): el de adelante con colisión, los otros dibujados encima con un corrimiento, sin chocar; al disparar al de adelante, pasa el siguiente. Sin protección durante el combo (C: no).

---

## 2026-12-10 - Mariano y Claude: malabar, combo corto contra combo completo

- Mariano, después de jugarlo: con un golpe solo el enemigo quedaba flotando un instante y después salía disparado solo, para cualquier lado (sobre todo el saltarín). La idea era otra: un golpe o un combo corto lo matan como siempre; solo el combo completo lo convierte en proyectil. Ahora, cortado antes de `FISICA.malabar.golpes` (dejar de pegar o tocar el piso), en la Cacería muere ahí, como de un katanazo común; al completar el combo sale disparado. Con un solo golpe el enemigo ya no flota: hace la curva y cae (flota recién desde el segundo golpe, ya enganchado). El combo pasa a 6 golpes (Mariano: 5 o 6). En la Recolección no cambia. `malabar` 13/13 (las pruebas del corte ahora piden que muera sin salir disparado, y la del golpe único que caiga).
- Mariano: el snap "a veces sí, a veces no" y parecía impedir el combo. En el registro de ayer: la mayoría de los malabares se cortaban en 1 a 3 golpes, seguidos de "combo cortado por fallos". El snap tiraba a Moncho a ~330 px/s, el golpe pegaba, y la atracción se cortaba solo en la vertical: en el aire seguía de largo con esa velocidad (frena despacio) y pasaba unos 38 px al enemigo, que en el malabar no se mueve de costado; quedaba detrás, los tajos siguientes no pegaban y se cortaba (una vez hasta cayó encima y lo pisó). Ahora, si el tajo que atrajo a Moncho pega, le devuelve la velocidad de costado que traía antes del snap (`llegarConAtraccion` en `entidades/Ninja.js`). Se recuerda por tajo y no en el impulso porque la atracción está calculada para llegar justo y suele terminar por tiempo un cuadro antes de pegar; si termina por tiempo sin pegar queda como antes (ese resto de velocidad es el que la hace tocar: devolverla también ahí rompía `katana_atraccion`). Verificación nueva en `malabar` (sin el arreglo Moncho queda 7 px pasado y el segundo golpe no pega). `malabar` 14/14; `katana_atraccion`, `katana_dirigida`, `katana_pared`, `katana_tiempo`, `combate` y `golpes` bien.
- Mariano: mejor, pero todavía inconsistente, sobre todo con el saltarín. Una sonda (borrada) con el saltarín suelto y tajos como de jugador (cada 120 y cada 280 ms, derechos o apuntados): una vez enganchado, completa los 6 golpes siempre y queda quieto respecto de Moncho; lo que falla es antes del primer golpe, cuando rebota alto. Lo distinto del saltarín estaba al dispararlo: cada lanzado volaba con su propia física, y el saltarín tiene un cuarto de la gravedad y rebote 1 (iba lejos y rebotaba en paredes, piso y techo; el que vuela, sin gravedad, iba derecho). Ahora, mientras un golpe lleva a un enemigo (el malabar y el lanzado, también el del boulder), todos caen como Moncho y ninguno rebota (`tomarFisicaDeGolpe` y `devolverFisica` en `entidades/Enemigo.js`); al terminar cada uno vuelve a lo suyo. Si el boulder alcanza a uno en malabar, toma lo guardado por el malabar.
- El registro anota cada tajo (`tajo`: si pegó, a quién enganchó, si atrajo, el ángulo, y el demonio más cercano: dx adelante, dy abajo, si estaba en malabar o aturdido) y el fin del malabar dónde quedó el enemigo. Para el próximo "a veces sí, a veces no": F8 justo después.
- Mariano: no cierra que el empuje final a veces los tire hacia abajo (salía en la línea del centro de Moncho al del enemigo: con el enemigo apenas más abajo, iba al piso). Opciones charladas: hacia donde se apunta el último tajo, siempre derecho, o la línea de antes sin bajar de horizontal; y el vuelo recto, en arco o en arco suave. Eligió apuntado y en arco: al completar el combo sale hacia donde apuntó el jugador en el último tajo (`katanaApunte`, no el ángulo al que lo giró el snap; derecho, diagonal o arriba, nunca abajo), del lado al que pegó, y vuela en arco cayendo como Moncho. Verificación nueva en `malabar` (16/16): en diagonal sale a 45°; derecho, con el enemigo 8 px más abajo, sale derecho.
- Registro de Mariano (con los tajos anotados): en unos 10 de los combos cortados el enemigo termina detrás de Moncho entre un golpe y el siguiente (dx 7 → -18 → -23: Moncho sigue avanzando con el stick y lo pasa; en el malabar el enemigo no se mueve de costado) y el tajo siguiente sale al aire. En los completos dx queda fijo (21, 21, 21…). Idea de Mariano, para charlar: enganchado, que el movimiento de costado no lo meta dentro del enemigo y que con cada golpe se acomoden a una posición estándar. Los disparados derechos parecían ir hacia abajo porque caían con la gravedad de Moncho.
- Empuje final: siempre un poco en diagonal hacia adelante (`salida.angulo` 25°), del lado al que pegó, apunte o no. Mariano: que el disparado sea un proyectil más, como las monedas empujadas ("parece que se resisten"; antes se moría a los 600 ms): sale a 300 (lo de la katana a una moneda), vuela con la gravedad del mundo, rebota 0,75 y roza el piso como ellas, y golpea a los otros mientras va rápido (`FISICA.velocidadItemLanzado`), hasta 2 rebotes o 2 s (`FISICA.itemLetal`); después muere (`comoMoneda` en `lanzarEnemigo`, `Enemigo.seguirComoMoneda`). El que vuela, mientras lo lleva un golpe, choca con el escenario como todos (antes lo atravesaba).
- Mariano: el pato azul caminaba al revés. Toda su hoja está dibujada mirando a la izquierda: sus animaciones llevan `espejo` (`datos/Animaciones.js`). `pato_azul` 5/5.
- Pruebas: `malabar` 16/16 en las corridas buenas, pero la máquina estaba cargada: `malabar` falló una vez por tiempos y `boulder` y `armas` no llegaban a la Recolección en 8 s. Medido: el juego llega a los 5-6 s, y con el código del último commit tarda lo mismo o más (7,6 s y una vez no llegó), así que no es el cambio. Repetir `boulder` con la máquina tranquila (antes del cambio de hoy, 15/15).
- Unidad del malabar (idea de Mariano): con el segundo golpe al mismo enemigo, si hay lugar delante, Moncho y el enemigo son una unidad: el enemigo pegado delante a un tile, con los pies a su altura, sin física propia (lo lleva Moncho cuadro a cuadro), y Moncho choca con el escenario con el ancho de los dos (29 px: su cuerpo pasa de 10 a 29 hacia adelante y vuelve al terminar). Mientras dura, Moncho no tiene poderes (ni salto, dash, armas ni pergaminos): pega, sigue con sus saltitos y camina a la mitad de su velocidad (`FISICA.malabar.velocidadUnido`, sin el pergamino de velocidad) sin darse vuelta; pegar hacia el otro lado lo da vuelta y suelta al que llevaba, y pegarle a otro enemigo también lo suelta (empieza otro combo). El que lleva no cuenta como contacto con Moncho. Cortado (dejar de pegar, soltarlo, que golpeen a Moncho), en la Cacería muere; completo, sale disparado alejándose de Moncho, en diagonal, como moneda. En la Recolección queda aturdido. Con esto ya no importa la física de cada enemigo durante el combo ni que Moncho lo pase. Código: `unir`, `ponerEnUnidad` y `soltarUnidad` en `reglas/Malabar.js`; `actuarEnCombo` en `entidades/Ninja.js`.
- Ya no explota ningún enemigo al morir (Mariano): todos caen despedidos, con su animación `muerto` si tiene una para caer (esqueleto, pato, samurái) y si no con el primer cuadro de quieto (el que vuela, con el de volar) hasta que Mariano dibuje las suyas. Sin la explosión chica al matar. La animación de explosión del que vuela queda sin usar.
- Puerta de pruebas: `prueba.forzarEntrada(n, { derecha: true })` suma a lo que lee el control (lo `recien...` vale un cuadro; `null` lo saca). `malabar` 20/20 (verificaciones nuevas: la unidad, caminar unido, el corte que cae y suelta, darse vuelta); `golpes` 18/18, `enemigos` 7/7. `volador` cambiado a la muerte nueva. Sin correr bien por la máquina cargada (un instalador usando 5 GB: las páginas no cargaban o no llegaban a la Recolección): `volador`, `esqueleto`, `pato_azul`, `samurai`, `combate`, `boulder`, `armas`. Pendiente correrlos.
- Mariano, al cierre: por ahora queda así, pero hay que hacerlo más prolijo. Pendiente: revisar cómo mueren los enemigos.
- `malabar` 15/15 (dos veces; verificaciones nuevas del saltarín disparado y del rebote durante el malabar); `boulder`, `explosiones_lanzan`, `golpes`, `enemigos`, `registro`, `katana_atraccion`, `combate` y `coop` bien.

---

## 2026-12-09 - Mariano y Claude: enemigos sin lugar para caminar y emparche 7

- Mariano: los enemigos que caminan, sobre un tile de un solo ancho, se daban vuelta como una ametralladora. Ya había una regla para el tile suelto, pero miraba solo 1 a 3 px pasando el borde del cuerpo; el caso que fallaba es el escalón de un tile contra una pared (la pirámide de `n-piramide`): chocaba con la pared, se daba vuelta, no veía piso, se daba vuelta otra vez (77 giros en 4 s). Ahora hay lugar para caminar solo si a un tile entero de su centro hay piso y no hay pared (`sinLugarParaCaminar` en `entidades/Enemigo.js`); sin lugar se queda quieto en idle, gira cada tanto (`CONFIG.GIRO_SIN_LUGAR`, 1,5 a 3,5 s) y no salta en el lugar (sí puede tirar o hacer una pausa). Escenario nuevo `enemigos_sin_lugar`; la prueba del tile suelto de `enemigos_nuevos` ahora pone al esqueleto corrido del centro y cuenta los giros.
- Emparche 7: la carga de mantener apretado es de cualquier arma con `carga` en `ARMAS` (no solo la bomba); cambiar de arma en medio la corta. `bomba_carga` (con dos verificaciones nuevas), `armas`, `armas_niveles` y `bomba_humo` bien.
- Sala en coop: arriba de la carta elegida aparece J1 o J2 del color de su Moncho (`CONFIG.COLOR_JUGADOR`: J1 rojo, J2 verde), y sube con la carta. Verificaciones nuevas en `sala_cartas` y `pergaminos`.
- Aturdidos: los enemigos que caminan, en el aviso de despertar (los últimos 500 ms, cuando parpadean) y apoyados, dan saltitos de 3 px cada vez que tocan el piso, para mostrar que se están reponiendo (sobre todo el samurái, que solo se le pega aturdido). `CONFIG.DESPERTAR.saltitos`. Verificación nueva en `samurai_bolita`; `despertar`, `samurai`, `esqueleto` y `golpes` bien.
- Las pruebas tardan a veces en arrancar la Recolección ("arranca la Recolección" por tiempo); al repetirlas pasan.
- Mariano: a veces la pausa no se cerraba con el joystick (con START o con Continuar se volvía a abrir). Al volver, el juego olvidaba qué botones venían apretados y el START todavía apretado (o el que había quedado guardado de cuando se abrió la pausa) contaba como una pulsación nueva. Ahora los botones apretados al volver no cuentan hasta que se sueltan; el ESC que se repite por quedar apretado tampoco. Escenario nuevo `pausa_joystick`, con un joystick simulado (reemplaza `navigator.getGamepads`; el `timestamp` tiene que ser de `performance.now()`, si no Phaser lo descarta); con el código anterior falla 4 de 6.
- Idea de Mariano, en pausa: coyote cuando el snap saca a Moncho del piso al vacío. Hoy el coyote (100 ms) se gasta mientras el snap lo arrastra (hasta 150 ms) y un salto en ese rato queda pisado por el impulso; la idea es que el coyote empiece a contar al terminar el snap, solo si arrancó en el piso.
- Malabar (prueba, idea de Mariano; `reglas/Malabar.js`, `FISICA.malabar`): la katana ya no despacha enseguida a un enemigo de un tile: lo levanta y, mientras se le siga pegando, queda en el aire aturdido y sin dañar; cada golpe le da a Moncho en el aire un saltito chico (casi no sube: no sirve para trepar). Se corta al dejar de pegar (500 ms), si el enemigo toca el piso o al quinto golpe: en la Cacería sale disparado de Moncho hacia él como proyectil (lo de `lanzarEnemigo` del boulder, que ahora acepta la salida) y muere al frenar; en la Recolección sale como de un katanazo común y queda aturdido. Al samurái sin aturdir no le pasa (para la katana); aturdido, sí. Mariano: que Moncho y el enemigo vayan subiendo juntos (air time): después de cada golpe los dos caen a no más de `caidaFlotando` (20 px/s; Moncho durante `flota` ms, abajo lo corta) y el saltito de Moncho es igual a la subida del enemigo (125): suben unos 3 px por golpe, siempre a tiro. Después de probarlo: Moncho no subía (pegaba desde el piso, y el saltito era solo en el aire): ahora cada golpe lo levanta también desde el piso; y el combo pasa a 10 golpes (5 era muy corto). Con el saltarín no andaba: tiene menos gravedad y se le escapaba para arriba; ahora, mientras dura el malabar, el enemigo tiene la gravedad de Moncho (también el saltarín y los que vuelan) y el mismo empujón (`saltito`), así hacen la misma curva; al terminar vuelve a la suya. Ya no hay `subida` aparte. Mariano, al cierre: es un avance, pero con el saltarín todavía se siente raro y hay que mejorar la sensación con todos; se retoma mañana. `malabar` prueba los cinco enemigos chicos. Con `activo: false` vuelve la katana de antes. Los números están en el gimnasio (sección Moncho). Escenario nuevo `malabar`; `katana_atraccion` ahora da por pegado también al que queda en malabar. El lanzado (también el del boulder) ahora se aturde desde cero (`reaturdir`), así no se despierta en el aire.
- Idea de Mariano, pendiente: enemigos "pesados" de 2 x 2 tiles, que aguanten más golpes o que haya que aturdir o eliminar de una manera especial.

---

## 2026-12-08 - Mariano y Claude: repaso de emparches

- Emparche 5 (números de los jefes en `Jefe.js`): se deja. Los jefes van a ser muy distintos entre sí.
- Emparche 6, en parte: las animaciones de los enemigos pueden tener `alBajar` (otra animación desde que empiezan a bajar de un salto; el samurái sube del brinco estirado y baja hecho bolita, ahora como dato en `datos/Animaciones.js`). El aviso antes de tirar usa la animación `aviso` si el enemigo la tiene; el pato ya no toca el tambor durante el aviso (el tambor es el ataque). Se borró el camino de cuadros fijos de los enemigos sin hoja (y `cuadros: true` del Bestiario): ya no había ninguno. `samurai`, `esqueleto`, `enemigos_nuevos`, `pato_azul`, `aviso_disparo` y `enemigos` bien.
- Emparche 6 terminado: `sueltaEnElUltimo` en la animación reemplaza el caso por nombre de `preparaArco` (también lo usa la cuchilla del esqueleto, que lo calculaba aparte).
- Samurái (idea de Mariano, para poder "baitear" la bolita): rodando ya no frena en los bordes, sigue y baja escalones o cae a pisos más bajos; si da contra una pared del mapa rebota con un brinco y queda aturdido 1,2 s (ahí la katana le pega). `carga.choque` en el Bestiario (`aturde`, `vx`, `vy`); la pared se reconoce por los bloques del mapa al costado (`hayParedHacia`), no por chocar con un jugador u otro enemigo. Escenario nuevo `samurai_bolita` (pirámide de `n-piramide`); `samurai`, `enemigos_nuevos`, `golpes`, `combate` y `enemigos` bien.
- Mariano: el juego se congeló dos veces en el gimnasio al pisar a un enemigo. Ahora el registro anota cada error de JavaScript (mensaje, archivo:línea y pila) y el primero baja el registro solo (`CONFIG.REGISTRO.alFallar`; verificación nueva en `registro`). Con eso salió la causa, que no tenía que ver con el samurái: los carteles del gimnasio (rebote, aterrizaje, el snap) se enganchaban al `update` de la escena y Phaser no los suelta al reiniciarla; después de cambiar de mapa dos veces, el primer rebote escribía en un cartel destruido y el juego se caía (solo con WebGL). Se sueltan al cerrar la escena (`cadaCuadro` en `sistemas/Gimnasio.js`), y también el que rellena las vidas. Escenario nuevo `gimnasio_reinicio` (falla con el código anterior); `gimnasio` bien.
- Revisión del mismo descuido en todo el código (escuchadores sin soltar y marcas en la escena, que Phaser reutiliza entre niveles): el resto ya se soltaba bien (al cerrar la escena o al destruirse el objeto); los del gimnasio global (Tab, el pincel) se instalan una sola vez a propósito. Faltaba `esGimnasio`, que no volvía a `false` (ahora se reinicia al empezar la escena). Para que no se vuelva a colar: `gimnasio_reinicio` y `transicion_nivel` comparan todos los eventos de la escena antes y después de reiniciarla o pasar de nivel.
- Pendiente: desarrollar los jefes (cada uno con su comportamiento propio); ahí sus números pasan a los datos de `JEFES`.

---

## 2026-12-07 - Mariano y Claude: Moncho se deslizaba en la pausa de fase

- Mariano perdió una vida al empezar la Cacería: con la pausa de fase Moncho siguió deslizándose solo y quedó sobre una trampa (de `trampasAlAzar`). El registro mostró la causa: venía caminando a la izquierda y durante toda la pausa no actuaba, pero al frenar y al arrancar la física sí se mueve (en cámara lenta) y arrastró la última velocidad; apretaba a la derecha y se fue 21 px a la izquierda.
- Regla general: el jugador actúa siempre que el mundo se mueve; solo con el juego quieto (el cartel) guarda lo que se aprieta (`juegoQuieto` en `sistemas/PausaDeFase.js`, que reemplaza a `enPausaDeFase` en `entidades/Ninja.js`).
- Escenario nuevo `pausa_fase_direccion` (falla con el código anterior, pasa ahora); `pausa_fase` y `pausa_fase_caida` bien.

---

## 2026-12-06 - Mariano y Claude: la bomba contra la pared (costuras entre tiles)

- La bomba tirada pegado a una pared y contra ella seguía quedándose arrastrando por el piso. Mariano lo recreó y guardó el registro (`n-torres`, pegado a la torre de un tile de ancho). Causa: cada tile es una caja de física aparte; al subir en diagonal contra una pared de tiles apilados, la bomba tocaba la esquina de abajo del tile de arriba (la costura entre los dos) y Phaser, que separa primero en vertical por la gravedad, la tomaba como un techo: perdía el impulso hacia arriba y, sin fricción, se arrastraba. No tenía que ver con dónde nace.
- Arreglo general: las caras de un bloque sólido que dan a otro sólido se apagan (`ajustarBordes` en `mundo/CargadorNivel.js`, al cargar el nivel y en `pintarCelda`); las pasarelas no cuentan como vecino. Vale para todo lo que choca con el mapa (Moncho, enemigos, ítems, proyectiles), que ya no se engancha en las costuras.
- Escenarios relacionados bien: `paredes`, `moncho_paredes`, `movimiento`, `fila_oculta`, `wrap`, `trepar_y_fuego`, `item_letal`, `caida_pesada`, enemigos (`esqueleto`, `samurai`, `volador`, `enemigos`), `boulder`, `fuego_azul`, armas, pisotones y `golpes`. `items_lanzados` fallaba desde el arreglo de ayer de la katana contra paredes: la prueba ponía a Moncho dentro del tile de fuego que sobresale del piso en `n-peligros` y, empujado, quedaba hundido en el piso, con bloque entre él y la moneda. Se corrió la prueba a piso libre; 9/9.
- La bomba se ve temblorosa (análisis, sin cambios todavía). La bola mide 8×8 y está centrada en un cuadro de 16×16; su caja de colisión mide 16×16, así que apoyada flota 4 px y rebota 4 px antes de la pared (raro, pero no tiembla). Sospecha principal: las chispas de la mecha (3 cuadros a 10 fps, ~8 pixeles que saltan alrededor) cambian la forma del brillo de peligro y de cada copia de la estela; además, la bomba lenta avanza a menos de 1 px por cuadro y con `roundPixels` se mueve a saltos. Mariano lo confirmó en el gimnasio: sin `brilloPeligro` se ve suave. Hecho: al cargar, `BootScene.separarBomba` parte `bomba.png` (sin tocarlo) en la bola (los pixeles iguales en todos los cuadros) y las chispas (los que cambian); la bomba es la bola, con brillo y estela, y las chispas van en un sprite aparte sin brillo que la sigue después de la física de cada cuadro. La caja de la bomba pasa de 16 a 10 px (`ARMAS.bomba.caja`, en el gimnasio). Mariano quizás apague el brillo de todas las armas (se ve más claro y la estela ya tiene el color): lo prueba y decide.
- Gimnasio: casilla "ver las cajas de colisión" en el menú (el debug de Phaser, en vivo: violeta lo que se mueve, azul los bloques). `gimnasio` 17/17.
- Rebote de la bomba: de 0,4 a 0,6 (`ARMAS.bomba.rebote`), para probar; a Mariano el segundo rebote le quedaba muy bajo. `armas`, `bomba_carga`, `bomba_humo`, `arma_pared`, `armas_niveles` y `explosiones_lanzan` bien.
- Mariano encontró que con fuego amigo la bomba que te tocaba se borraba sin explotar y el golpe de proyectil te aturdía. Charlado: las mecánicas tienen que ser generales, no a medida de un arma. Las reglas ya no preguntan qué proyectil es: cada uno tiene un comportamiento (`COMPORTAMIENTO` en `entidades/Armas.js`: `alTocar` golpea o rebota, `seRompeAlGolpear`, `pisaPasarelas`, `empujaItems`, `vuelve`, `vida` y `alTerminar`, `mecha`). La bomba ya no explota al tocar: rebota en los demonios y los aturde (en los jugadores, solo si el fuego amigo te alcanzaría) y explota al terminarse la mecha, que corre con el tiempo del juego (se frena en las pausas). El parry ya la alcanza: sin el pergamino la apaga sin explotar; con "devolver con parry" pasa a ser de quien la para, con la mecha reiniciada al 75 % de la anterior (`ARMAS.bomba.mecha.factor`) mientras no quede por debajo del 10 % de la original (`minimo`). Pisada a tiempo se apaga (a probar: puede parecer un error). El bumerán de otro jugador devuelto pasa a ser de quien lo para y vuelve a él. Lo que solo golpea una vez por tiro también vale contra los jugadores.
- Regla general: un demonio aturdido no se vuelve a aturdir ni se le alarga el aturdimiento hasta que se despierta (recibe el empujón y lo que lo mata). Para que nada se alargue o se trabe encadenando golpes.
- Escenario `bomba_fuego_amigo` 9/9 (rebote en demonio y compañero, sin fuego amigo lo atraviesa, parry que apaga y que devuelve con la mecha, mínimo, explosión por mecha, pisada, aturdimiento que no se alarga, bumerán devuelto). Mapa de interacciones actualizado. `armas` adaptado (la bomba tirada contra un demonio pegado ya no explota al tocarlo: lo aturde y explota al terminarse la mecha); `bumeran_altura` falló una vez, intermitente, y pasó dos veces seguidas. Pasan los otros 28 escenarios relacionados (armas, parry, bumerán, explosiones, anillo, efectos, fuego azul, ítems, golpes, combate, coop, interacciones).
- Lista de emparches (casos a medida y excepciones) en `Docs/Emparches.md`, para revisar punto por punto con Mariano. Puntos 1 y 2 hechos: nacer dentro de Moncho retrasaba el tiro unos ms (27 el shuriken, 45 a 100 la bomba). Ahora todo tiro, de un jugador o de un demonio, nace adelante de quien lo tira y, si hay una pared en el medio, contra su cara (`acomodarEnPared`); se fueron `romperSiNaceEnPared` y `ocultarAlSalir`. `arma_pared` verifica que sin pared nace 8 px adelante; `proyectil_pared`, armas, enemigos que tiran (pato, esqueleto, samurái), bumerán, parry, `peligros`, `golpes` y `combate` bien (`samurai` y `combate` fallaron una vez al arrancar, intermitentes).
- Brillo de peligro apagado por defecto (`FISICA.brilloPeligro.activo: false`; el código queda): se ve más claro y el color de a quién daña lo da la estela. Como la onda del jefe (que no se para) se distinguía solo por el contorno del brillo, ahora su estela es del color `SIN_PARRY`. `parry_todo` adaptado (mira la estela) 2/2; `brillo`, `visual` y `estela` bien.
- Batería completa con el comportamiento de los proyectiles: 729 de 730. La falla, `aviso_disparo` (el '!' todavía estaba al medir), pasó 3 veces seguidas al repetirla: intermitente.
- Batería completa: 719 de 720. La única falla, `enemigos_nuevos` (el salto del esqueleto midió 62 px contra un máximo de 48), es la intermitente de siempre: mide a los 150 ms reales del salto; repetido 3 veces, 18/18. Pendiente: medir la altura máxima del salto en vez de un instante.
- `arma_pared` ahora usa la torre de `n-torres` y verifica que la bomba sube (sin el arreglo falla; con el arreglo 3/3).
- Emparches: punto 3 (la bomba partida en bola y chispas) se deja como está. Punto 4 hecho. Tres colores de a quién daña, iguales en todo (estela, aura y dibujos del fuego): naranja a los jugadores (demonios y fuego del mapa), azul a los demonios (lo tuyo), magenta a todos (lo tuyo con fuego amigo o daño propio). Mariano dibujó las versiones magenta (`llamaMagenta`, `bola-fuegoMagenta`, `ArmaFuegoMagenta`; `BolaMagenta` queda sin usar). Sin tintes: la bola de la caída pesada usa su dibujo; el anillo sale azul o magenta (se fue `ANILLO_FUEGO.color`) y su ícono queda azul. Las bolas de fuego se describen por comportamiento (`dejaLlama`, `alChocarPared`); un fuego devuelto con el parry pasa a ser tuyo (azul) y deja llama azul. Todas las bolas de fuego se apoyan en las pasarelas (la azul y la de la caída pesada antes las atravesaban). `fuego_azul` con pruebas nuevas (magenta con fuego amigo, fuego devuelto); `visual`, `efectos_nivel2` y `anillo_fuego` adaptados. Relacionados bien. El anillo de fuego no caía en una partida real: un tween lo hacía flotar fijándole la altura, que le ganaba a la gravedad, y quedaba trabado arriba, fuera de la pantalla (en el gimnasio nace a la vista y no se notaba). Ahora cae como una moneda, sin flotar. Además todo lo que cae en vez de una moneda (moneda, mina, bomba especial, anillo) cae igual: desde arriba en una x al azar, con el mismo rebote (0,75) y el mismo empujón de costado (`CONFIG.CAIDA_COMO_MONEDA`, `caerComoMoneda`); donde queda, queda. Antes minas, bombas y anillo rebotaban 0,3 y caían derecho. La bomba que suelta un demonio furioso cae donde murió, sin el empujón. En el gimnasio el anillo cae como en el juego (antes aparecía cerca de Moncho). `anillo_fuego` verifica la caída (10/10); `gimnasio`, `efectos_nivel2`, `efectos_caceria`, `peligros`, `efectos_recoleccion`, `explosiones_lanzan`, `combo` y `fases` bien (algunos fallaron una vez al arrancar, intermitentes).
- La bomba de los demonios (la especial que cae en vez de una moneda y la del furioso) ahora es un tiro de los demonios con el mismo comportamiento que tu bomba (`COMPORTAMIENTO_BOMBA`, `soltarBombaEnemiga`), con su tamaño de 16×16: explota solo al terminarse la mecha, no al tocarla; rebota en quien toca y lo aturde; el parry la apaga sin explotar y, con "devolver con parry", pasa a ser tuya con la mecha al 75 % (la misma regla que tu bomba). La mina sigue igual: explota al tocarla o con un tiro tuyo. Regla nueva `empujable`: los tiros que empujan monedas empujan también las bombas, de quien sean, sin cambiarles el dueño. Al volverse tuya cambia de dibujo si existe `bomba-especialAzul` (y `bomba-especialMagenta` con fuego amigo): falta que Mariano los dibuje; mientras tanto queda la naranja. Con wrap, la bomba de los demonios ya no se vence antes de explotar. Gimnasio: botones "+ moneda", "+ mina" y "+ bomba" (caen como en el juego). La mina caída nunca dejaba de arrastrarse (Mariano): tenía el empujón de la moneda pero no su roce. Ahora todo lo que cae como moneda roza el piso como ella (`rozarComoMoneda`, `FISICA.roceItem`) y queda quieto. La bomba de los demonios además latía (escala) y eso la metía en el piso: rebotaba sin parar y no frenaba; se le sacó el latido (el aviso es su aura y estela). Batería completa: 739 de 741; las dos fallas: `niveles` contaba 32 gráficos sueltos y ahora son 33 (la bola magenta; adaptado) y `moncho_animaciones`, intermitente (pasó al repetirla). Escenario nuevo `bomba_enemiga` 7/7 (verifica que mina y bomba frenan); `efectos_caceria` y `efectos_nivel2` adaptados; mapa de interacciones al día; relacionados bien (`armas`, `bomba_fuego_amigo`, `bomba_carga`, parry, `peligros`, `wrap`, `explosiones_lanzan`, `aviso_disparo`, `combate`, `items_lanzados`, `gimnasio`, `interacciones`).

## 2026-12-05 - Mariano y Claude: caída pesada con onda, ítems que se rompen, parry y pato azul

- Caída pesada (`FISICA.caidaPesada`): Mariano nunca tenía ganas de usarla. Ahora, al golpear el piso (no un enemigo ni al compañero: ahí es un pisotón), suelta una onda que aturde a los demonios cercanos (sin matarlos) y lanza monedas y talismanes como proyectiles de quien cayó. Radio 28–72 px y empuje 160–320 px/s según lo que cayó (24–160 px). El nivel 2 suma las bolas celestes. Escenario nuevo `caida_pesada` 3/3; `efectos_nivel2` 11/11.
- Ítems empujados (`FISICA.itemLetal`): sin letalidad ya no aturden: rebotan en el demonio (`desvio` 0,6) y siguen. Al chocar 4 veces con el escenario se rompen (`rompeEn`): la moneda se repone como al juntarla y el talismán vuelve a caer desde arriba (Mariano: romperlo ayuda y perjudica a la vez). Sin fricción nueva: la física de los ítems queda como está. Al probarlo se trabó el juego (registro: lo último fue "moneda rota"): el ítem se rompía en medio del recorrido de los ítems y el mismo cuadro seguía usando su cuerpo, ya destruido. Arreglado (recorre una copia y saltea el roto). `item_letal` 10/10, con una prueba que rompe una moneda con la física real (sin el arreglo reproduce el error).
- Parry: devuelve a la misma velocidad (`CONFIG.PARRY_DEVUELVE` velocidad 1, sin mínimo; antes 1,3× y 160 px/s). `parry_devuelve` 5/5 (adaptado).
- Enemigos intocables: más opacos al parpadear (`CONFIG.PARPADEO.alfaEnemigo` 0,15 → 0,35); se veían muy fantasmales.
- Enemigo nuevo, pato azul (`pato_azul`, `PatoAzul.png` con cuadros separados por uno vacío; rayo `Rayo.png` animado): camina como el esqueleto, sin cuchilla. Con un ninja delante, a su altura (como el samurái) y a menos de 200 px, avisa tocando el tambor y tira 5 rayos seguidos en línea recta (110 ms entre uno y otro, 220 px/s; espera 2,5 s para volver a tirar). Se devuelven con el parry. Muere cayendo cabeza abajo. Nivel mínimo 2 (el reparto de enemigos se revisa más adelante). Escenario nuevo `pato_azul` 5/5; `gimnasio` 17/17, `niveles` 5/5.
- Se probaron bolas de fuego animadas (`Bola.png` y `BolaAzul.png` de Mariano, dando vuelta según la dirección); a Mariano no le gustó su animación y se volvió a las de antes. Los PNG quedan en `graficos/` sin usar mientras busca otras opciones.
- Ganar la fase mientras caés (a Mariano lo mató un demonio y, un instante después, murió ese, el último, por algo suyo que seguía en juego): se probó perdonar la vida, pero quedó así: sin nadie en pie (todos muertos desde el golpe, eliminados o esperando reaparecer; `nadieEnPie`), lo de los jugadores que sigue en juego (proyectiles, ítems, fuego, demonios lanzados) solo aturde, y el reloj no corre (antes podía acabarse el tiempo y entrar el fantasma con todos muertos). Si moriste primero, perdiste. De a dos, si gana el compañero mientras el otro cae, esa vida se cobra (`cobrarCaidas`, como antes). Escenario nuevo `gana_cayendo` 4/4; `golpes`, `fantasma_coop`, `boulder`, `jefe_oni`, `combate` e `item_letal` bien.
- La katana mataba a través de una pared de un tile: llega 16 px más allá del cuerpo de Moncho, justo el ancho de la pared, y alcanzaba a un enemigo cuyo dibujo se metía unos px en la pared del otro lado. Ahora no golpea (ni engancha con el snap, ni atrae) si hay un bloque sólido en la línea entre el centro de Moncho y el punto más cercano del objetivo (`hayParedEntre` en `mundo/CargadorNivel.js`; las pasarelas no tapan). Escenario nuevo `katana_pared` 2/2 (sin el arreglo, mata a través de la pared); las pruebas de katana, `combate`, `golpes`, `parry_todo` y `combo_katana` bien.
- Probando un mapa del editor, Mariano tiró una bomba pegado a una pared y la atravesó en línea recta (al shuriken le pasaba lo mismo). El proyectil nace 8 px adelante de Moncho y con 16 px de cuerpo; contra la pared nacía metido más de 4 px en ella, y con tanta superposición la física de Phaser no lo separa: lo deja pasar. Primero se corrió hacia atrás hasta la cara de la pared, pero a Mariano la bomba tirada contra la pared le quedaba arrastrándose por el piso (no se pudo reproducir en las pruebas). Quedó como propuso él: el proyectil nace dentro de Moncho, oculto (con su aura y estela) hasta que pasa por donde nacía antes o a los 60 ms si rebotó; lo poco que asoma del lado de la pared se corre igual (`sacarDeLaPared` en `mundo/CargadorNivel.js`). El shuriken tirado a quemarropa contra una pared se rompe. Escenario nuevo `arma_pared` 3/3 (sin el arreglo, la bomba y el shuriken pasan); `armas`, `armas_niveles`, `bomba_carga`, `bomba_humo`, los del bumerán, `proyectiles_buscan` y `proyectil_pared` bien.
- Batería completa: 713 de 715. Las dos fallas eran de las pruebas: `pisar_desde_alto` esperaba la opacidad vieja de los intocables (0,15 → 0,35) y `fases` a veces daba 100 de más (una moneda que Moncho agarraba al pasar se cobra al completar el nivel; ahora la prueba la suma). Las dos bien después. Para más adelante: anotar en el registro cada baja (qué la mató y de quién era). Todo lo de esta entrada está sin subir; antes, la batería completa.
- Pendientes: revisar cómo mueren los enemigos (la animación); super dash del sello como prueba de base y quizás después pergamino.

## 2026-12-05 - Mariano y Claude: pausa del sello más corta y sin controles

- Mariano sentía la pausa de fase como un "baldazo de agua fría" en un juego que promueve la acción. Se probó cámara lenta (35 %) en vez de frenar del todo: los sprites parecían vibrar (con `pixelArt` y `roundPixels`, a esa velocidad cada sprite avanza fracciones de píxel y salta de a 1 px a destiempo; además `time.now` sigue a velocidad real). Se volvió atrás.
- Hecho (para probar, tweakeable): el sello muestra un solo cartel, como el del fantasma (que a Mariano le gusta): "¡Sello roto!" con el objetivo de la Cacería y el bono abajo. Se fue `CONFIG.DURACION_CARTEL_CACERIA`; la pausa baja de ~3,5 s a ~2,3 s. Durante la pausa (sello y fantasma) los jugadores no actúan (antes se podía tirar tajos con el tiempo frenado); lo que se aprieta se guarda y sale en el primer cuadro después (`Ninja.entradaConPausa`). `pausa_fase` 6/6 (verifica que el ataque apretado en la pausa no sale hasta que termina), `pausa_fase_caida` y `combo_katana` bien.
- Idea de Mariano, si la pausa corta no alcanza (no hacer todavía): durante la pausa, cada jugador dirige una flecha (no diegética) desde Moncho; al salir, sale disparado como un dash muy agresivo (estilo Katana Zero) cortando a todos los enemigos a su paso. Las bajas cuentan (el disparo es después de la pausa, ya en la Cacería). Con dos jugadores: que puedan coordinar, por ejemplo chocar en el aire para un efecto todavía más agresivo. Contra una pared: todo normal, pero un stun breve según la fuerza del choque. Puede ser un pergamino en vez de algo de base.
- Descartada: una onda al romper el sello que empuje o aturda enemigos (genera caos: saltarines acelerados, monedas como proyectiles con fuego amigo) y no se quieren excepciones para evitarlo.
- Ideas para más adelante: logros; al terminar el juego, un "perfil" del personaje según cómo jugó (playstyle).

## 2026-12-05 - Mariano y Claude: snap de la katana según el apunte

- Hecho (para probar): el snap (`FISICA.katanaAsistida`) engancha al enemigo o jefe más alineado con el apunte (stick, cruz o flechas; sin nada, adelante) dentro de un cono de ±30°, hasta el alcance de la katana más el de la atracción, medido hasta el borde del cuerpo; antes solo ayudaba si no apuntabas y medía al centro. La katana sigue al enganchado mientras dura el tajo (`seguir`). La atracción (`FISICA.atraccionKatana`) va hacia el enganchado en cualquier dirección, en el piso y en el aire, a 350 px/s (el tiempo sale de la distancia, tope 150 ms; al terminar conserva el 30 % de la velocidad vertical). Nunca da vuelta a Moncho; apuntar hacia abajo a propósito no existe (para eso está pisar), pero el cono de adelante puede bajar el tajo hasta 35°.
- Gimnasio: "ver el snap de la katana" dibuja medio segundo el cono, la línea del apunte y un recuadro en el enganchado (cono rojo si no enganchó). Escenarios `katana_asistida` 14/14 (reescrito), `katana_atraccion` 8/8 (diagonal hacia arriba), `katana_dirigida`, `combate`, `combo_katana`, `golpes`, `katana_arriba`, `katana_fallo`, `katana_tiempo`, `samurai`, `parry_todo`, `jefe_oni`, `gimnasio` (busca el checkbox por el texto) e `interacciones` bien.
- Combo de katana sin tope (antes: seis tajos y la espera siempre): mientras se acierte, la animación de tres tajos se repite ("ei!" en el primero, más grave, y en el segundo, más agudo; "ataa!" en el tercero de cada vuelta; `tonosVoces`). Dos fallos seguidos en el mismo combo lo cortan: Moncho se queja ("uh!" a 0,8 de velocidad, `pcm_07` copiado a `public/assets/sonidos/queja_uh.wav`, `snd-queja`) y viene la espera (`FISICA.comboKatana.fallos` y `alFinal`, con el sonido de fin). Un fallo solo no suena. Acertar pone la cuenta en cero; el primer tajo cuenta. `combo_katana` 8/8 (reescrito; limpia lo que aparece en el nivel antes de cada fallo), `katana_fallo`, `katana_tiempo`, `combate`, `registro` y `gimnasio` bien.
- Las llamas (fuego naranja y azul) caen hasta apoyarse en un piso: Mariano vio una quedar en el aire después de que el tiro pegara en algo. `fuego_azul` 9/9 (una llama que nace en el aire cae), `trepar_y_fuego`, `anillo_fuego` y `efectos_caceria` bien (esta falló una vez en el salto de pared y pasó al repetirla).
- Ideas para más adelante: tras un golpe acertado, un instante de "coyote" en el aire para encadenar otro; que los enemigos se distribuyan solos de forma que favorezca los combos; vida de los enemigos con orbes de colores o puntitos de rabia (verde, amarillo, naranja, rojo).
- Pendiente, grititos nuevos (esperar a Mariano): grabarlos ellos (celular) y procesarlos con un script para que suenen como las voces del original (archivo nuevo, el original intacto); mientras tanto, variantes de las voces que hay con retoques dinámicos (por ejemplo, el "uh!" más lento). Otras opciones, peores: generarlos con una herramienta de voz y degradarlos, o sintetizarlos con WebAudio.

## 2026-12-04 - Claude: las cuatro pruebas que fallaban en la batería

- Ninguna era un error del juego; eran pruebas viejas o que dependían del reloj real:
  - `notas_caceria`: el panel de nivel completado ahora cuenta hacia arriba (de +0 al bono) y la prueba esperaba la cuenta hacia abajo. 7/7.
  - `fantasma_coop`: con los fantasmas entrando desde arriba, J1 muere arriba de todo y la caída tarda ~3,5 s; esperaba 3. Ahora 6 s. 13/13.
  - `katana_tiempo`: espera en tiempo del juego (100 ms antes de poder atacar) en vez de 220 ms reales. 4/4 tres veces seguidas.
  - `efectos_caceria`: el salto de pared nivel 2 espera a que Moncho toque la pared en vez de 60 ms fijos. 7/7.
- Pendiente: la próxima batería completa debería dar todo bien.
- Anillo de fuego con los gráficos de Mariano: ítem `ItemArmaFuego` (también ícono del HUD; se fueron los dibujos provisorios de BootScene), llama `ArmaFuegoAmarillo`/`ArmaFuegoAzul` (`CONFIG.ANILLO_FUEGO.color`). Al agarrarlo, carga: 4 llamas en cruz vienen de lejos girando hasta Moncho. Tiro: salen de Moncho girando una vuelta y se abren hasta 56 px. El cuadro de cada llama sale de su lugar en el círculo. `anillo_fuego` 8/8 tres veces, `niveles` 5/5 (30 gráficos).
- Gimnasio: botón "+ ítem anillo de fuego" (cae cerca de Moncho, sin pergamino ni chance) y los números de `ANILLO_FUEGO` en la sección de Moncho. `gimnasio` 17/17. Mariano lo sentía "lento y pesado": tiro 600 → 400 ms (salen disparadas y frenan), carga 700 → 500 ms (aceleran hacia Moncho), entre tiros 700 → 500 ms.
- Íconos del HUD de Mariano: `icono-FuegoAmarillo` / `icono-FuegoAzul` (sigue al color del anillo); el arma guardada se ve transparente al lado.
- Sonido de la carga del anillo: `38_ruido_largo_con_pitido_final` a 0,9 (antes se probó `16_moneda_credito`) (copiado como `sonidos/anillo_carga.wav`). El del tiro: `29_ruido_medio` (`sonidos/anillo_tiro.wav`) 4 veces bajando de tono (velocidades 1,5 / 1,3 / 1,15 / 0,9), cada una arranca cuando a la anterior le falta el 30% (`CONFIG.ANILLO_FUEGO.sonido`); era muy largo: se probó `rapidez` 1,5 (más agudo, no gustó); quedó a la velocidad de antes sin la última (1,5 / 1,3 / 1,15); después, un poco más rápido y más superpuesto: `rapidez` 1,2 y `solape` 0,5 (~0,6 s). Sin temblor de pantalla al tirar (lo había puesto Claude; no convencía). Los sonidos no se retocan por ahora. En el laboratorio de sonidos, los archivos aceptan demora.
- Rebote al pisar en tres niveles (para probar): sin apretar, menos que el salto normal (`FISICA.pisoton` -380 → -300); con el salto bufereado, el rebote alto (-480, `rebote.factor` 1,6); apretado a 50 ms o menos del contacto, el perfecto (-630, `rebote.perfecto` 2,1, con chispas amarillas; en el registro "rebote perfecto"). Escenario nuevo `rebote_pisoton` 4/4; `efectos_recoleccion` 19/19, `boulder` 15/15, `registro` 6/6, `combate` 9/9, `pisar_desde_alto` 11/11. Caer sobre el compañero rebota igual (sale `FISICA.trampolin` -420). Sobre monedas y talismán, sin apretar no rebota (lo agarra) y bufereado o perfecto rebota menos (`FISICA.reboteItem` -250: -400 y -525). En el gimnasio, un cartel dice qué rebote salió (normal, alto o perfecto), a cuántos ms del contacto y con qué velocidad.
- Editor: la hoja de tiles se carga sin caché (Mariano veía la paleta vieja).
- Gimnasio, sección Ambiente: botones de temblor de pantalla con los valores del juego (chico, medio, fuerte, fin de partida). La "línea rara en el costado": al temblar, la cámara se corre hasta 6 px y deja ver lo que está fuera del mapa (la columna oculta vacía, en negro). Tapado solo en el dibujo: donde la columna oculta está vacía se dibuja la de al lado y debajo de la última fila una copia (`rellenarBordes` en `mundo/CargadorNivel.js`; lo pintado en las ocultas se respeta). Las copias de los costados van espejadas (sin espejo asomaba el brillo del lado de adentro de la pared, una línea clara) y corridas 2 px hacia adentro, por debajo (si no, el contorno de la pared derecha se veía doble). La línea seguía porque en varios mapas (gimnasio, n-paredes, n-peligros, sala, n-wrap, algunos b-) la columna oculta tiene pintado el tile 0, que se respetaba: ahora la columna oculta siempre se dibuja como la visible de al lado (lo pintado no se ve) y se agrega una columna más afuera y dos filas abajo, y el fondo estira su última línea de píxeles 8 px a los costados y abajo (`mundo/Fondo.js`). `fondos` 7/7, `fondos_jefe` 3/3, `paredes` 19/19.

## 2026-12-02 - Claude (Mariano probando): las notas de Mariano, menos el "extend"

- Mariano lo probó: "más fácil pero no FÁCIL", se siente mucho más fluido y natural. Quedan así los valores.
- Ítems empujados letales 2 rebotes o 2 s (era 1,2 s), para probar. El pergamino "rebotan una vez más" también les suma un rebote letal (y medio rato más por rebote): la idea de Mariano es que los efectos se combinen y armen combos. Escenario `item_letal` 7/7.
- Pergaminos de tiempo: ±3 s cada uno (eran ±1), solo en la Recolección; tope ±12 s (`SEGUNDOS_PERGAMINO`, `TOPE_TIEMPO_EXTRA` en `datos/Pergaminos.js`). `pergaminos` 18/18; `efectos_caceria` falla a veces en el salto de pared nivel 2 (teclas reales, intermitente; no se tocó).
- Trampas que se extienden: una vez cada 5 s (era 1,5) y la recién contagiada también espera 5 s (no crece en cadena).
- Proceso para analizar interacciones de pergaminos (pedido de Mariano):
  - Mapa: `tools/interacciones/` (página + `datos.js` escrito a mano): qué sistema toca cada pergamino, combos (potencia, peligro, contrarresta, cadena) y huecos (combinaciones que hoy no pasan). Escenario `interacciones` 3/3: falla si un pergamino no está mapeado.
  - Registro: cada vez que actúa un pergamino queda un evento `pergamino` (efecto) y al cerrar cada nivel un `resumen de pergaminos` (veces que actuó cada uno y qué tomó cada jugador). `registro` 6/6.
  - Laboratorio: ya existía (Probar del editor con lista de pergaminos, `?debug&pergaminos=`, y el gimnasio con cada modificador).
  - El mapa muestra los números de cada pergamino leídos del juego (`tools/interacciones/numeros.js`: munición, rebotes, chances, tiempos), con lo que suman los elegidos; los acumulables se eligen varias veces (− y +). `interacciones` 4/4.
- Huecos charlados con Mariano: el tiro devuelto por el parry es un tiro nuevo y tuyo (tus rebotes de pergamino, no los enemigos; `parry_devuelve` 5/5). Romper un tiro enemigo con la katana lo anula (no deja fuego): queda así. El fuego amigo ya alcanzaba a los ítems empujados (el hueco estaba mal en el mapa); se agregó la gracia de 150 ms para el ítem que acabás de empujar, como los tiros.
- Fuego azul y naranja: el primer toque con el piso (no paredes ni techo) deja una llama. Pergamino nuevo positivo `fuegoAzul` ("TUS TIROS DEJAN FUEGO AZUL"): tus tiros, tiros devueltos e ítems que empujás dejan llama azul, que golpea a los demonios con las reglas de la fase (aturde en la Recolección, mata en la Cacería; `DAÑO_GOLPE.llama`) y a vos solo con fuego amigo. `proyectilDejaBola` (negativo) ahora deja llama naranja en el primer toque con el piso (antes, una bola al romperse contra cualquier cosa). Los pergaminos de fuego (llamas que escupen, fuego que se propaga) valen para los dos colores: la llama azul escupe bolas azules. Imágenes de carta y grabado provisorias (copia de las de `proyectilDejaBola`). Escenario `fuego_azul` 7/7.
- Imán en tres niveles acumulables (`CONFIG.IMAN`: 40/250, 56/375, 72/500 px y px/s²; el de antes es el máximo). `pergaminos` usa `municionGratis` como ejemplo de "ambos". `efectos_recoleccion` 19/19.
- El imán atrae también lo que lanzan las explosiones enemigas (que daña): combo de riesgo con "explosiones: ítems que dañan". Las trampas las siguen extendiendo todos los demonios que las tocan (decidido con Mariano).
- Bomba de humo (`SmokeBomb-Sheet.png` de Mariano, 19 cuadros de 48x48; `sistemas/BombaHumo.js`, `CONFIG.BOMBA_HUMO`): al continuar después del nivel (y al salir de la sala), humo sobre cada Moncho, que desaparece en el cuadro 8 (el más tapado); al terminar el humo, el pase al nivel siguiente. Si el spawn está en la zona visible (hoy solo la sala y el gimnasio), Moncho espera oculto el pase y aparece con humo en el cuadro 8; también al reaparecer y al ser rescatado. Con el spawn en las filas ocultas cae como siempre. Escenario `bomba_humo` 3/3; pasan transiciones, sala, coop, rescate, fantasma y gimnasio. Suena un ruido corto provisorio ("puf"); en `tools/sonidos/` quedaron `bomba_humo` y `aviso_disparo` para elegirles sonido.
- Batería completa: 656 de 658. Fallan `fantasma_coop` ("J1 cae": no llega a vidas 1) y `notas_caceria` (el bono de tiempo da +0); también fallan en `b862d2b` y `bc5ddbb`, así que vienen de antes. Pendiente investigarlas.
- Llama azul dibujada por Mariano (`graficos/llamaAzul.png`, mismos cuadros que la naranja): la usa el fuego azul en vez de teñir la naranja (la bola azul sigue teñida). Carta de la bomba nueva de Mariano.
- Bola azul dibujada por Mariano (`graficos/bola-fuegoAzul.png`): la usa la bola del fuego azul en vez de teñir la naranja. También retocó `bola-fuego.png`. `fuego_azul` 8/8 (chequea el dibujo de la bola).
- Humo sin base (`sprites/SmokeBomb-Aire-Sheet.png` de Mariano, 14 cuadros de 48x48): si hay piso pegado debajo de Moncho o a un tile, sale el humo con base apoyado en ese piso; si no, el sin base centrado en el cuerpo. Vale al aparecer y al desaparecer. Moncho cambia en `CONFIG.BOMBA_HUMO.cuadroAire` (3, el más tapado de esa hoja; en la de base sigue el 8). El spawn de la sala está en el aire: ahí sale el nuevo. `bomba_humo` 5/5.
- Pisotón en la Recolección: además de hundir al demonio, lo aturde (antes seguía dañando). `combate` 9/9 (lo verifica), `efectos_recoleccion`, `pisar_desde_alto`, `enemigos_nuevos` bien. Revisados los registros: ninguna muerte por un enemigo aturdido; las del esqueleto "en el aire" fueron cruces de costado (se deja así por ahora).
- Despertar (`CONFIG.DESPERTAR`): el demonio aturdido parpadea los últimos 500 ms; si se despierta tocando a Moncho no lo daña, lo empuja hacia afuera (160 px/s, un saltito) y por 300 ms no lo daña. Así no hay exploit de quedarse encima: lo saca.
- Lo pisado no daña mientras sigan tocándose (`CONFIG.PISADO_SIN_DAÑO`, hasta 1,5 s): con el jefe que salta, Moncho lo pisaba, el jefe seguía subiendo pegado y al terminar los 600 ms de parpadeo del pisotón lo mataba (registro 20261204_004109: murió a los 601 ms). Al separarse vuelve lo normal. Escenario nuevo `despertar` 4/4; combate, pisotón, jefes, boulder, gimnasio bien. Los dos números están en el gimnasio.
- Combo de katana para probar (`FISICA.comboKatana`, `activo: false` vuelve al ataque de antes, que queda intacto): hasta 3 tajos seguidos (120 ms entre uno y otro, 300 ms de ventana después de cada tajo para seguir, 320 ms al final), sin castigo por fallar. Cada tajo con su animación: `combo1` 41-42, `combo2` 43-45, `combo3` 46-48 (`datos/Animaciones.js`; el corte es a ojo, Mariano lo revisa). Esos cuadros están dibujados mirando a la izquierda: con `espejo: true` se dan vuelta al cargar (`espejarCuadros`), sin tocar el PNG. El segundo tajo sale dado vuelta (de abajo para arriba). Escenario nuevo `combo_katana` 5/5; `katana_fallo` y `katana_tiempo` apagan el combo (prueban lo de antes). Pasan las de katana, combate, golpes, animaciones de Moncho y gimnasio.
- Combo: voces "ei!" (pcm_06, `sonidos/kiai_ei.wav`) en el segundo tajo y "ataa!" (pcm_04, `kiai_ataa.wav`) en el último (`comboKatana.voces`; en el laboratorio de sonidos como combo_kiai y combo_kiai_final). `tajoEntero: true` (para probar): el siguiente tajo espera a que termine el anterior y lo apretado en medio se guarda. `combo_katana` 6/6.
- Corazones que se deformaban un poco (Mariano): (1) el escalado entero de `main.js` ahora se cuenta en pixeles de pantalla (`devicePixelRatio`): con Windows al 125 % o 150 % un entero en CSS no lo era en la pantalla; (2) en la UI, los dibujos de ancho impar (corazones 7x6) se corren medio pixel para que el borde caiga entero (`alPixel` en `UIScene`). Escenario nuevo `ui_pixeles` 2/2; `combo`, `ultimo_talisman`, `transicion_nivel`, `visual` bien. Velocidad general del juego: por ahora no (Mariano).
- Velocidad lateral de Moncho 20 % menos para probar: `FISICA.velocidadCarrera` 140 → 112 (el dash, el boulder y los saltos no cambian). Pasan paredes, golpes, fila oculta, wrap, animaciones, esqueleto, samurái, volador, atracción. `notas_ninja` apaga el combo (prueba la katana de 230 ms).
- Sala de pergaminos: Moncho queda por delante de las cartas (`PROFUNDIDAD.CARTA` 6 a 9; antes 29 a 32). `sala_cartas` lo verifica (4/4).
- Combo de katana en dos vueltas (`comboKatana.rondas: 2`): seis tajos seguidos (la animación 1-2-3 dos veces) y recién ahí la espera de `alFinal`. "ei!" en el segundo de cada vuelta, "ataa!" en el sexto. A Mariano no lo convencen las voces: las cambia en el laboratorio de sonidos. `combo_katana` 6/6.
- Idea de Mariano (pendiente): las monedas muy gastadas (muchos rebotes) quizás no deberían poder empujarse; pegarles con la katana equivaldría a recogerlas.
- Sonido al terminar el combo (empieza la espera): un silbido que baja, provisorio (`comboKatana.sonidoFin`; en el laboratorio como combo_fin). `combo_katana` 7/7 (lo verifica; la espera del castigo ahora usa el reloj del juego, era intermitente).
- Organización (charlada con Mariano): pendientes en cuatro grupos (A diseño de contenido, B arte y sonido, C pulido y técnico, D probar jugando). Las ideas nuevas se bajan a una ficha en `Docs/Diseno/`. Primera: `arma_anillo_de_fuego.md` (arma temporal que cae en lugar de una moneda con un pergamino positivo nuevo, mata en un círculo alrededor de Moncho, 3 tiros). Se programa cuando estén los gráficos. Tarjeta del humo pasada a Terminado.
- Anillo de fuego programado con dibujos provisorios (respuestas de Mariano en la ficha): pergamino positivo `anilloFuego` (de todos); una vez por nivel, 5 % por moneda, cae en vez de una moneda; quien lo agarra lo usa 3 veces y vuelve su arma (también al morir; en el HUD, la de antes transparente). Llamas que giran alrededor: aturden en la Recolección, matan en la Cacería, paran tiros enemigos, empujan monedas, frenan al fantasma una vez. `entidades/AnilloFuego.js`, `CONFIG.ANILLO_FUEGO`, mapa de interacciones y gimnasio al día. Escenario nuevo `anillo_fuego` 6/6. Falta: gráficos de Mariano (ítem, ícono, llamas, carta, grabado) y sonidos.
- Batería completa (con permiso de Mariano): 674 de 684. Corregidas: `parry_devuelve` (el tiro salía muy lejos para el primer tajo del combo, más corto: 180 ms; ahora sale a 35 px) y `niveles` (29 gráficos sueltos, por la bola azul). Intermitentes que pasan solas: `katana_tiempo`, `efectos_caceria` (salto de pared nivel 2). Siguen fallando, de antes: `fantasma_coop` ("J1 cae") y `notas_caceria` (bono de tiempo +0). Pendiente investigarlas.
- Pendiente: dibujo de la carta y el grabado del fuego azul.
- Samurái con cuadros nuevos (38: salto, 39-40: bola girando): antes de la carga brinca dos veces en el lugar (su altura, 16 px, y la mitad) y se larga a rodar (boulder roll). Después, a pedido de Mariano: sube del primer brinco con el 38 y al empezar a bajar ya se hace bolita, que sigue en el segundo brinco y en la carga. `carga.saltos` en `datos/Bestiario.js`; la velocidad del salto compensa lo que pierde la física por andar de a pasos. Escenario `enemigos_nuevos` mide las dos alturas y la bolita (una vez falló, intermitente, el salto del esqueleto: 64 px contra un máximo de 48; no se tocó).
- Menos bombas y minas: `PROB_MINA` y `PROB_BOMBA_ESPECIAL` de 0.25 a 0.1.
- Zoom del golpe final pixel perfect: `GOLPE_FINAL.zoom` 2 y `duracion` 0 (salta directo, centrado en un píxel entero;
  con duracion > 0 vuelve a acercarse de a poco, con cuadros fraccionarios). Al pasar de nivel, primero vuelve a 1
  (`GOLPE_FINAL.salida`, 300 ms) y después el pase (`sistemas/TransicionNivel.js`). Escenario `zoom_golpe_final`.
- El escudo con calavera que se rompe al enfurecerse sigue al enemigo mientras se rompe.
- Katana con puntería asistida (`FISICA.katanaAsistida`): sin apuntar (ni arriba ni con el stick), si hay un enemigo
  golpeable a 40 px o menos hacia donde mira Moncho (de 35° abajo a 60° arriba), el tajo va hacia él; si está casi
  derecho, sale derecho. Apuntando manda el stick. Escenario `katana_asistida`.
- Ítems empujados con letalidad limitada (`FISICA.itemLetal`): letales (con aura) hasta 2 rebotes contra el escenario
  o 1,2 s; después siguen golpeando hasta frenar, pero solo aturden (también en la Cacería) y sin aura. Escenario
  `item_letal`. Los enemigos lanzados por el boulder siguen como antes.
- Bomba con carga (`ARMAS.bomba.carga` en `entidades/Armas.js`): toque corto, la mitad de lejos; manteniendo, una
  barrita sobre Moncho se llena en 0,7 s hasta 1,1 veces la distancia de antes; se tira al soltar. Un golpe corta la
  carga. Escenario `bomba_carga`.
- Parry: la katana ya paraba todos los proyectiles enemigos (menos la bomba). Ahora hay excepciones marcadas:
  `proyectil.sinParry`, con el contorno verde lima `COLORES_PELIGRO.SIN_PARRY`. Por ahora solo la onda del jefe (va
  por el piso: se salta). Escenario `parry_todo`.
- Aviso antes de disparar (`CONFIG.AVISO_DISPARO`, `sistemas/AvisoDisparo.js`): "!" sobre la cabeza, la silueta que
  destella en blanco y un silbido que sube. El esqueleto, el samurái (arco) y el lanzador se quedan quietos 350 ms
  avisando antes de su animación de tiro; la carga del samurái y la ráfaga del jefe avisan durante su espera. Un golpe
  corta el aviso. Es un aviso genérico: cuando Mariano tenga dibujo y sonido, van ahí. Escenario `aviso_disparo`;
  adaptado `enemigos_nuevos`.
- Arreglada la intermitencia de `parry_fuego_amigo` (encontrada con el registro): a veces el shuriken mataba a J1 antes
  del katanazo y la prueba no lo veía (la vida se descuenta al caer). Ahora ataca antes y verifica que siga vivo.
  Pasan las de combate, golpes, armas, coop, efectos, pergaminos, gimnasio, jefes oni y ogro, parry, ítems, katana,
  boulder y pisotones.
- Pendiente: charlar la fase tipo "extend" (qué la dispara, cuánto dura, qué cae).

## 2026-12-01 - Mariano y Claude: pisar esqueletos y parpadeo de lo intocable

- Mariano sintió que pisar esqueletos en el piso no funcionaba. Probado en el gimnasio (escenario `pisar_desde_alto`):
  el pisotón anda cayendo de 16 a 200 px sobre un esqueleto quieto y sobre uno que camina, también con la regla
  anterior. Lo más probable es que fueran esqueletos que recién entraban: son intocables mientras parpadean (1,2 s
  después de entrar a la pantalla) y el pisotón no les hace nada, y el parpadeo se notaba poco.
- Parpadeo de lo intocable más claro (`CONFIG.PARPADEO`): prende y apaga de golpe cada 180 ms y al apagarse queda casi
  transparente (antes, fundido de 100 ms). Vale para Moncho protegido y los enemigos que entran.
- Pisotón más robusto (`vieneDeArriba`): además de lo de antes (los pies hasta 8 px debajo de la cabeza), cuenta si en
  el cuadro anterior los pies estaban arriba, así cayendo muy rápido no se pierde. Rozarlo de costado no cuenta.
  Vale para demonios, fantasma y jefe. Pasan `combate`, `esqueleto`, `boulder`, `fantasma`, `jefe_oni`, `jefe_ogro`,
  `efectos_recoleccion`.
- Mariano: los samuráis (corrida + flechas, y hay que pisarlos y después matarlos) le costaron mucho. Quizás están bien
  y es balance de spawn (cuántos y con qué otros salen): se revisa cuando haya más variedad de enemigos.
- Bonos de fin de nivel hacia arriba: cada bono (tiempo, jefe, monedas) cuenta de 0 a lo que vale mientras sube el
  puntaje (antes bajaba a 0). `combo` adaptado (9/9). `fases` falló una vez en otra verificación (talismanes sobrantes)
  y pasó la otra: intermitente, a la lista.
- Arreglado el pataleo en la pausa de fase (Mariano: en el aire después de un salto, cayendo a algo más bajo, al pasar
  de Recolección a Cacería). Si el juego quedaba congelado con Moncho cayendo justo antes de tocar el piso, la altura
  de caída seguía sumando el último paso de la física en cada cuadro (llegó a 941 px con 64 de caída real) y pasaba a
  la caída alta. Ahora `medirCaida` mide lo que bajó Moncho desde el cuadro anterior. Escenario `pausa_fase_caida`.
  Pasan `boulder`, `pausa_fase`, `moncho_animaciones`, `moncho_paredes`, `katana_fallo`, `trepar_y_fuego`, `wrap`, `gimnasio`.
- Falta un solo talismán (`sistemas/UltimoTalisman.js`, `CONFIG.ULTIMO_TALISMAN`; Mariano eligió las opciones 1 y 4):
  los de esa forma en el mapa tienen un halo amarillo que late y sueltan chispas cada 0,9 s, y en el HUD parpadea su
  casillero vacío. La flecha al borde de la pantalla (opción 2) queda para si hiciera falta.
  Escenario `ultimo_talisman` (4/4); pasan `fases`, `efectos_recoleccion` y `pausa_fase`.
- Pisotón generoso (regla de Mariano, `CONFIG.PISOTON_GENEROSO`, para probar y deshacer con activo: false): cayendo,
  lo pisa siempre que alguna parte de Moncho esté más arriba que la cabeza del enemigo, aunque lo toque de costado.
  Vale para demonios, fantasma y jefe. `pisar_desde_alto` (11/11) con los casos de costado y con la regla apagada;
  pasan `combate`, `fantasma`, `jefe_oni`, `jefe_ogro`, `boulder`, `efectos_recoleccion`.
- Para después (Mariano está de acuerdo): en vez de emparchar casos como el pataleo, que la pausa de fase frene también
  la lógica del juego (correrla según el tiempo del juego, no el de la pantalla), guardando los botones apretados
  mientras está frenado. Toca el bucle del juego: con la batería completa.
- Katana más generosa con el tiempo (Mariano: "a veces aprieto a tiempo y muero igual"), `FISICA.katanaGenerosa`:
  buffer: apretar hasta 150 ms antes de que termine la espera entre golpes (320 ms, más 250 si el anterior falló) no se
  pierde, sale apenas se puede; empate: si el enemigo toca a la vez a Moncho y a la katana, primero el katanazo (antes
  la física veía primero el choque). Las dos se apagan (buffer: 0, empate: false). Escenario `katana_tiempo` (4/4);
  pasan las de katana, `golpes`, `combate`, `samurai` y `gimnasio`. Si no alcanza, sospechar de la pausa por fallar
  (`katanaFallo`) y de enemigos que llegan por atrás.
- Pendiente (Mariano): revisar la posición y el tamaño de algunas cosas de la UI. Por ejemplo, el cartelito de que el
  segundo jugador puede entrar (abajo a la derecha) tapaba unos pinchos del mapa.
- Ideas de Mariano (pendientes):
  - Transición entre niveles con desplazamiento vertical: el nivel donde estabas baja y el nuevo entra desde arriba
    (al estilo de los arcades de los 80).
  - Al terminar el nivel, Moncho suelta humo y desaparece. Al empezar, si su punto de aparición está dentro del nivel
    (y no arriba), aparece con una nube de humo en vez de surgir en el aire.
  - El doble salto y el salto de pared no deberían funcionar en la fila de arriba que no se ve (offscreen).
- Hecho: pase entre niveles (`sistemas/TransicionNivel.js`, `CONFIG.TRANSICION_NIVEL`): el nivel donde estabas baja y
  el nuevo entra desde arriba, pegados (foto de la zona visible sin la UI; la cámara sube 0,9 s). Solo se desplaza la
  zona visible, no las filas ocultas. Al ir a la sala, al volver y al empezar desde el título (el título baja y
  entra el nivel 1, escenario `transicion_titulo`); no al recomenzar ni en los arranques de prueba. Mientras dura, el juego queda
  quieto. Escenario `transicion_nivel`; pasan `fases`, `pergaminos`, `rescate`, `fondos`, `jefe_final`,
  `armas_niveles`, `humo` y las de la sala.
- Hecho: en la fila oculta no hay doble salto ni salto de pared (`enFilaOculta`; el doble salto no se gasta).
  Escenario `fila_oculta`. Arreglada la intermitencia de `moncho_paredes` (ya en el piso al recuperar el control).
- Pendiente: el humo de Moncho al desaparecer y aparecer, cuando Mariano tenga las animaciones.
- Súper salto sin saltar sobre nada (Mariano): cayendo sobre una moneda o un talismán se abría la ventana del rebote
  alto, pero la moneda no lo hace rebotar; tocaba el piso dentro de esa ventana (150 ms) y el salto normal salía como
  rebote alto. Ahora, parado en el piso, la ventana se cierra. Probable causa; si vuelve a pasar, mirar el registro.
- Registro de la partida (`sistemas/Registro.js`, `CONFIG.REGISTRO`): guarda los eventos de toda la sesión y los
  últimos 90 s cuadro por cuadro (cada jugador: posición, velocidad, estado, animación, piso, botones, altura de caída, velocidad del juego; y eventos:
  saltos, rebotes con su origen, pisotones, aterrizajes desde alto, golpes con qué los dio y las cajas de los dos cuerpos,
  muertes, vidas perdidas, fases). F8 o "Guardar registro" en la pausa descarga un `registro_FECHA.json` (con la config
  del momento) para que Claude lo lea; también se descarga solo al perder una vida y en el game over (no en las pruebas:
  `window.probando`). Escenario `registro` (5/5); pasan las de saltos, ítems, pausa, golpes, combate y gimnasio.
- Leídos dos registros de Mariano: una muerte por contacto cayendo al lado de un demonio en `b-07` (todavía no se
  anotaba qué pegaba) y, quieto en una esquina del nivel 1, dos demonios que le cayeron en la cabeza (le quitan el golpe)
  y el fantasma al acabarse el tiempo. Un demonio que cae encima sigue haciendo daño (decidido con Mariano: queda así).
- Pendiente: apagar el registro en la versión final (`CONFIG.REGISTRO.activo: false`).
- Notas de Mariano después de probar (pendientes, en el tablero):
  - Los proyectiles que salen de empujar cosas son letales demasiado tiempo y demasiado eficientes: que pierdan la
    letalidad después de algunos rebotes; sin letalidad solo aturden (también en la Cacería). El letal lleva un aura de
    color; el que no, no.
  - Al pasar de nivel, primero salir del zoom y después desplazar. El zoom (`GOLPE_FINAL.zoom` 1.4) es fraccionario y
    rompe los píxeles: usar 2x (o el entero más cercano), pixel perfect.
  - Todos los enemigos que disparan (el samurái sobre todo) tienen que anunciarlo mejor: aviso sonoro y visual claro.
  - Una fase como el "extend" de Bubble Bobble: al completar algo, desaparecen los enemigos y todo se llena de cosas
    para juntar.
  - La bomba se tira demasiado lejos: toque corto, más o menos la mitad que ahora; mantener apretado la carga para
    tirarla más lejos.
  - Katana con puntería asistida: si hay un enemigo al que puede pegarle más o menos hacia donde mira Moncho, el golpe va
    hacia él. Que pegar sea más fácil.
  - Caen demasiadas bombas y minas (`PROB_MINA` y `PROB_BOMBA_ESPECIAL` en 0.25).
  - Parry de todos los proyectiles, salvo excepciones fáciles de reconocer (un contorno de un color muy distinguible).
  - Los escudos que se rompen quedan en el lugar y no se entiende para qué eran: que sigan al personaje al romperse.

## 2026-11-29 - Mariano y Claude: ideas de jefes y sala, y hoja de tiles nueva

- Ideas de Mariano (anotadas en el Roadmap):
  - Jefes (5.2): tipo con su mecánica principal + 3 características + 1 más por pergamino negativo. Pool de más de 3
    minibosses: en cada partida salen 3, y un solo jefe final.
  - Sala de pergaminos: íconos en piedra con las características de los jefes, para anticiparlos y armar el build (5.16);
    Mariano hará una muestra. Una estatua de Moncho que se va formando con los niveles, solo estética (5.17).
  - Pergamino negativo que le suma una característica a un jefe, con límite de veces (5.18).
- Hoja de tiles nueva de Mariano (escenas compuestas: mar, atardecer, cuevas, cerezos, cielos...): `MapTileSet.png` es ahora
  `NuevoMapTileSet.png` (que queda intacto) más una **fila de especiales al final**, desde el 1504: relleno magenta, trampa,
  piedra y los 4 cuadros del fuego (`TILES` en `config.js`; el fuego ya no depende de un tile vacío al lado). Así se puede
  reacomodar el resto de la hoja sin romper el código. La hoja anterior y sus bloques quedaron en `public/assets/sin_usar/`.
- Mapas: lo que apuntaba a un tile que quedó vacío pasó al relleno magenta (para ver qué falta repintar), y las celdas de
  trampa y fuego tienen su tile de especiales (423 celdas en 44 mapas). El resto queda como estaba hasta que Mariano repinte.
- Bloques de la paleta como rectángulos en `MapTileSet.json` (col, fila, ancho, alto), porque las escenas están lado a lado.
  17 bloques; lo que no entra en ninguno aparece en "Otros".
- Sonido, sugerencia de paneo (Claude, para cuando se conecten los sonidos; las claves son las del formulario `tools/sonidos/`).
  Criterio: panear lo que tiene un lugar en la pantalla, y suave (que lo del borde no quede mudo de un lado, tope de ±0,6).
  - **Sí, lo que más ayuda** (avisa de dónde viene el peligro): demonio_aparece, esqueleto_lanza, samurai_ataca,
    volador_explota, proyectil_enemigo, explosion, lanzar_bola_fuego (desde el tile), fantasma_aparece, fantasma_enojado,
    jefe_embestida, jefe_pared, jefe_aterriza, jefe_dispara, jefe_golpeado, llave_suelta, rescate.
  - **Sí, los de Moncho** (sobre todo con 2 jugadores, para saber quién fue): salto, doble_salto, salto_pared, trepar,
    agarrarse_pared, dash, katana, katana_choca, aturdir_katana, lanzar_shuriken, lanzar_bumeran, lanzar_bomba, sin_municion,
    aterrizaje, aterrizaje_justo, aterrizaje_pesado, rodar, aviso_caida_alta, pisoton, pisar_demonio, pisar_proyectil,
    pisar_fantasma, trampolin, parry, golpe_recibido, quemarse, muerte, caida_vacio, reaparecer, entra_jugador2.
  - **Sí, donde pasa:** matar_demonio, aturdir_demonio, moneda, talisman, agarrar_arma, agarrar_llave, tomar_carta (la carta
    está en un lugar de la sala).
  - **No** (no tienen lugar, o son de todos): menús y pausa, carteles, paneles de bonos y sus conteos, reloj (alarma_reloj,
    alarma_urgente, tiempo_agotado), cuenta_sala, fin_recoleccion, inicio_nivel, inicio_caceria, nivel_completado, golpe_final
    (la cámara va al centro), jefe_aparece, jefe_muere, ganar, game_over, perder_vida, vida_extra, records, credito.
  En el formulario los sugeridos (53) vienen con paneo marcado, salvo que se haya cambiado a mano (`PANEO_SUGERIDO`).
- Katana que falla (`FISICA.katanaFallo`: activa, pausa 250 ms, sonido): si el golpe termina sin tocar nada, el próximo
  ataque espera 250 ms más que el cooldown, y al terminar suena un tono corto que baja (acción `katana_fallo` en el
  laboratorio de sonidos). No cuenta el katanazo del dash. Se calibra en el gimnasio. Escenario `katana_fallo`.
- Orden de dibujo (`PROFUNDIDAD` en `config.js`): tiles → ítems → Moncho (10) → enemigos (30) y jefe (32) → todo lo que daña
  (proyectiles enemigos, ondas, bolas de fuego, llamas, minas y bombas: 34) → efectos, textos y fantasma. Antes los enemigos
  empataban con las monedas (0) y una moneda nueva podía tapar a un esqueleto.
- Aterrizaje nuevo (`CONFIG.CAIDA_ALTA`, `FISICA.rebote`), acordado con Mariano:
  - Caída alta: saltar justo al tocar el piso (120 ms antes o después) aterriza bien sin perder tiempo; con el boulder y
    ±100 ms, rueda. Sin apretar, aterrizaje rápido (150 ms); apretar enseguida lo corrige. Si guardó el salto antes de la
    ventana (esperando rebotar) y cayó al piso, castigo de 250 a 600 ms según lo temprano.
  - Rebote en cualquier caída: caer sobre algo (enemigo, jefe, ítem, el compañero) con el salto apretado hasta 250 ms antes,
    o hasta 150 ms después, rebota 1,25 veces más alto. El pergamino "salto de pisotón" lo lleva a -520 como mínimo.
  - En la caída peligrosa con piso o algo cerca, saltar guarda el salto y no gasta el doble salto.
  - Pendiente: marcar en el Bestiario los enemigos con pinchos (no se pueden pisar); probar doble salto + boulder.
- Escenarios `boulder` (15/15) y `moncho_animaciones` (11/11) adaptados; `efectos_recoleccion` (18/18).
- Aterrizaje bien con aviso propio: sonido `snd-aterrizaje-bien` (`pcm_01` de los ripeados, copiado a
  `public/assets/sonidos/aterrizaje_bien.wav`, provisorio) y polvo en los pies (`CAIDA_ALTA.polvo`). En el gimnasio, un
  cartel muestra el resultado de cada aterrizaje desde altura y por cuántos ms (para practicar y calibrar).
- Idea de Mariano (pendiente, en el tablero): recuperarse del aturdimiento de un golpe enemigo igual que en la caída
  larga, saltando justo al tocar el piso (hoy el aturdimiento dura fijo `FISICA.duracionStun`, 500 ms). A definir: si vale
  sin salir volando, si corta el aturdimiento con sonido y polvo, si apretar mal lo alarga; solo aplica donde los golpes aturden.
- Idea de Mariano (pendiente, en el tablero): en la Cacería, algunos enemigos o algunos ataques no matan de una sino que
  aturden, y si no te recuperás (como en la caída larga) morís. Depende de la recuperación del aturdimiento; ya lo veremos.
- Paleta del editor: por defecto cada bloque se ve como está en la hoja (las piezas armadas); clic elige, arrastrar copia el
  bloque (sin apretar C). "como lista" vuelve a la vista por número.
- Temblor de los enemigos con brillo dorado, confirmado midiendo en pantalla: el glow de `preFX` corría el dibujo 1 px en la
  mitad de los cuadros. Ahora el brillo es un contorno de 1 px (4 copias doradas del sprite, detrás) que se actualiza en
  `postupdate` y queda siempre en su píxel. Escenario `brillo`. Los proyectiles peligrosos siguen con su glow de `preFX`.
- Ambientes por fase sobre el fondo del mapa (`mundo/Ambiente.js`, `CONFIG.AMBIENTES`), porque cada mapa va a tener su
  fondo: la Cacería y el fantasma ya no cambian la imagen, la transforman. Cacería: tinte rojo (MULTIPLY) y un empuje de
  rojo (ADD), así un fondo oscuro también cambia sin quedar negro. Fantasma: tinte frío y niebla que baja y se mueve de
  costado. Solo afecta el fondo (cielo y capa Fondo), no plataformas ni personajes. El jefe y la sala siguen con su PNG.
  Un mapa puede cambiarlos o apagarlos con "ambientes" en su JSON. En el gimnasio, botones para probarlos.
  `public/assets/fondos/caceria.png` y `fantasma.png` ya no se usan (Mariano decide si borrarlos).
- Ambientes por mapa: en las propiedades del nivel del editor, "Ambiente en la Cacería" (por defecto, suave, fuerte,
  violeta, apagado) y "Ambiente con el fantasma" (por defecto, sin niebla, niebla densa, apagado). Las variantes están en
  `CONFIG.AMBIENTES.variantes`. El mapa guarda `"ambientes"` solo si algo no está por defecto. Escenario `ambientes`.
- Opinión de Mariano al probarlos: con el fantasma el fondo se aclara y la niebla no le gusta; tampoco el rojo de la
  Cacería en los costados. Quedan como están por ahora: Mariano va a animar algo propio para las dos fases y ahí se
  reemplazan (las variantes y "apagado" del editor sirven mientras tanto).
- Batería completa: 553 de 558. Arreglados: `editor_bordes` (suponía `inicio` sin bordes, y Mariano ya pintó),
  `fase_prueba` (esperaba el PNG de la Cacería) y `trepar_y_fuego` (la prueba seguía "apretando saltar" arriba de la
  columna). `moncho_paredes` falló una vez y pasó al repetirlo: intermitente.
- Pruebas intermitentes, diagnosticadas (se arreglan mañana, solo los escenarios): `parry_fuego_amigo`: el katanazo llega
  tarde y el shuriken de J2 ya tocó a J1 (la vida se descuenta después, por eso falla la verificación del bumerán);
  `moncho_paredes`: con la máquina lenta Moncho ya tocó el piso al recuperar el control; `items_lanzados`: a veces el
  nivel tarda más de 8 s en arrancar.
- Idea de Mariano (pendiente): un arma nueva que genera bolas de fuego que giran alrededor de Moncho. Depende de un
  pergamino, y quizás de alguna condición especial del nivel.
- PCM ripeados sin el golpecito del final: los originales tenían una rampa de la consola al principio y al final (de su
  reposo en 0, que en un WAV de 8 bits es casi el mínimo) y la onda corrida del centro. Quedaron rehechos desde los
  originales: sin rampas, centrados, a 44100 Hz y con fundidos de 5 ms; mismos nombres (`pcm_XX_44100hz.wav`), así las
  elecciones del laboratorio siguen andando. Los `_original_16300hz` se borraron (quedan en git). `aterrizaje_bien.wav`
  del juego es el pcm_01 nuevo.
- Qué dicen los PCM (Mariano los escuchó; Claude sugiere el japonés): pcm_01 y pcm_05 "pa" (golpe seco; el 01 en el
  aterrizaje bueno), pcm_02 y pcm_08 "a-bi-on" (¿"biyoon", boing de rebote? ¿"abayo", chau?), pcm_03 "gyega" ("gyaa",
  grito de dolor: morir o golpe fuerte), pcm_04 "a-tah" ("ataa!", kiai de ataque, o "atta!", lo encontré), pcm_06 "ei!"
  (kiai clásico: Mariano lo quiere para cuando haya combo de golpes), pcm_07 "uh!" (quejido corto: recibir un golpe,
  caer mal, aturdido). La lista queda en `SonidosRipeados/LEEME.txt`.
- Idea de Mariano (pendiente): combo de golpes. No contra un mismo enemigo (mueren de un golpe) sino encadenando
  enemigos distintos, o una mezcla de golpes y parries. Cuadros 41 a 47 de la hoja de Moncho (ataca 3 veces); voces
  pcm_06 "ei!" y pcm_04 "ataa!" para el último.
- Atracción del golpe más fuerte, para encadenar: `FISICA.atraccionKatana` de 8 px en 60 ms a 20 px en 90 ms (Mariano
  la prueba en el gimnasio). Escenario `katana_atraccion` con 16 px (llega) y 30 px (no).
- Idea de Mariano (segunda opción, si no alcanza la atracción): que la katana se dibuje y pegue según la dirección
  analógica del stick, para alcanzar a un enemigo que pasa por arriba en diagonal.
  Hecha (`FISICA.katanaDirigida`): con el stick el tajo sale al ángulo que apunta, entre adelante y arriba (menos de 20°
  es el de costado, con atracción; más de 70°, el de arriba). Con teclado o cruz, arriba + costado da 45° (`teclado`).
  Lo que toca sale empujado en esa dirección. Escenario `katana_dirigida`; pasan `katana_arriba`, `katana_atraccion`,
  `golpes` y `katana_fallo`.
- Idea de Mariano (después): algún enemigo que aguante más de un golpe, para que el combo tenga sentido.
- Pergamino positivo "katana que atrae" (`katanaAtrae`): la atracción del golpe llega a 36 px en 120 ms en vez de 20
  en 90 (`FISICA.atraccionKatana.pergamino`). Ícono provisorio: copia del de katana larga (falta dibujar el suyo en
  `public/assets/pergaminos/cartas/` y `grabados/`). Pasan `katana_atraccion` (7/7), `pergaminos` y `gimnasio`.
- Arreglado: un esqueleto (o un samurái) pegado a una pared, mirando hacia ella porque Moncho está del otro lado, tiraba
  la cuchilla (16x16) ya metida unos px en la roca, y la física no frena lo que arranca adentro: salía del otro lado.
  Ahora un tiro enemigo que nace dentro de un bloque se rompe ahí (`romperSiNaceEnPared`). Escenario `proyectil_pared`
  (4/4); pasan `esqueleto`, `samurai`, `enemigos` y `armas`. `enemigos_nuevos` falló una vez por la altura de un salto
  al azar (56 px, tope 48) y pasó las 3 siguientes: otra intermitente para la lista.

## 2026-11-19 - Claude: copiar bloques de la hoja en el editor

- Paleta "como en la hoja" (32 columnas, con los vacíos y barra horizontal): se activa sola con Copiar bloque (C) o con su
  botón. Arrastrar un rectángulo copia ese bloque de la hoja en la capa de tiles elegida (fondo, skin o bordes) y deja lista
  la herramienta Estampar (V). Un clic sin arrastrar elige el tile, como siempre.
- `tools/uso_tiles.py`: qué tiles usan los mapas y cuáles quedaron vacíos en la hoja (para revisar la hoja sin romper mapas).
  Mariano no va a tocar los primeros 110 tiles; arma patrones nuevos del 128 en adelante.
- `editor_paleta` (9/9); pasan `editor` y `editor_bordes`.

## 2026-11-18 - Claude: capa de bordes

- Capa nueva `bordes` en los mapas, encima del skin y detrás de Moncho: tiles con transparencia para contornos irregulares
  (pasto que sobresale, tierra que se desgrana), así el skin puede ser relleno simple. Solo dibujo: la física sigue en `logica`.
- Opcional: los mapas sin bordes no cambian (el editor la escribe solo si tiene algo). Editor: capa Bordes (atajo 3; Lógica
  pasa a 4 y Objetos a 5), visible, copiar y estampar. Juego: profundidades fijas fondo -3, skin -2, bordes -1, para que los
  tiles que cambian en pleno nivel (trampas, fuego, pincel del gimnasio) no tapen los bordes.
- Idea pendiente (Mariano): rehacer los tiles de tierra con pasto como juego completo (esquinas, costados, relleno, esquinas
  internas) y un pincel de terreno en el editor que elija las piezas solo.
- Escenario `editor_bordes` (4/4).

## 2026-11-17 - Claude: hoja de tiles nueva y paleta del editor

- `MapTileSet.png` pasó a 512 de ancho (32 columnas): los 110 tiles de antes con el mismo número (0-127), y los ripeados
  del original (Mariano) separados por ambiente con una fila vacía entre cada uno: Castillo, Bosque, Cueva (raíces y rocas),
  Agua y cascadas, Acantilados, Bloques/lava/colinas, Cueva (estalactitas), Cielo/mar/piedras, Piedras de colores, Cristales.
  Los cortes respetan el orden del ripeo; se verificó que estén los mismos tiles. Los repetidos quedaron (sacarlos dejaba
  agujeros). Los nombres y rangos, en `public/assets/tiles/MapTileSet.json`: se pueden cambiar a mano.
- Mapas y generador de niveles base: `"columnas"` de 10 a 32 (los números de tile no cambian). El fuego sigue en 91-94.
- Editor: paleta por bloques plegables con nombre (abrir/cerrar todos), ocultar vacíos, zoom ×1/×2/×3, número del tile
  al pasar el mouse, "ir al tile N". Recuerda lo elegido. Escenario `editor_paleta` (6/6); pasan `editor`, `editor_prueba`,
  `editor_borrador`, `niveles`, `peligros`.

## 2026-11-15 - Claude: atracción y retroceso de la katana

- Atracción (`FISICA.atraccionKatana`): al atacar de costado, en el piso o en el aire, si un enemigo o jefe queda adelante
  a su altura y a no más de 8 px del alcance de la katana, Moncho se acerca solo en 60 ms. Se corta al pegar.
- Retroceso (`FISICA.retrocesoGolpe`): al pegarle a algo que aguanta (jefe, escudo, samurái sin aturdir, inmune al
  aturdimiento) sale hacia atrás (120 px/s, 100 ms). Con `inmunidadContacto` (bandera, prendida) ese objetivo no lo daña
  al tocarlo por 150 ms. Todo se calibra en el gimnasio.
- Escenario `katana_atraccion` (4/4).
- Gimnasio: pincel de tiles (trampa, fuego, sólido, pasarela, borrar). Clic o arrastrar sobre el mapa, con el menú
  abierto o jugando; el fuego recalcula por dónde escupe. `pintarCelda` en `mundo/CargadorNivel.js`. Reiniciar vuelve al mapa.
- Pergamino negativo nuevo "el fuego se propaga mejor" (`fuegoPropaga`, para todos; `CONFIG.FUEGO_PROPAGA`): los tiles de
  fuego escupen el doble de seguido y pueden tener dos bolas a la vez, las llamas duran el doble y se duplican las chances
  de "más bolas de fuego" y "las llamas escupen fuego". Ícono provisorio FP (`tools/generar_iconos_pergaminos.py`).
- Batería completa: 519 de 520; solo falla `parry_fuego_amigo`, el intermitente que ya estaba.
- Salida de la trepada (`FISICA.agarrePared.salida`): al trepar más allá del borde de arriba, Moncho va hacia arriba de
  la pared a 60 px/s sin que mande el control, al menos 150 ms y hasta apoyar los pies. Ya no se pasa de una pared de un tile.
- Fuego: con "el fuego se propaga mejor", la llama que escupe al apagarse escupe dos bolas (la segunda hacia el otro lado).
  Variedad en las bolas de los tiles (`CONFIG.VARIEDAD_BOLAS`): 1 de cada 4 sale más alta (×1,15 a ×1,45) y 1 de cada 4
  más abierta (×1,3 a ×1,8 de costado). Escenario `trepar_y_fuego` (3/3).

## 2026-11-15 - Claude: gimnasio para calibrar

- `?debug&gimnasio`: mapa propio (`public/niveles/gimnasio.json`, tipo prueba; se puede cargar otro desde el menú), sin reloj
  ni fin de nivel, 9 vidas que se rellenan. Fases `gimnasio` (los golpes aturden) y `gimnasioVida` (matan) en `reglas/Fases.js`.
- Tab o Select: menú que pausa el juego (`sistemas/Gimnasio.js`). 1 o 2 jugadores, mapa, reiniciar; spawnear cada enemigo
  y jefe, borrarlos o congelarlos; habilidades (nivel 1 o 2), armas y munición infinita.
- Números: Moncho (`FISICA` y lo suyo de `CONFIG`), armas, cada enemigo o jefe spawneado, y "Otros" con el resto de `config.js`.
  Cada uno con su default (el valor de hoy), ↺, buscador y el comentario del código. Se guardan en el navegador;
  "Descargar ajustes" da `ajustes_gimnasio.json` para pasarlos al código.
- Pergaminos: los modificadores que dejan (para todos y por jugador), editables en el menú; no se muestran los que en el
  gimnasio no hacen nada (sala, reloj, fantasma, monedas, puntaje). Se conservan al reiniciar.
- Pergaminos del menú con un ? que explica qué hace cada uno.
- Arreglo: las animaciones sin loop de Moncho (salto de pared, aterrizaje justo) se repetían en loop: `reproducir`
  las volvía a arrancar al terminar. Ahora quedan en su último cuadro. Salto de pared: 19 un instante, 20 hasta
  recuperar el control (ya no espera a que se apriete una dirección) y ahí el salto normal.
- Escenario `gimnasio` (13/13). Pasan `niveles` (ahora 78 niveles), `fases` y `enemigos`.
- Batería completa: 509 de 513. Tres eran la cantidad de niveles en `editor` y `editor_borrador` (ahora 78, corregido).
  `parry_fuego_amigo` (el bumerán al volver) falla una vez cada dos también con el código anterior: es intermitente, no es de esto.
- Pendiente: Mariano calibra y pasa el archivo. Revisar por qué `parry_fuego_amigo` es intermitente.

## 2026-11-14 - Claude: formulario para asignar sonidos

- `tools/sonidos/` (http://localhost:5501/tools/sonidos/): las acciones que ya suenan (con ▶ de lo que suena hoy, también
  los sintetizados) y las que podrían sonar; para cada una se elige un sonido o una frase (encadenados, con pausa en ms),
  volumen, velocidad (0,5x a 2x; arranca con la de hoy) y casilleros de azar, paneo y al revés. Panel con un botón por
  sonido para probar rápido y asignar a la acción marcada. Se guarda en el navegador; descarga y carga `asignacion_sonidos.json`.
- `SonidosRipeados/` entra a git (sin el video del walkthrough, que pesa 190 MB). Lee la carpeta sola: lo nuevo aparece al recargar.
  Mariano sumó `pcm_01`-`pcm_08` (se usa la versión de 44100 Hz). A `05_salto` se le cortó una cola metálica
  (original en `respaldo/`).
- Roadmap 5.14 con lo pendiente y las ideas de efectos para más adelante.
- Pendiente: Mariano elige los sonidos y pasa el JSON; después se conectan en el juego.

## 2026-11-14 - Claude: public/assets ordenado

- `public/assets/` pasó a carpetas por tipo: `musica/`, `sonidos/`, `sprites/` (hojas de cuadros: Moncho, ítems, demonio,
  escudo roto), `tiles/` (`MapTileSet.png`), `fondos/` (ahora también `Cielo.webp`), y siguen `graficos/` y `pergaminos/`.
  `favicon.ico` queda en la raíz. Las claves de las texturas y sonidos no cambiaron: solo las rutas (`BootScene`, editor).
- `piso.png` no lo carga nadie: quedó en `sin_usar/` (Mariano: borrarlo o usarlo).
- Sonidos de Ninja-Kid II separados en `SonidosRipeados/` con un `LEEME.txt` de cuáles se identificaron.
- Pasan `editor_prueba`, `niveles` y `moncho_animaciones`, y una prueba temporal de que carga todo (borrada).

## 2026-11-13 - Claude: animaciones nuevas de Moncho

- Hojas nuevas de Moncho (Mariano), las dos con los mismos números de cuadro. La tabla pasó a `datos/Animaciones.js`
  (`MONCHO`, para `ninja` y `ninja_coop`); las claves ahora son `ninja-idle`, `ninja_coop-caminar`, etc.
  - Quieto: el cuadro 9; después de 3 s quieto, las poses 22-27 (2 s cada una; `poses` en la tabla). Tirar el arma: 15-17.
  - Caída peligrosa (cuando ya aterrizaría pesado): 54-55, con un tono que sube al empezar (`CONFIG.CAIDA_ALTA.sonido`).
  - Pared: colgado y deslizando 50; trepar 50-52; dibujados con la pared a la derecha.
  - Salto de pared: 19 al picar y 20 volando mirando la pared. Deja de mirarla al moverse de nuevo con control,
    al atacar, disparar o hacer el dash (así van hacia adelante), y al tocar el piso o una pared.
  - Aterrizaje pesado: 37, y después 38-39 hasta que termina el castigo (se sacó el aplastado por código).
  - Con el boulder: casi a tiempo, 29-30 sin perder el control; rodar, 32-35 (ya no gira por código).
  - Sin usar todavía: 41-48 (combo) y el 6 (dibujado, sin uso).
  - La mecánica no cambió (decidió Mariano).
- `arma_destruccion.png` (Mariano) ya está: 2 cuadros.
- Escenarios nuevos `moncho_animaciones` y `moncho_paredes`. La puerta de pruebas da `animacion`, `cuadro`, `flipX` y
  `miraPared` del jugador. Pasan `paredes`, `boulder`, `armas` y `coop`.

## 2026-11-13 - Claude: parry que desvía y tiros que buscan

- 5.12: el parry que devuelve queda como pergamino. Ahora desvía con la misma lógica que el empuje de la katana: el
  proyectil sale en la dirección que va del centro del ninja al proyectil (con el tajo hacia arriba, sale para arriba).
- Pergamino nuevo `proyectilesBuscan` ("TUS TIROS BUSCAN DEMONIOS"): todo lo tuyo que vuela (armas, bolas celestes,
  devueltos, ítems empujados con la katana, demonios lanzados por el boulder; el bumerán solo a la ida) se tuerce de a
  poco hacia el demonio más cercano que tenga adelante. Calibrar en `CONFIG.PROYECTILES_BUSCAN` (radio,
  grados por segundo, cono). Ícono provisorio "TB". Escenario nuevo `proyectiles_buscan`; `parry_devuelve` actualizado.
- Gráficos de armas (Mariano): el shuriken, el bumerán y la bomba son hojas animadas (`GRAFICOS_ANIMADOS`); shuriken,
  bumerán y cuchilla ya no giran por código, se dan vuelta según hacia dónde van (`mira`). Todas las armas chocan con 16x16. Al romperse
  shuriken, bumerán, cuchilla o flecha se ve `arma_destruccion.png` (`GRAFICOS_UNA_VEZ`; si falta el PNG, no se ve nada).
  Pendiente (Mariano): dibujar `public/assets/graficos/arma_destruccion.png`.
- Aura apagada en todo lo que vuela (`FISICA.auraPeligro.activa: false`); queda la estela. La estela negro-violeta (fuego
  amigo) ahora es rosa como la de lo que daña a los jugadores (`COLORES_PELIGRO.A_TODOS`). Escenarios `estela` y `visual` adaptados.
- Brillo (glow de Phaser, solo WebGL) que sigue la forma del dibujo de todo lo que vuela y daña, en lugar del aura
  (`FISICA.brilloPeligro`); se bajó a fuerza 1,6 (20%) porque distraía. La estela queda igual.
- Armas: bumerán con el doble de alcance (`duracionIda` 760), bomba que rebota sin límite y explota a los 2,4 s.
  El shuriken sale 3 grados hacia arriba (`FISICA.anguloShuriken`): tirado desde el piso llega unos 260 px (antes 90).
- Bumerán: busca la altura de Moncho con retraso, a la ida y a la vuelta, y así hace una curva (`ARMAS.bumeran.sigue` y `subida`). Escenario `bumeran_altura`.
  Sin vencimiento: dura hasta que lo agarrás (tocándolo: si lo esquivás, te pasa de largo y vuelve) o hasta que choca sin
  rebotes (1 de base, más los del pergamino); cada rebote arranca una ida nueva. Al volver frena y acelera hacia Moncho
  (`aceleracionVuelta`). Ida más larga (`duracionIda` 900). Ya no arrastra ítems: todas las armas (menos la bomba) empujan monedas y talismanes, que salen como proyectiles tuyos. Escenario `bumeran_rebotes`.
- Pergamino negativo `explosionesLanzan` ("EXPLOSIONES: ÍTEMS QUE DAÑAN", ícono provisorio "XI"): las explosiones de los demonios
  lanzan monedas y talismanes como proyectiles suyos (rosas) que dañan a los jugadores; la katana los devuelve. Escenario `explosiones_lanzan`.
- Batería completa: 481/483; las 2 que fallaron esperaban la bomba de 1,2 s y 32 gráficos sueltos (ahora 28); corregidas y pasan.
- Parry con fuego amigo (o daño propio): la katana también para los tiros del otro jugador y los propios que podrían
  dañarte (no la bomba). El bumerán ajeno se rompe siempre. Tu bumerán nunca te daña al volver. Escenario `parry_fuego_amigo`.
- Agarre y salto de pared: Mariano los ve bien por ahora; se retocan cuando lleguen las animaciones nuevas (5.10).

---

## 2026-11-11 - Claude: v2 publicada aparte para los profes (pendiente)

- Repo aparte `marianotrod/NinjaMonchoPlus-v2` con una copia de `v2` como `main`, para mostrar la evolución sin tocar la
  entrega (https://marianotrod.github.io/NinjaMonchoPlus/, rama `main`, sin cambios). Para actualizarlo:
  `git push https://github.com/marianotrod/NinjaMonchoPlus-v2.git v2:main`.
- GitHub Pages del repo aparte falla al arrancar (error inesperado de GitHub, 4 intentos). Pendiente: reintentar con
  "Re-run all jobs"; si sigue, Netlify o Cloudflare Pages. Link previsto: https://marianotrod.github.io/NinjaMonchoPlus-v2/
- Vercel: `ninjamonchoplus.vercel.app` no existe (el "Website" del repo apunta ahí) y los deploys del equipo triple-combo
  piden login (Deployment Protection).

---

## 2026-11-10 — Claude: esqueleto que apunta, sin caminante, parry que devuelve, ayuda del salto de pared y cartas

- Regla nueva: la batería completa de pruebas solo con permiso de Mariano (`CLAUDE.md`).
- Esqueleto: antes de tirar la cuchilla se da vuelta hacia el ninja más cercano (`lanza.apunta` en el Bestiario).
- 5.11: el demonio caminante salió del `Bestiario` y del editor; los escenarios lo siguen usando (lo agrega la puerta de pruebas).
- 5.12: pergamino `parryDevuelve` (o para todos con `CONFIG.PARRY_DEVUELVE.siempre`). Escenario `parry_devuelve`.
- Editor, Probar: lista de pergaminos con los que arrancan los dos jugadores (`?debug&pergaminos=id1,id2`).
- Salto de pared: ayuda visual, una rayita celeste en la pared mientras dura la ventana (`FISICA.ayudaSaltoPared`).
- Roadmap: 5.9 descartada; idea de jefes con base y rasgos al azar (5.2); 5.13 cartas e íconos de pergaminos.
- 5.13 cartas de la sala: textos más cortos (es/en, siguen en 8 px: la fuente se ve nítida solo en múltiplos de 8) e
  íconos por pergamino, provisorios, en `public/assets/pergaminos/cartas/` y `.../grabados/` (de piedra, archivo aparte).
  `tools/generar_iconos_pergaminos.py` solo crea los que faltan. La carta elegida sube; al terminar, las otras se van, el
  nivel se oscurece y las elegidas quedan 2,5 s (`CONFIG.SALA_REVELAR`) con un destello en los íconos. Cada pergamino
  tomado queda grabado en la pared de la sala (J1 izquierda, J2 derecha; `CONFIG.GRABADOS`, `partida.grabados`).
  Escenario nuevo `sala_cartas`; en la puerta, `cartas()` cuenta solo las que se pueden tomar.
- Pendiente (Mariano): decidir si el parry que devuelve es pergamino o habilidad base; dibujar los íconos y los grabados.

## 2026-11-10 — Claude: volador con hoja nueva

- `volador.png` ahora es una hoja (Mariano): vuela con 0-3 en loop, mirando hacia donde va, y al morir explota en su
  lugar con 4-5 y desaparece (`cae: false` en `datos/Animaciones.js`). Pasó de `GRAFICOS` a `GRAFICOS_CUADROS`.
- Aturdido sigue con el tinte celeste (no tiene cuadros de aturdido). Escenario nuevo `volador`.

## 2026-11-10 — Claude: agarre de pared, salto de pared por timing, enemigos al probar un mapa y samurái arquero

- Agarre de pared (todos, sin pergamino): en el aire, empujando contra una pared, el ninja se queda colgado 0,7 s y después
  se desliza. Con el salto trepa un poquito (una vez cada 0,3 s) y el agarre empieza de nuevo; soltando la dirección, cae.
  Así ya no se queda atrapado en pozos. Calibración en `FISICA.agarrePared`.
- Salto de pared (pergamino): ahora es de timing. Vale solo si salta hasta 130 ms después de llegar a la pared
  (`FISICA.ventanaSaltoPared`), aunque ya haya apretado hacia afuera. Más tarde, ya está agarrado y el salto trepa.
- Solo las paredes cuentan para agarrarse: el compañero o un enemigo al costado no.
- Mapa de prueba `n-paredes` (tipo prueba): pozo donde arranca J1, paredes de 5, 9 y 13 tiles y repisas.
- Editor: junto a Probar, "Enemigos": según un nivel (1 a 10), elegidos uno por uno (hasta 12 en total) o ninguno.
  Llega al juego como `?debug&enemigos=...` y solo cambia la prueba. Se recuerda en el navegador.
- Escenarios nuevos `paredes`, `enemigos_prueba`, `enemigos_prueba_nivel` y `editor_prueba`.
- Samurái con hoja nueva (`samurai.png`, 3 filas) y flecha (`flechasamurai.png`, 2 cuadros, en `GRAFICOS_ANIMADOS`):
  - Además de embestir, cada 2,5 a 4,5 s se da vuelta hacia el ninja más cercano, apunta (cuadro 15) y dispara (17-19)
    una flecha en arco fijo hacia adelante que apunta hacia donde va (`arco` en el Bestiario). Corta: unos 120 px.
  - La embestida no tiene cuadros propios: provisorios `preparaCarga` (21) y `carga` (caminar rápido) en `datos/Animaciones.js`.
  - Aturdido queda en el 28 (la guía decía 24) y la muerte es 33-36 (la guía decía 30-36): así está en la hoja.
  - La katana sigue rebotando si no está aturdido. Se ríe si mata estando en el piso.
- `Animaciones.js` acepta rangos al revés ('2-0'). Escenario nuevo `samurai`.
- Después de probarlo (Mariano): salto de pared más fácil de encadenar. Ventana de 180 ms desde que llega a la pared y
  "coyote" de pared de 100 ms después de despegarse (`FISICA.ventanaSaltoPared`, `FISICA.coyotePared`).
- Caída pesada con doble toque abajo en el aire (antes bastaba mantener abajo y molestaba para el salto de pared). Sigue
  hasta el piso; la cortan el doble salto, el salto de pared, el dash y agarrarse de una pared.
- Dash con doble toque al costado solo con teclado; con joystick, solo R1 (salía sin querer con el stick).
- Editor, opciones de Probar: además de los enemigos, "Empieza en" Recolección o Cacería (`?debug&fase=caceria`):
  el nivel común arranca directo en la Cacería, sin bono ni carteles de sello. Escenario nuevo `fase_prueba`.
  Y "Sin reloj" (`?debug&sinTiempo`): el tiempo no baja, salvo en la sala de pergaminos.
- Salto de pared: ahora pide apretar hacia el lado contrario a la pared (además del timing). Salto apretando contra la
  pared es siempre trepar. Agarrado o trepando, volver a tocar la pared no abre la ventana de nuevo (antes, trepando a
  veces salía un salto de pared).
- Salto de pared más flotón: mientras sube, gravedad al 60% (`gravedadSaltoPared`), impulso -240 (antes -300) y empuje
  200 (antes 260): misma altura, más lento. Ventana 210 ms y coyote 120 ms.
- Arreglo: cayendo y empujando contra una pared, la física podía tomar la esquina del bloque de la pared como piso y el
  ninja quedaba parado en el costado de la pared (sin poder agarrarse). Ahora "en el piso" pide algo debajo del cuerpo,
  y agarrado no empuja contra la pared (alcanza con que esté al lado).
- Al soltar la cuchilla o la flecha, el enemigo muestra el último cuadro aunque la animación venga atrasada.
- Esqueleto y samurái dibujados mirando a la derecha (Mariano). Roadmap: 5.10 animaciones de Moncho, 5.11 sacar el
  demonio caminante, 5.12 pergamino "parry que devuelve".
- Pendiente (Mariano): probar el agarre y el salto de pared en `n-paredes`; cuadros nuevos (agarre, trepar, salto de pared);
  cuadros de embestida del samurái; probar el alcance de la flecha; borrar `samurai_backup_borrar.png`.

## 2026-11-10 — Claude: katana hacia arriba, salto en tecla propia, P1/P2 en inglés y animaciones del esqueleto

- Katana hacia arriba: arriba + katana (flecha arriba + X, W + J, stick arriba + X). Es el mismo tajo girado, arriba de la cabeza;
  lo que toca sale para arriba (`FISICA.katanaArriba`). En el joystick el stick cuenta como arriba solo si va más arriba que al costado.
- El salto del teclado pasó a tecla propia: J1 **Z**, J2 **H** (`TECLAS` en `config.js`). Arriba y W quedan para apuntar.
  Actualizados Cómo jugar (es/en) y el README.
- En inglés el HUD, los paneles y los carteles dicen P1/P2 (`i18n.jugador()`).
- Escenario nuevo `katana_arriba`; los escenarios que saltaban con la flecha arriba ahora usan Z.
- Animaciones de enemigos: le pasé a Mariano la lista de lo que falta dibujar. Él agrega cuadros a las hojas (a la derecha, sin
  mover los que están) y manda una guía; con eso se arma una tabla de animaciones (`datos/Animaciones.js`) para no tocar código después.
- Esqueleto con hoja nueva (`esqueleto.png`, 2 filas de 16 cuadros): tabla de animaciones en `datos/Animaciones.js`
  (quieto, risa, caminar, lanzar, preparaSalto, subir, caer, aturdido, despertar, muerto). Para otro enemigo se agrega su entrada.
  - Se agacha antes de saltar; la cuchilla sale en el último cuadro de lanzar y va como el shuriken (derecho, girando, cae apenas).
  - Aturdido: su animación en lugar del tinte celeste; al final se despierta (sin alargar el aturdimiento).
  - Si mata a un ninja (contacto o cuchilla) estando en el piso, se ríe quieto un rato (`risa` en el Bestiario).
  - Al morir deja de contar enseguida y su cuerpo sale despedido y cae fuera de la pantalla, como Moncho.
- Escenario nuevo `esqueleto`; `enemigos_nuevos` adaptado.
- Pergamino negativo "los furiosos explotan al morir": ahora sueltan una bomba que explota sola a los 1,8 s
  (`CONFIG.ESPERA_BOMBA_FURIOSO`); tocarla no la hace explotar. Antes, matarlo con la katana te mataba siempre.
- Pendiente (Mariano): probar el tajo hacia arriba, las teclas nuevas y el esqueleto; decidir el pergamino de katana alta;
  borrar `esqueleto_backup_borrar.png`; seguir con los otros enemigos.

## 2026-11-09 — Claude: un fondo por fase (5.3) y música de la sala (5.7)

- 5.3: `mundo/Fondo.js` y `CONFIG.FONDOS_FASE`. La Recolección usa el fondo del nivel; Cacería, fantasmas, jefe y sala
  tienen PNG propios en `public/assets/fondos/` (provisorios, pixel art generado). El cambio es un fundido que corre en
  tiempo real durante la pausa de fase. Si falta un PNG queda el fondo del nivel.
- 5.7: el juego respeta la música que tenga la sala; la prueba lo verifica. Vacía, suena la del nivel siguiente (antes del 5, la del jefe).
- Escenarios nuevos `fondos` y `fondos_jefe`; la puerta suma `fondo()` y `musica()`.
- Pendiente (Mariano): reemplazar los 4 fondos y elegir la música de la sala en el editor.

---

## 2026-11-09 — Claude: golpe final, vida perdida sin cartel, puntos de rescate y revisión de los mapas base

- Golpe final (`CONFIG.GOLPE_FINAL`): al completar el nivel la cámara se acerca a la última baja (o al jefe) con un destello
  y el panel sale 0,6 s después. La cámara queda limitada a la pantalla.
- Perder una vida ya no saca cartel: el corazón late fuerte en el HUD y aparece un "-1". El cartel queda para "eliminado".
- Puntos de rescate en los 10 mapas `n-`: 2 o 3 por mapa, en la mitad de arriba, lejos de los spawns. Para corregir en el editor.
- Revisión de los 60 `b-XX` (imagen con todos): se repiten mucho por familia. Las mesetas (b-06, 12, 18…) y los escalones
  (b-03, 09, 15…) son casi iguales entre sí; las islas (b-05, 11, 17…) tienen muchas plataformas chiquitas. b-57 tiene
  pasarelas apiladas de a dos junto a los costados abiertos.
- Pendiente (Mariano): probar; decidir si se regeneran los base con más variedad (pisa los b-XX).

---

## 2026-11-08 — Claude: roadmap 5.1, 5.4, 5.5 y 5.8

- 5.1: los 60 niveles base `b-XX` pasaron a `normal` (70 en el sorteo). El generador ya los crea así.
- El sorteo respeta el tier: `CONFIG.TIERS_POR_NIVEL` dice qué tiers salen en cada nivel (3: tier 1 … 8 y 9: tier 3).
- 5.4: pausa de fase (`sistemas/PausaDeFase.js`, `CONFIG.PAUSA_FASE`). Al romper el sello y al acabarse el tiempo el juego
  frena hasta quedar quieto, salen los carteles (se van rápido por arriba) y recién al recuperar la velocidad empieza
  la Cacería o entran los fantasmas.
- 5.5: objeto "Rescate" en el editor (varios por mapa). La llave y la jaula caen de dos de ellos al azar; sin puntos, como antes.
- 5.8: combo de monedas (`reglas/Combo.js`, `CONFIG.COMBO`). 1,5 s para la siguiente, "COMBO X1" arriba, uno por jugador.
  Las monedas se cobran al final: lo que valían (100 sin rebotar) × combo máximo; en el panel cuentan con sonido.
  Morir con el reloj en cero anula el combo máximo.
- Escenarios nuevos: combo, pausa_fase, rescate_puntos. Plazos más largos donde se espera la Cacería o el fantasma.
- Pendiente (Mariano): poner puntos de rescate en los mapas; probar la pausa y el combo jugando. 5.2 y 5.3 para más adelante.

---

## 2026-11-08 — Claude: aura y estela de los peligros, monedas en la Cacería

- Todo lo que vuela y daña (proyectiles propios y de enemigos, bolas de fuego, ítems y enemigos lanzados) lleva un aura
  de llama y una estela del color de a quién daña: rosa a los jugadores, azul a los demonios, negro-violeta a todos.
  Ya no se tiñe nada. Está en `mundo/Peligros.js`; colores en `COLORES_PELIGRO`, se apagan en `FISICA.auraPeligro` y `estelaPeligro`.
- La estela anterior no se veía: quedaba dibujada detrás del cielo.
- `TOPE_MONEDAS_CACERIA` de 3 a 12, para pisarlas y llegar a lugares altos.
- Pendiente (Mariano): redibujar `graficos/aura.png` (blanca, la tiñe el juego); ver si el negro-violeta se lee bien.

---

## 2026-11-08 — Claude: etapa 9 y 60 niveles base

- Rescate (`mundo/Rescate.js`, `CONFIG.RESCATE`): en el nivel siguiente a quedarse sin vidas uno solo, cae una llave desde
  el spawn del vivo y una jaula desde el del muerto. Con la llave no se ataca ni se dispara (se arroja); un golpe la suelta;
  la katana y las explosiones empujan la llave suelta y la jaula. Al abrirla, el compañero vuelve desde su spawn con 1 vida.
  Gráficos provisorios: `llave.png`, `jaula.png`.
- Pisar proyectiles con el salto a tiempo (`CONFIG.PISAR_PROYECTIL`), también ítems lanzados.
- 60 niveles base `b-01` a `b-60` (tipo `borrador`: no salen en el juego hasta pasarlos a `normal` en el editor), hechos
  con `tools/generar_niveles_base.py`: 6 familias, tiers 1 a 3 (trampas desde el 21, fuego desde el 41), algunos con wrap.
  Todas las superficies se alcanzan con el salto básico. OJO: volver a correr el script pisa los `b-XX`.
- Ítems lanzados: dejan una estela del color de a quién dañan (azul a los demonios, negro a todos con fuego amigo). Al frenar
  dejan de ser proyectil, se corta la estela y vuelven a su color. Ahora dejan de golpear por debajo de 120 px/s (antes 60):
  una moneda lenta ya no mata (`FISICA.velocidadItemLanzado`, `FISICA.estelaItem`).
- Pruebas nuevas: `rescate`, `niveles_base`, `estela`.

**Pendientes**
- Mariano: probar la estela de las monedas, el rescate y pisar proyectiles. Editar los niveles base.

---

## 2026-11-08 — Claude: notas de la partida de prueba de Mariano

- Tiempos: intocable al aparecer 1,5 s al empezar el nivel y 2,5 s al reaparecer (`INVUL_INICIO`, `INVUL_RESPAWN`);
  enemigos intocables 1,2 s después de entrar (`ENTRADA_ENEMIGO`). El katanazo dura 230 ms (antes 150).
- Control aéreo: en el aire responde más rápido al cambiar de dirección y frena un poco al soltar (`FISICA.suavizadoAire`, `frenadoAire`).
- Brillo dorado: se apaga en proporción a los talismanes juntados (los que sobran de una forma no cuentan).
- Pergaminos nuevos: katana un tile más larga, katana un tile más alta, parry en 360 (con un aro, `parry-circular.png`).
  Dash nivel 2: ahora es un katanazo que dura todo el dash.
- Fantasma: se lo puede pisar una vez; se frena 0,8 s y se enoja (rojo, 1,3 veces más rápido, ya no se deja pisar).
- Cacería: siguen cayendo monedas, hasta 3; al agarrar una cae otra (`TOPE_MONEDAS_CACERIA`, `INTERVALO_MONEDAS_CACERIA`).
- Nivel completado: el bono pasa al puntaje de a poco, con un tic que sube de tono y un salto al final.
- Enemigos nuevos: esqueleto (reemplaza al caminante) y samurái, ver `DisenoV2.md` 5.3. Gráficos provisorios y reemplazables:
  `esqueleto.png`, `samurai.png` (hojas de cuadros), `cuchilla.png`.
- Pruebas nuevas: `notas_ninja`, `notas_caceria`, `enemigos_nuevos`.
- Caer de muy alto (`CONFIG.CAIDA_ALTA`, se apaga con `activa: false`): se mide la altura caída (190 px, 2/3 de pantalla).
  Al tocar el piso desde ahí, 400 ms sin control. Boulder (`CONFIG.BOULDER`): saltar en los últimos 100 ms → rueda 600 ms,
  intocable, golpeando lo que toca; entre 100 y 250 ms → aterriza sin castigo. Nivel 2: los enemigos que toca salen disparados
  y golpean a los otros; en la Cacería mueren al terminar. Ya no tiene "(X)". Prueba: `boulder`.
- Cada movimiento es un solo pergamino que sube un nivel; la carta dice "nivel 2" solo si todos los jugadores en juego ya lo tienen.

**Pendientes**
- Mariano: probar todo y calibrar. Los valores de los enemigos están en `datos/Bestiario.js`; el resto en `config.js`.
- Redibujar los gráficos provisorios del esqueleto, el samurái y la cuchilla.

---

## 2026-11-07 — Claude: pergaminos pendientes, mientras Mariano no estaba

- Funcionan cuatro de los que tenían "(X)": doble salto nivel 2 (plataforma fantasma, una pasarela temporal alineada a la grilla, de 3 tiles y 3 segundos),
  caída pesada nivel 2 (dos bolas celestes al tocar el piso, que solo dañan a los demonios y no dejan llama), dash nivel 2 (parry durante el dash),
  y minas y bombas especiales (a veces caen en lugar de una moneda, solo dañan a los jugadores, se rompen con proyectiles y siguen en la Cacería).
- Sigue con "(X)" el boulder y su nivel 2: falta definir "caer de muy alto".
- El botón Probar del editor abre la sala como sala cuando el nivel es de tipo "pergaminos" (`?debug&nivel=2&sala&mapa=...`).
- Gráficos nuevos y reemplazables: `plataforma-fantasma.png`, `mina.png`, `bomba-especial.png`. Banco de pruebas: 309 de 309.

**Pendientes**
- Mariano: probar la sala y estos pergaminos. Calibrar en `config.js` (`PLATAFORMA_*`, `BOLA_CELESTE_DURACION`, `PROB_MINA`, `PROB_BOMBA_ESPECIAL`, `ESPERA_BOMBA_ESPECIAL`).
- Definir el boulder.

---

## 2026-11-07 — Claude: etapa 7 (segunda parte), pergaminos y sala

- 7d: `datos/Pergaminos.js` (catálogo de efectos) y `reglas/Pergaminos.js` (build permanente, qué puede salir y armado de cartas).
  Reglas: "si ambos", "si alguno", máximo, peso que decae (vida extra), incompatibles (±1 segundo) y movimientos con nivel.
- 7e: sala de pergaminos (`sala-pergaminos`, editable): cuenta regresiva, 3 cartas, 10 segundos, el primero que toca se la lleva y queda quieto.
  Se juega con lo básico. Reemplaza a la pantalla de pactos, que se borró junto con `reglas/Pactos.js`. Se fueron las cajas de armas.
- 7f: el primer lote de efectos, con pruebas en `efectos_*.json`. Faltan los que piden sistemas nuevos (ver `DisenoV2.md` 7.4).
- Shuriken con 4 s de vida (antes 1,5), para que le alcance el tiempo de rebotar. Tile de piedra (100) en una fila nueva.
- Banco de pruebas: 291 de 291.

**Pendientes**
- Mariano: probar la sala y los pergaminos, y calibrar.
- La katana que empuja más fuerte se sacó: quedó en la lista por error (Mariano).
- Todos los pergaminos de la lista están en el catálogo; los que todavía no hacen nada muestran "(X)". Cada nivel de un movimiento es su propio pergamino.
- Las reglas se recalculan al armar cada sala, así que contemplan al J2 que entra por hotjoin y al que se queda sin vidas. En la sala no hay hotjoin.
- Arreglado: al pasar de nivel quedaba la referencia al cartel de hotjoin del nivel anterior. 295 de 295.
- Arreglado: tocar una carta no la agarraba (la conexión se armaba antes de que existieran las cartas; la prueba usaba un atajo). Ahora la prueba la toca de verdad.
- El ninja aparece en la celda de su spawn, también en la fila, y desde ahí cae. Los niveles con el spawn en la fila 0 se ven igual que antes. 296 de 296.
- Después: armas y saltos para calibrar, y los pergaminos que esperan sistemas (nivel 2, boulder, minas).

---

## 2026-11-07 — Mariano y Claude: lista de pergaminos y etapa 7 (primera parte)

- Mariano pasó la lista de pergaminos, con a quién afecta cada uno: `Docs/Pergaminos_borrador.md`. Las decisiones están en `DisenoV2.md` (7.0).
- Editor: herramientas Copiar bloque (C) y Estampar bloque (V). Copia las capas visibles y sus celdas vacías no borran al estampar.
- 7c, kit base: el ninja arranca con caminar, saltar, katana y parry. Dash, doble salto, salto de pared y caída pesada quedan para los pergaminos (`partida.habilidades`, con nivel).
- 7b, armas: cooldown y munición por nivel. Se recarga en cada nivel, la misma arma suma y otra la reemplaza. Rebotes propios: shuriken 0, bumerán 2, bomba 1.
- 7a, lo visual: lo intocable parpadea, los enemigos son intocables al entrar, brillo dorado en la Recolección, colores azul, rojo y negro, y monedas que se resquebrajan (rojas solo con el pergamino).
- Banco de pruebas: 255 de 255.

**Pendientes**
- Mariano: revisar si los niveles se pueden recorrer sin movimientos especiales, y probar el brillo y los colores.
- 7d y 7e: sistema de pergaminos y sala de pergaminos. Después, 7f: el primer lote de efectos.

---

## 2026-11-06 — Claude: etapa 8 de la v2, estados del ninja y controles

- La 7 espera la lista de pergaminos de Mariano, así que se hizo antes la 8.
- Antes de tocar nada se midió el movimiento (`movimiento.json`): no había pruebas de salto, doble salto, dash ni salto de pared. Las medidas dan igual después de reorganizar.
- `entrada/Control.js`: teclado y joystick de cada jugador en acciones. Las teclas están en `TECLAS` (`config.js`).
- `Ninja`: un solo estado por vez (`ESTADO`) y la protección en un solo lugar, medida en tiempo. Ya no depende de que termine un parpadeo.
- Cambios mínimos a propósito: morir o aturdirse durante un dash ya no deja al ninja un instante sin gravedad.
- El banco de pruebas usa `servidor.py`: el servidor simple de Python rechazaba conexiones y a veces un nivel no cargaba. Era el servidor de pruebas, no el juego.

**Pendientes**
- Mariano: probar el movimiento con teclado y joystick. Las pruebas usan solo teclado y no miden el coyote time.
- Saltar sobre ítems queda como mecánica del juego, a pedido de Mariano.
- La katana aleja los ítems del centro del ninja, y un ítem empujado es un proyectil hasta que frena. Modificadores `fuegoAmigo` y `dañoPropio` listos para los pergaminos.
- Mariano: lista revisada de pergaminos y de habilidades, para la etapa 7.

---

## 2026-11-06 — Claude: etapa 6 de la v2, trampa y fuego

- Trampa: bloque sólido. Golpea al ninja según la fase y enfurece a los enemigos, sin hacerlos vulnerables.
- Fuego (`mundo/Fuego.js`): bloque sólido que escupe bolas al azar por sus caras libres. La bola es un proyectil de los demonios, rebota, acepta parry y, al quedar quieta, deja una llama que se apaga sola. La llama golpea al ninja y enfurece a los enemigos.
- `MapTileSet.png` creció una fila: trampa en el 90 y fuego del 91 al 94. Los cuadros del fuego se detectan solos hasta el primer tile vacío. `llama.png` también anima todos sus cuadros. `bola-fuego.png` es un gráfico suelto.
- Nivel `n-peligros`, tipo `prueba`. Se abre con `?debug&nivel=3&mapa=n-peligros`.
- Arte provisorio, para reemplazar.

**Pendientes**
- Mariano: probar `n-peligros` y calibrar en `config.js` (`FUEGO_ESPERA_MIN`, `FUEGO_ESPERA_MAX`, `DURACION_LLAMA`).
- Mariano: lista revisada de pergaminos y de habilidades, para la etapa 7.

---

## 2026-11-06 — Mariano y Claude: fantasmas y gráficos en archivos

- El fantasma va siempre a toda velocidad y acelera sin tope: antes frenaba al acercarse y un ninja corriendo nunca era alcanzado. Valores en `config.js`.
- Un fantasma por jugador en pie: cada uno persigue al suyo y cualquiera mata a cualquiera. Al morir un jugador, por la causa que sea, desaparece su fantasma. Entran por el costado opuesto a los jugadores; con uno de cada lado, por arriba o por abajo, lo más lejos de su jugador.
- Si un disparo que ya iba por el aire gana la fase después de morir, se gana igual y la vida se pierde; si era la última de todos, termina la partida.
- El parpadeo tras un golpe o un pisotón no protege del fantasma, para que no se pueda explotar. Solo protege la caída al aparecer.
- Con el reloj en cero nadie reaparece hasta que el reloj vuelva a empezar. Si no queda nadie en pie, se repite: el nivel en la Recolección y con el jefe (sin los puntos ganados en él), la fase en la Cacería (con los puntos que había al empezarla, completando el cupo).
- Cacería: al acabarse el tiempo aparece el fantasma y ya no se pasa de nivel sin matar a todos.
- Los 23 gráficos generados por código pasaron a `public/assets/graficos/` y se borró `sistemas/Texturas.js`. Los beeps siguen en `Sonido`.

**Pendientes**
- Mariano: probar la dificultad del fantasma y reemplazar los gráficos que quiera.
- Mariano: lista revisada de pergaminos y de habilidades.
- Etapa 6: tiles de trampa y fuego.

---

## 2026-11-06 — Claude: etapa 5 de la v2, reglas y golpes en un solo lugar

- `reglas/Fases.js`: tabla de reglas por fase. `reglas/Resolvedor.js`: todo golpe pasa por `resolverGolpe`, con su bando y la protección del ninja.
- Un solo grupo de proyectiles, cada uno con `bando` y `duenio`. Los enemigos usan su vida real; todos tienen 1, así que siguen muriendo de un golpe.
- El juego se juega igual. La diferencia es interna: la vulnerabilidad la decide la fase y no el estar enfurecido.
- En `v2` la API de Traducila quedó apagada: los textos salen de `i18n.js` (idea de Mariano). `main` la sigue usando.
- Arreglada una prueba que fallaba al azar (la moneda que pierde valor): también fallaba sin estos cambios.
- Corregido en el wrap: el caminante no veía piso del otro lado del corte y quedaba yendo y viniendo oculto, sin dejar terminar la Cacería.
- Corregido: un archivo de nivel que no llegaba rompía el arranque. Ese error también está en `main`, y es muy poco probable que aparezca.
- Corregida la pérdida de talismanes, a pedido de Mariano: un golpe en la Recolección tira todos, que vuelven a caer, y borra las monedas, como dice el GDD. El juego perdía solo el último desde hace tiempo: en `main` sigue así.
- Rareza de la v1, para la etapa 8: tocar un ítem en el aire cuenta un instante como estar en el piso.

**Pendientes**
- Antes de pasar `v2` a `main`: decidir si los profes necesitan seguir viendo la API. Si es así, poner `TRADUCCIONES.activa` en `true`.
- Mariano: lista revisada de pergaminos y de habilidades.
- Etapa 6: tiles de trampa y fuego.

---

## 2026-11-06 — Claude: etapa 4 de la v2, wrap en un nivel de prueba

- `mundo/Mundo.js`: el wrap, en los dos ejes. Jugadores, ítems, cajas, enemigos y proyectiles cruzan; el ninja muerto no.
- Solo actúa en niveles con `"wrap": true` (el editor tiene el campo). El resto de los niveles se juega igual.
- Nivel `n-wrap`, tipo `prueba` (no entra en los niveles al azar), con huecos en los 4 lados. Se abre con `?debug&nivel=3&mapa=n-wrap`.
- Con wrap los proyectiles duran 4 s como máximo. Cambio al diseño: el corte vertical quedó una fila más abajo, para que no se vea.
- Sin agarre a paredes fuera de la pantalla, en todos los niveles (idea de Mariano). No hizo falta un tile nuevo.
- Bloques en la fila 1 traban a los enemigos que aparecen ahí: el techo va solo en la fila 0. Mariano saca los cuadrados que puse en `n-wrap`.
- Sin probar con wrap: jefes. Banco de pruebas: el escenario nuevo `wrap` cubre los 4 lados.

**Pendientes**
- Mariano: jugar `n-wrap` y decidir cómo se siente.
- Mariano: lista revisada de pergaminos y de habilidades.

---

## 2026-11-05 — Claude: el editor funciona online

- Mariano les pasó el link del editor a los profes. Online, Probar abre el nivel editado sin guardar: se lo pasa al juego por localStorage (`?debug&borrador`). En local sigue guardando en la carpeta.
- El README tiene el enlace al editor.
- Banco de pruebas: 144 de 144, con el escenario nuevo `editor_borrador`.

---

## 2026-11-05 — Mariano y Claude: la v2 pasa a main

- Mariano rediseñó el nivel `inicio` en el editor: el guardado en la carpeta real quedó confirmado.
- El banco de pruebas usa su propio servidor en el puerto 5599: Live Server recargaba la página al guardarse cada captura.
- Mariano jugó la `v2` con Live Server y dio el OK. `main` pasa a tener las etapas 1 a 3, sin wrap: se juega igual que la entrega, salvo por el nivel `inicio`.
- Para volver a la versión anterior está el tag `v1.02-entrega`.

**Pendientes**
- Mariano: lista revisada de pergaminos y de habilidades.
- Etapa 4: mundo de 34×20 con wrap, en un nivel de prueba, en la rama `v2`.

---

## 2026-11-05 — Claude: etapa 3 de la v2, editor de niveles

- `tools/editor/`: capas de fondo, skin, lógica y objetos sobre la grilla de 34×20; paleta con Tab, recientes y scroll propio;
  lápiz, rectángulo, borrar, cuentagotas, deshacer y rehacer; zoom y vista 1:1; propiedades del nivel; nuevo y duplicar; guardar y probar.
- Los tiles de trampa y fuego ya se pueden pintar. En el juego, el fuego es por ahora un bloque sólido y la trampa no hace nada, hasta la etapa 6.
- Abrir y volver a escribir los 13 niveles no cambia ni un byte. Sin los spawns de los dos jugadores el nivel no se guarda.
- El guardado se probó con una carpeta simulada: falta confirmarlo con la carpeta real en Chrome.

**Pendientes**
- Mariano: probar el editor y guardar un nivel en la carpeta real.
- Mariano: lista revisada de pergaminos y de habilidades.
- Etapa 4: mundo de 34×20 con wrap, en un nivel de prueba.

---

## 2026-11-05 — Claude: etapa 2 de la v2, niveles en archivos

- Los 13 mapas de `datos/Mapas.js` pasaron a `public/niveles/*.json`, con `indice.json`. Una comparación tile por tile con los mapas viejos dio igual en los 13.
- `mundo/Niveles.js` los carga y valida en `BootScene`; `mundo/CargadorNivel.js` arma el nivel. La skin es solo dibujo y la lógica crea bloques invisibles.
- Grilla de 34×20 ya en los archivos (`MUNDO` en `config.js`); las columnas ocultas están vacías hasta la etapa del wrap.
- `?debug&nivel=3&mapa=<id>` arranca un nivel puntual (lo va a usar el editor). `musica` y `tiempo` en `null` siguen la progresión de siempre.
- No cambia el comportamiento: 123 de 123 pruebas.

**Pendientes**
- Etapa 3: editor de niveles en `tools/editor/`.
- Mariano: lista revisada de pergaminos y de habilidades.

---

## 2026-11-05 — Claude: etapa 1 de la v2, orden y limpieza

- `scenes/` se repartió en `escenas/`, `entidades/`, `datos/`, `reglas/`, `mundo/`, `sistemas/` y `entrada/`.
- Un solo estilo de texto (`sistemas/Estilo.js`) en lugar de 26 copias.
- Valores de calibración sueltos a `config.js` y a la tabla `ARMAS` (tiempos, cupo, daño a jefes, velocidades y bomba).
- Catálogo de eventos en `datos/Eventos.js`. Botones del menú con `PAD`. Se sacaron `acorazado` y `lanzador.velocidad`, que nada usaba.
- No cambia el comportamiento: 118 de 118 pruebas después de cada paso, y capturas revisadas a ojo.

**Pendientes**
- Etapa 2: formato de nivel en JSON, cargador y conversión de los mapas actuales.
- Mariano: lista revisada de pergaminos y de habilidades.

---

## 2026-11-05 — Mariano y Claude: entrega con traducciones por API

- Las 80 frases quedaron cargadas en Traducila y verificadas contra `Docs/traducila_frases.tsv`.
- Probado en GitHub Pages: el inglés llega de la API y el español sale del juego.
- La versión entregada quedó congelada en la etiqueta `v1.02-entrega` (`main`). `v1.01-entrega` conserva la anterior.

**Pendientes**
- Retomar la etapa 1 del plan de la v2 en la rama `v2`. `main` no se toca sin acordarlo con Mariano.

---

## 2026-11-04 — Claude: traducciones por API (Traducila), pedido para la entrega

- Al arrancar, el juego pide el inglés a la API de Traducila (`TRADUCCIONES` en `config.js`); las claves son las frases en español.
- Si la API falla, usa la última copia guardada en localStorage; si no hay copia, los textos de `i18n.js`. Una frase que falte también cae al texto local.
- Las escenas no cambiaron: siguen usando `i18n.t('clave')`.
- `Docs/traducila_frases.tsv` tiene las 80 frases para cargar (se regenera con `node tools/traducciones/generar_frases.js`).

**Pendientes**
- Crear el proyecto en Traducila, cargar las frases y poner su id en `TRADUCCIONES.proyecto`. Después, mergear a `main` con el OK de Mariano.
## 2026-11-03 / 04 — Claude (sin supervisión): etapa 0, red de seguridad de pruebas

- `probar.js` verifica resultados (`verificar` + `espera`), espera condiciones (`hasta`), corre una carpeta entera,
  da un total ✔/✘ y termina con error si algo falla. Borra al terminar el perfil temporal de Edge que usa.
- `probar.ps1`: un solo comando desde PowerShell (levanta el servidor si hace falta y usa Node portable si no está instalado).
- Puerta de pruebas `window.prueba` (`scenes/PuertaPruebas.js`), solo con `?debug`: los escenarios no tocan variables internas.
- 17 escenarios y **109 verificaciones** sobre la v1.01: fases, golpes y vidas, combate, armas, enemigos, fantasma,
  los 4 jefes, cooperativo, hot-join, pausa, pergaminos, recorrido desde el título y que sin `?debug` no exista la puerta.
  Pasaron 5 corridas completas seguidas sin fallas.
- **No se cambió el comportamiento del juego** (solo se agregó la puerta, que no se instala sin `?debug`).

**Cosas que aparecieron y quedan para decidir (Mariano)**
- Al empezar un nivel, el ninja está protegido solo mientras cae: al tocar el piso ya se lo puede golpear.
  En el respawn, en cambio, sigue protegido 1,5 s más. El diseño de la v2 dice "al aparecer, intocable un rato" en los dos casos.
- En la v1 el fantasma quita una vida **también en la Recolección**. El diseño de la v2 dice "en la Recolección nadie muere":
  ¿el fantasma es la excepción o pasa a aturdir como el resto?
- El bumerán trae las monedas hasta el ninja, que las cobra solo (funciona bien; lo anoto porque en la v2 el bumerán cambia).

**Pendientes**
- Mariano: lista de pergaminos revisada, lista de habilidades y las dos decisiones de arriba.
- Siguiente: etapa 1 del plan (reordenar carpetas y limpieza), corriendo `probar.ps1` antes y después.

---

## 2026-11-02 / 03 — Mariano y Claude: análisis del proyecto y diseño de la v2

- Se analizó la arquitectura de la v1.01: está ordenada, pero `NinjaMonchoScene` concentra demasiado y las reglas por fase están desparramadas.
- La v1.01 quedó congelada en la etiqueta `v1.01-entrega`. La v2 se trabaja en la rama `v2`; `main` y Pages no se tocan mientras dura la evaluación.
- Diseño completo en `Docs/DisenoV2.md`: niveles en JSON con editor propio, mundo de 34×20 con wrap en los dos ejes,
  tiles de trampa y fuego, golpe y bando únicos, pergaminos permanentes con positivo y negativo, y rescate con llave y vórtice.

**Pendientes**
- Mariano: lista de pergaminos revisada y lista de habilidades desbloqueables.
- Empezar por la etapa 0 del plan (escenarios de prueba que fijen el comportamiento actual).

---

## 2026-10-27 — Claude: vidas por jugador, respawn y ajustes de armas y cooperativo

- Durante el cartel de "¡Sello roto!" los ninjas son invulnerables.
- Los ninjas ya no chocan entre sí; caer sobre la cabeza del compañero sigue siendo trampolín.
- Armas arrojadas de 16x16 (el dibujo provisorio ampliado al doble; el área de impacto es de 10x10). El shuriken cae un poco
  (`FISICA.caidaShuriken`).
- Vidas por jugador (`partida.vidas` es un arreglo; corazones del J2 en verde). Perder una vida ya no reinicia el nivel:
  el ninja sale despedido, atraviesa el escenario, cae fuera y reaparece arriba (`CONFIG.ESPERA_RESPAWN`, `INVUL_RESPAWN`).
  Vale para Cacería, jefe y fantasma; si es en Recolección también se le cae un talismán. El fantasma no se va al matar a alguien.
- Un jugador sin vidas queda afuera el resto de la partida; game over cuando no queda nadie.
- Nuevo escenario de prueba: `tools/navegador/escenarios/vidas_y_coop.json` (con `?debug&nivel=1&jugadores=2`).

**Pendientes**
- Sprites definitivos de las armas arrojadas (16x16).
- Calibrar la caída del shuriken y los tiempos de respawn jugando.

---

## 2026-10-27 — Claude: créditos actualizados

- Pantalla de créditos y README con los créditos definitivos: Música y SFX, Gráficos, Diseño y Programación.

---

## 2026-10-27 — Claude: arreglo de música superpuesta

- Al pasar de nivel seguía sonando el jingle de victoria (59 s) o de derrota (74 s) encima de la música nueva:
  se reproducían como efecto y nadie los cortaba. Ahora pasan por `Sonido.musica()` sin loop, así la música siguiente los reemplaza.

---

## 2026-10-27 — Claude: implementación del roadmap (fases 0 a 4)

**Hecho** (detalle en `Docs/Roadmap.md`)
- Bugs B1 a B6 resueltos (J2 con joystick al pasar de nivel, puntaje entre niveles, volumen, `Fall.ogg`, debug, animaciones).
- Salto más bajo y variable, alarma de tiempo, cartel de inicio, HUD con siluetas, pantalla Cómo jugar, pausa, récord guardado.
- Contenido del GDD: vidas, fantasma, katana, Cacería, 3 enemigos nuevos, 3 armas, cooperativo (trampolín, puntaje por jugador),
  Pergaminos de Pacto, 4 jefes, 10 niveles con mapa de aprendizaje y arena de jefes.
- Base técnica nueva: `config.js`, `BootScene`, `Partida.js`, `Sonido.js`, `Guardado.js`, `Texturas.js` (arte provisorio), Phaser local.
- Banco de pruebas en `tools/navegador/`. Probado sin errores de consola: menús, flujo completo de nivel, pergaminos (1 y 2 jugadores),
  fantasma, vidas, game over, pausa, armas y los 4 jefes.

**Decisiones tomadas** (revisables)
- Al recibir daño se pierde solo el último talismán (GDD). Configurable en `CONFIG.DAÑO_PIERDE`.
- En la pelea contra el jefe un golpe cuesta una vida sin reiniciar el combate.
- No se movieron archivos de carpeta para no generar conflictos con Mariano.

**Pendientes**
- Jugarlo y calibrar dificultad; probar con dos joysticks reales.
- Arte definitivo para lo provisorio (logo, armas, enemigos nuevos, jefes, fantasma).
- GitHub Pages (lo activa Mariano) y acordar el flujo de ramas.

---

## 2026-10-27 — Claude: análisis y roadmap

**Hecho**
- Se borraron los archivos vacíos `tipo` y `{`.
- Se analizó todo el código y se comparó con el GDD técnico. Resultado en `Docs/Roadmap.md` (fases 0 a 4).
- Bugs encontrados: J2 sin joystick al pasar de nivel (B1), puntaje que vuelve a 0 por nivel (B2), volumen de
  Opciones sin efecto (B3), `fall.ogg` con mayúsculas incorrectas (B4) y teclas de debug activas (B5).
- Salto medido: 110 px simple y 187 px con doble salto (11,6 tiles), cuando las plataformas están cada 64 px.

**Pendientes**
- Arrancar por la Fase 0 del roadmap.
- Decisiones de diseño a charlar con Mariano: ¿perder todos los talismanes o solo el último? ¿Fantasma al llegar a 0?

---

## 2026-10-27 — Claude: preparación del entorno

**Hecho**
- Se clonó el repo `marianotrod/NinjaMonchoPlus` (rama `main`, último commit `094cf86`).
- Entorno virtual `.venv` (Python 3.12, creado con `uv`) con markitdown, Pillow y mutagen (`tools/requirements.txt`).
- Se instaló GitHub CLI (`gh`). Ya estaban: git 2.55, Python 3.12, uv, ripgrep, node.
- Carpetas nuevas: `tools/` (scripts de soporte), `Docs/fuentes/` (documentos originales: docx, pdf…),
  `Docs/convertidos/` (salida de markitdown).
- Scripts: `tools/assets_info.py` (inventario de assets) y `tools/convertir_docs.py` (docs a Markdown).
- `CLAUDE.md` con el contexto del proyecto para ahorrar tokens en sesiones futuras.

**Pendientes / a charlar con Mariano**
- ~~Hay dos archivos vacíos commiteados por error en la raíz: `tipo` y `{`.~~ Borrados.
- El `README.md` sigue siendo el de la plantilla de Phaser.
- Definir el flujo de trabajo en git: una rama por funcionalidad y PR a `main`.
