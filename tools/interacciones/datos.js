// datos.js
// Mapa de interacciones de los pergaminos: qué sistema del juego toca cada uno y cómo se combinan entre sí.
// Está escrito a mano a partir del código: al agregar o cambiar un pergamino, actualizar acá (la página avisa si falta uno).
//   SISTEMAS: las partes del juego que los pergaminos pueden tocar
//   EFECTOS_MAPA[id]: toca (sistemas), como (qué hace, en una línea), cuenta (el registro lo anota cada vez que actúa)
//   COMBOS: { ids, tipo, texto }. tipo: potencia (se suman a favor), peligro (se suman en contra),
//           contrarresta (uno apaga al otro), cadena (uno dispara al otro y crece solo)
//   HUECOS: combinaciones que tendrían sentido y hoy no pasan (ideas para que los efectos se combinen más)

export const SISTEMAS = {
  armas: 'Tus armas',
  items: 'Ítems empujados',
  katana: 'Katana y parry',
  movimiento: 'Movimiento',
  enemigos: 'Demonios',
  furia: 'Furia',
  tirosEnemigos: 'Tiros enemigos',
  explosiones: 'Explosiones',
  trampas: 'Trampas',
  fuego: 'Fuego',
  monedas: 'Lo que cae del cielo',
  reloj: 'Reloj y fantasma',
  vida: 'Vidas y golpes',
  sala: 'Sala de pergaminos'
};

export const EFECTOS_MAPA = {
  // --- Positivos ---
  rebotes: { toca: ['armas', 'items'], cuenta: true,
    como: 'Tus tiros rebotan una vez más contra el escenario. Los ítems que empujás son letales un rebote más (y 1 s más).' },
  dobleSalto: { toca: ['movimiento', 'enemigos'],
    como: 'Segundo salto en el aire. Nivel 2: deja una pasarela temporal bajo los pies (los demonios también se paran en ella).' },
  dash: { toca: ['movimiento', 'katana'],
    como: 'Dash. Nivel 2: el dash lleva un katanazo (golpea y hace parry).' },
  caidaPesada: { toca: ['movimiento', 'enemigos'],
    como: 'Doble toque abajo en el aire: cae rápido. Al golpear el piso (no a un enemigo), una onda aturde a los demonios cercanos y lanza monedas y talismanes; más grande cuanto más larga la caída. Nivel 2: además suelta bolas de fuego tuyas (azules).' },
  wallJump: { toca: ['movimiento', 'vida'],
    como: 'Agarre y salto de pared. Nivel 2: intocable mientras salta de la pared (no para el fantasma).' },
  boulder: { toca: ['movimiento', 'enemigos'],
    como: 'Al caer de alto rodás. Nivel 2: los demonios que tocás salen disparados y golpean a otros.' },
  vidaExtra: { toca: ['vida'], como: '+1 vida.' },
  masTiempo: { toca: ['reloj'], como: '+3 s a la Recolección (tope +12 s).' },
  shuriken: { toca: ['armas', 'items'], como: 'Arma: tiro recto. Empuja monedas y talismanes.' },
  bumeran: { toca: ['armas', 'items'], como: 'Arma: va y vuelve (rebota una vez). Empuja monedas y talismanes.' },
  bomba: { toca: ['armas', 'explosiones', 'items'],
    como: 'Arma: se tira en arco (tocar o cargar) y explota al terminarse la mecha. Rebota en los demonios y los aturde (en los jugadores, con fuego amigo). Su explosión empuja ítems, que salen letales y tuyos.' },
  escudo: { toca: ['vida'], cuenta: true, como: 'Sobrevivís a un golpe que te mataba (no al fantasma).' },
  furiaTemporal: { toca: ['furia'], cuenta: true, como: 'La furia de los demonios se pasa sola después de un rato.' },
  iman: { toca: ['items'], como: 'Atrae los talismanes cercanos y lo que lanzan las explosiones enemigas (que daña). Tres niveles que se suman: más radio y más fuerza.' },
  fuegoAzul: { toca: ['armas', 'items', 'fuego', 'enemigos'], cuenta: true,
    como: 'Lo que tirás o empujás deja una llama azul en el primer toque con el piso: golpea a los demonios (a vos, solo con fuego amigo).' },
  anilloFuego: { toca: ['armas', 'monedas', 'enemigos', 'items', 'tirosEnemigos', 'reloj'], cuenta: true,
    como: 'Una vez por nivel puede caer el anillo de fuego en vez de una moneda. Arma temporal (3 tiros): llamas que giran alrededor de Moncho; aturden en la Recolección y matan en la Cacería, paran los tiros enemigos, empujan monedas y talismanes y frenan al fantasma una vez. Al gastarse o morir vuelve tu arma.' },
  municionGratis: { toca: ['armas'], cuenta: true, como: 'A veces un tiro no gasta munición.' },
  trampaPiedra: { toca: ['trampas'], cuenta: true, como: 'Las trampas que tocás se vuelven piedra en vez de golpearte.' },
  bombaAlMorir: { toca: ['explosiones', 'vida'], cuenta: true, como: 'Al morir soltás una bomba.' },
  saltoPisoton: { toca: ['movimiento'], como: 'El rebote alto (saltar justo al caer sobre algo) llega más alto.' },
  parryRecarga: { toca: ['katana', 'armas'], cuenta: true, como: 'Romper un tiro con la katana a veces da munición.' },
  katanaLarga: { toca: ['katana', 'items'], como: 'La katana llega más lejos hacia adelante.' },
  katanaAlta: { toca: ['katana', 'items'], como: 'La katana es un tile más alta.' },
  katanaAtrae: { toca: ['katana', 'movimiento'], como: 'Al golpear, Moncho se acerca solo a un demonio desde más lejos.' },
  parry360: { toca: ['katana', 'tirosEnemigos'], como: 'La katana rompe tiros alrededor de todo Moncho.' },
  parryDevuelve: { toca: ['katana', 'tirosEnemigos', 'armas'], cuenta: true,
    como: 'La katana devuelve los tiros enemigos, desviados y más rápidos: pasan a ser tuyos.' },
  proyectilesBuscan: { toca: ['armas', 'items', 'enemigos'],
    como: 'Todo lo tuyo que vuela se tuerce hacia el demonio más cercano adelante: tiros, ítems empujados, demonios lanzados y tiros devueltos.' },

  // --- Negativos ---
  rebotesEnemigos: { toca: ['tirosEnemigos'], cuenta: true, como: 'Los tiros enemigos rebotan contra el escenario.' },
  menosTiempo: { toca: ['reloj'], como: '-3 s a la Recolección (piso de 15 s).' },
  pisarEnfurece: { toca: ['furia'], cuenta: true, como: 'Pisar a un demonio sin matarlo lo enfurece.' },
  contagio: { toca: ['furia'], cuenta: true, como: 'Un demonio furioso contagia la furia a los que toca.' },
  primerEnemigoEscudo: { toca: ['enemigos'], cuenta: true, como: 'El primer demonio del nivel trae escudo.' },
  fuegoAmigo: { toca: ['armas', 'explosiones', 'vida'], cuenta: true,
    como: 'Tus tiros, explosiones e ítems empujados golpean a todos, también a vos y al compañero (en la Cacería matan).' },
  explosionesLanzan: { toca: ['explosiones', 'items', 'vida'], cuenta: true,
    como: 'Las explosiones de los demonios lanzan monedas y talismanes que te dañan.' },
  explotanAlMorir: { toca: ['furia', 'explosiones'], cuenta: true, como: 'Un demonio furioso suelta una bomba al morir: explota al terminarse la mecha, no al tocarla.' },
  minas: { toca: ['monedas', 'explosiones'], cuenta: true, como: 'A veces cae una mina en vez de una moneda (cae como ella). Explota al tocarla o con un tiro tuyo.' },
  bombasEspeciales: { toca: ['monedas', 'explosiones'], cuenta: true, como: 'A veces cae una bomba en vez de una moneda (cae como ella). Es un tiro de los demonios: rebota en quien toca y lo aturde, explota al terminarse la mecha; tus tiros la empujan y el parry la apaga.' },
  ocultarNegativos: { toca: ['sala'], como: 'En la sala, los negativos de las cartas no se leen.' },
  cadena: { toca: ['sala'], como: 'En la sala, una carta está encadenada un rato y no se puede tomar.' },
  positivosIlegibles: { toca: ['sala'], como: 'En la sala, los positivos se borran de a poco.' },
  proyectilDejaBola: { toca: ['tirosEnemigos', 'fuego'], cuenta: true,
    como: 'Los tiros enemigos dejan una llama naranja en el primer toque con el piso (paredes y techo no). Romperlo con la katana lo anula.' },
  trampasAlAzar: { toca: ['trampas'], cuenta: true, como: 'Al empezar cada nivel, bloques al azar se vuelven trampa (hasta 5).' },
  llamaBola: { toca: ['fuego'], cuenta: true, como: 'Las llamas que se apagan a veces escupen otra bola.' },
  trampaSeExtiende: { toca: ['trampas', 'furia'], cuenta: true,
    como: 'Tocar una trampa (vos o un demonio) contagia un bloque vecino. Cada trampa, una vez cada 5 s; la nueva también espera.' },
  bolaExtra: { toca: ['fuego'], cuenta: true, como: 'Los tiles de fuego a veces escupen dos bolas.' },
  fuegoPropaga: { toca: ['fuego'],
    como: 'El fuego escupe el doble de seguido, las llamas duran el doble y se duplican las chances de los otros pergaminos de fuego.' },
  fantasmaRapido: { toca: ['reloj'], como: 'Tu fantasma va al doble de velocidad.' },
  monedasRojas: { toca: ['monedas'], como: 'Las monedas se ponen rojas al perder valor.' }
};

export const COMBOS = [
  // --- Trampas ---
  { ids: ['trampasAlAzar', 'trampaSeExtiende'], tipo: 'cadena',
    texto: 'Las trampas al azar son semillas y la extensión las hace crecer. Con 1,5 s por trampa casi tapaba el nivel; ahora es 5 s y la recién contagiada también espera.' },
  { ids: ['trampaSeExtiende', 'trampaPiedra'], tipo: 'contrarresta',
    texto: 'Pisar una trampa la apaga antes de que se extienda. Pero los demonios que tocan trampas las siguen extendiendo.' },
  { ids: ['trampasAlAzar', 'trampaPiedra'], tipo: 'contrarresta', texto: 'Cada trampa al azar que pisás se vuelve piedra: el nivel se limpia a medida que lo recorrés.' },
  { ids: ['trampaSeExtiende', 'contagio'], tipo: 'cadena',
    texto: 'Un demonio que toca una trampa se enfurece y la extiende; con contagio, la furia se reparte entre los que se cruzan.' },

  // --- Furia ---
  { ids: ['contagio', 'explotanAlMorir'], tipo: 'peligro', texto: 'Con más furiosos hay más bombas al morir: matar en grupo se vuelve peligroso.' },
  { ids: ['contagio', 'explotanAlMorir', 'explosionesLanzan'], tipo: 'cadena',
    texto: 'Furia que se contagia → cada furioso que muere suelta una bomba → la bomba lanza monedas y talismanes que te dañan.' },
  { ids: ['pisarEnfurece', 'explotanAlMorir'], tipo: 'peligro', texto: 'Pisarlo lo enfurece y, furioso, al morir suelta una bomba.' },
  { ids: ['pisarEnfurece', 'saltoPisoton'], tipo: 'peligro', texto: 'El pisotón te da un rebote más alto, pero cada pisotón deja un furioso.' },
  { ids: ['furiaTemporal', 'contagio'], tipo: 'contrarresta', texto: 'La furia se contagia, pero se pasa sola: la ola dura poco.' },
  { ids: ['furiaTemporal', 'pisarEnfurece'], tipo: 'contrarresta', texto: 'Los que enfurecés pisando se calman solos al rato.' },
  { ids: ['furiaTemporal', 'explotanAlMorir'], tipo: 'contrarresta', texto: 'Esperando a que se calme, matarlo ya no suelta bomba.' },
  { ids: ['fuegoPropaga', 'contagio'], tipo: 'cadena', texto: 'Las llamas enfurecen a los demonios que las tocan; con más fuego y contagio, la furia corre sola.' },

  // --- Fuego ---
  { ids: ['fuegoPropaga', 'llamaBola'], tipo: 'cadena', texto: 'Las llamas duran el doble y se duplica la chance de que escupan; con propagación escupen varias bolas.' },
  { ids: ['fuegoPropaga', 'bolaExtra'], tipo: 'peligro', texto: 'Se duplica la chance de la bola extra y el fuego escupe el doble de seguido.' },
  { ids: ['llamaBola', 'bolaExtra'], tipo: 'cadena', texto: 'Bola → llama → bola: el fuego se alimenta a sí mismo.' },
  { ids: ['proyectilDejaBola', 'parryDevuelve'], tipo: 'contrarresta', texto: 'Devolverlo antes de que toque el piso: ya es tuyo y no deja fuego naranja.' },
  { ids: ['anilloFuego', 'parryDevuelve'], tipo: 'potencia', texto: 'El anillo para los tiros enemigos que toca: con el parry que devuelve, salen todos para afuera, tuyos.' },
  { ids: ['anilloFuego', 'fuegoAzul'], tipo: 'potencia', texto: 'Las monedas que empuja el anillo salen como tiros tuyos: dejan fuego azul al caer.' },
  { ids: ['anilloFuego', 'rebotes'], tipo: 'potencia', texto: 'Lo que empuja el anillo es letal más rebotes.' },
  { ids: ['anilloFuego', 'fuegoAmigo'], tipo: 'peligro', texto: 'Con fuego amigo, el anillo también golpea al compañero (sus llamas se ven magenta).' },
  { ids: ['fuegoAzul', 'parryDevuelve'], tipo: 'potencia', texto: 'El tiro devuelto es nuevo y tuyo: deja fuego azul al tocar el piso.' },
  { ids: ['fuegoAzul', 'llamaBola'], tipo: 'cadena', texto: 'Tus llamas azules escupen bolas azules, que al frenar dejan otra llama azul.' },
  { ids: ['fuegoAzul', 'fuegoPropaga'], tipo: 'potencia', texto: 'Tus llamas azules duran el doble (y escupen más, con las llamas que escupen fuego).' },
  { ids: ['fuegoAzul', 'bomba'], tipo: 'potencia', texto: 'La bomba deja fuego donde toca el piso, y las monedas que lanza su explosión también.' },
  { ids: ['fuegoAzul', 'katanaLarga'], tipo: 'potencia', texto: 'Cada moneda o talismán que empujás deja una llama azul donde cae.' },
  { ids: ['fuegoAzul', 'fuegoAmigo'], tipo: 'peligro', texto: 'Con fuego amigo, tu fuego también te quema a vos y al compañero: se ve magenta (daña a todos).' },

  // --- Rebotes y tiros ---
  { ids: ['rebotes', 'bomba'], tipo: 'potencia', texto: 'La explosión empuja monedas y talismanes: salen letales y con el rebote de más siguen siéndolo un rebote más.' },
  { ids: ['rebotes', 'proyectilesBuscan'], tipo: 'potencia', texto: 'Más rebotes = más tiempo en el aire para torcerse hacia un demonio.' },
  { ids: ['proyectilesBuscan', 'parryDevuelve'], tipo: 'potencia', texto: 'Los tiros que devolvés buscan demonios.' },
  { ids: ['proyectilesBuscan', 'boulder'], tipo: 'potencia', texto: 'Boulder nivel 2: los demonios que lanzás se tuercen hacia otros demonios.' },
  { ids: ['proyectilesBuscan', 'bomba'], tipo: 'potencia', texto: 'Los ítems que lanza tu explosión se tuercen hacia los demonios.' },
  { ids: ['parryDevuelve', 'rebotes'], tipo: 'potencia', texto: 'El tiro devuelto es un tiro nuevo y tuyo: rebota con tus rebotes de pergamino.' },
  { ids: ['parryDevuelve', 'rebotesEnemigos'], tipo: 'contrarresta', texto: 'Al devolverlo pierde los rebotes enemigos: pasa a tener los tuyos.' },
  { ids: ['parryDevuelve', 'parry360'], tipo: 'potencia', texto: 'Devolvés tiros que vienen de cualquier lado.' },
  { ids: ['parryRecarga', 'parry360'], tipo: 'potencia', texto: 'Más tiros parados = más chances de munición.' },
  { ids: ['parryRecarga', 'parryDevuelve'], tipo: 'potencia', texto: 'Devolver también cuenta para recargar.' },
  { ids: ['parryRecarga', 'rebotesEnemigos'], tipo: 'potencia', texto: 'Los tiros enemigos duran más en pantalla: más oportunidades de parry.' },
  { ids: ['katanaLarga', 'katanaAtrae'], tipo: 'potencia', texto: 'Se acerca desde más lejos y llega más lejos: la katana cubre mucho terreno.' },
  { ids: ['katanaAlta', 'katanaLarga'], tipo: 'potencia', texto: 'Un tajo más grande: también empuja más ítems a la vez.' },

  // --- Fuego amigo ---
  { ids: ['fuegoAmigo', 'rebotes'], tipo: 'peligro', texto: 'Tus tiros rebotan más y te pueden pegar a vos: más rebotes, más riesgo.' },
  { ids: ['fuegoAmigo', 'bombaAlMorir'], tipo: 'peligro', texto: 'En coop, tu bomba al morir puede matar al compañero.' },
  { ids: ['fuegoAmigo', 'parryDevuelve'], tipo: 'peligro', texto: 'Los tiros devueltos son tuyos: con fuego amigo te pueden golpear.' },
  { ids: ['fuegoAmigo', 'bomba'], tipo: 'peligro', texto: 'Tu propia explosión te golpea, y las monedas que empuja también. La bomba rebota en vos y en el compañero y los aturde; el parry la apaga.' },
  { ids: ['parryDevuelve', 'bomba'], tipo: 'potencia', texto: 'Una bomba que te dañaría (fuego amigo) devuelta con el parry es tuya, con la mecha reiniciada al 75 % de la anterior: se puede pelotear, hasta que queda por debajo del 10 % y explota.' },
  { ids: ['fuegoAmigo', 'katanaLarga'], tipo: 'peligro', texto: 'Las monedas y talismanes que empujás con la katana te pueden golpear de rebote (en la Cacería, matar).' },

  // --- Explosiones y cosas que caen ---
  { ids: ['minas', 'explosionesLanzan'], tipo: 'peligro', texto: 'Las minas que explotan lanzan las monedas cercanas contra vos.' },
  { ids: ['bombasEspeciales', 'parryDevuelve'], tipo: 'contrarresta', texto: 'La bomba que cae, parada con la katana, pasa a ser tuya con la mecha al 75 %: se la podés devolver a los demonios.' },
  { ids: ['explotanAlMorir', 'parryDevuelve'], tipo: 'contrarresta', texto: 'La bomba del furioso, parada con la katana, pasa a ser tuya.' },
  { ids: ['bombasEspeciales', 'explosionesLanzan'], tipo: 'peligro', texto: 'Las bombas que caen lanzan monedas y talismanes que dañan.' },
  { ids: ['minas', 'bombasEspeciales', 'monedasRojas'], tipo: 'peligro', texto: 'Cae menos de lo que sirve, y lo que sirve vale menos rápido.' },
  { ids: ['iman', 'explosionesLanzan'], tipo: 'peligro', texto: 'El imán atrae hacia vos las monedas y talismanes que lanzan las explosiones enemigas, que te dañan: más nivel, más riesgo.' },
  { ids: ['escudo', 'bombaAlMorir'], tipo: 'contrarresta', texto: 'Si el escudo te salva, no morís: no sale la bomba.' },

  // --- Movimiento ---
  { ids: ['wallJump', 'trampasAlAzar'], tipo: 'contrarresta', texto: 'Salto de pared nivel 2: intocable mientras salta, se pueden cruzar trampas.' },
  { ids: ['wallJump', 'bolaExtra'], tipo: 'contrarresta', texto: 'Salto de pared nivel 2: intocable mientras salta, se atraviesan bolas de fuego.' },

  // --- Tiempo y sala ---
  { ids: ['menosTiempo', 'fantasmaRapido'], tipo: 'peligro', texto: 'Menos Recolección y, cuando llega el fantasma, te alcanza antes.' },
  { ids: ['masTiempo', 'menosTiempo'], tipo: 'contrarresta', texto: 'Se compensan (nunca salen en la misma carta).' },
  { ids: ['ocultarNegativos', 'positivosIlegibles', 'cadena'], tipo: 'peligro', texto: 'La sala se vuelve a ciegas: no ves qué perdés, el positivo se borra y una carta está trabada.' }
];

export const HUECOS = [
  { ids: ['rebotes', 'bomba'], texto: 'La bomba ya rebota sin límite: "rebotan una vez más" no le cambia nada a la bomba en sí (sí a los ítems que empuja).' },
  { ids: ['trampaPiedra', 'trampaSeExtiende'], texto: 'La piedra solo sale cuando la pisás vos: los demonios siguen extendiendo trampas sin freno.' },
  { ids: ['explotanAlMorir', 'bombaAlMorir'], texto: 'Las dos son "bomba al morir" (demonio furioso / Moncho) y no se cruzan: ¿la bomba del furioso podría enfurecer o contagiar?' }
];
