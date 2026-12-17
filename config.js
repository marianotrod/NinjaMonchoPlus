// config.js
// Constantes de juego en un solo lugar para poder calibrar sin buscar números sueltos en el código.

const parametros = new URLSearchParams(window.location.search);

// Modo desarrollo: abrir el juego con ?debug en la URL.
// Activa las teclas de prueba (ENTER = colisiones, SUPR = sin enemigos, BACKSPACE = habilidades, AV PÁG = modo dios)
// y permite arrancar directo en un nivel: ?debug&nivel=5&jugadores=2&jefe=oni&mapa=n-valle
export const DEBUG = parametros.has('debug');

export const ARRANQUE_DEBUG = {
  nivel: DEBUG && parametros.get('nivel') ? parseInt(parametros.get('nivel'), 10) : null,
  jugadores: DEBUG && parametros.get('jugadores') ? parseInt(parametros.get('jugadores'), 10) : 1,
  jefe: DEBUG ? parametros.get('jefe') : null,  // ogro | oni | espectro (solo en niveles de jefe intermedio)
  mapa: DEBUG ? parametros.get('mapa') : null,  // id de un nivel de public/niveles (para probarlo)
  borrador: DEBUG && parametros.has('borrador'), // usa el nivel que mandó el editor online (ver mundo/Niveles.js)
  sala: DEBUG && parametros.has('sala'),         // arranca en la sala de pergaminos; con &mapa= usa esa sala
  enemigos: DEBUG ? leerEnemigosDePrueba(parametros.get('enemigos')) : null,  // lo elige el editor al probar (ver abajo)
  fase: DEBUG ? parametros.get('fase') : null,   // caceria: el nivel común arranca directo en la Cacería (para probar mapas)
  gimnasio: DEBUG && parametros.has('gimnasio'),   // Gimnasio: sin reloj ni fin de nivel, para probar y calibrar (sistemas/Gimnasio.js)
  sinTiempo: DEBUG && parametros.has('sinTiempo'), // el reloj no baja (salvo en la sala de pergaminos): para probar mapas
  // pergaminos=parryDevuelve,katanaLarga: los dos jugadores arrancan con esos efectos (ids de datos/Pergaminos.js)
  pergaminos: DEBUG && parametros.get('pergaminos') ? parametros.get('pergaminos').split(',').filter(Boolean) : []
};

// ?debug&enemigos=... (el botón Probar del editor):
//   ninguno                  → no aparece ninguno
//   nivel:7                  → aparecen como en el nivel 7 (cuáles, cuántos a la vez y el cupo de la Cacería)
//   esqueleto:2,samurai:1    → solo esos, en esas cantidades (en la Recolección a la vez; en la Cacería, el cupo)
function leerEnemigosDePrueba(texto) {
  if (!texto) return null;
  if (texto === 'ninguno') return { modo: 'ninguno' };
  const [modo, valor] = texto.split(':');
  if (modo === 'nivel') return { modo: 'nivel', nivel: Math.max(1, parseInt(valor, 10) || 1) };
  const lista = Object.fromEntries(texto.split(',').map(par => par.split(':')).map(([clave, n]) => [clave, Math.max(0, parseInt(n, 10) || 0)]));
  return { modo: 'lista', lista };
}

// Traducciones por API (Traducila: https://traducila.vercel.app). Sin proyecto cargado, o si la API falla,
// el juego usa la última copia guardada o los textos de i18n.js. Con ?debug se puede cambiar: ?debug&api=...&proyecto=...
// La API de Traducila fue un pedido para la entrega: ahora los textos salen de i18n.js. Para volver a usarla, activa: true.
// Con ?debug&api=... se prende igual, para que el banco de pruebas siga cubriendo ese código.
export const TRADUCCIONES = {
  activa: DEBUG && parametros.has('api'),
  api: (DEBUG && parametros.get('api')) || 'https://traducila.vercel.app',
  proyecto: (DEBUG && parametros.get('proyecto')) || '3ed44ceb-d294-4cfb-9cfa-6a5509745628',
  espera: 3000                 // Tiempo máximo para arrancar sin respuesta de la API (ms)
};

// Grilla de los niveles: 34×20 tiles, con la pantalla de 32×18 al centro abajo (2 filas ocultas arriba y 1 columna a cada lado).
export const BANDO = { JUGADORES: 'jugadores', DEMONIOS: 'demonios' };

// Color de lo que golpea: azul daña a los enemigos, rojo a los jugadores y negro a todos (con fuego amigo)
// INMORTAL: el contorno de lo que no puede morir (provisorio: verde esmeralda tirando al amarillo; quizá azul)
export const COLORES = { JUGADORES: 0x60a5fa, DEMONIOS: 0xf87171, TODOS: 0x4b5563, INMORTAL: 0x2ee87a };
// Contorno de un enemigo ya dañado, según la vida que le queda (con 4 o más, sin contorno; 0 o menos: muerto en el
// juggle). Provisorios, hasta que Mariano pase los suyos
export const COLORES_VIDA = { 0: 0x4b5563, 1: 0xef4444, 2: 0xf97316, 3: 0xfacc15 };
// Aura y estela de todo lo que vuela y daña, y el dibujo del fuego: del color de a quién daña (mundo/Peligros.js).
// Naranja a los jugadores, azul a los demonios, magenta a todos (lo tuyo con fuego amigo o daño propio)
// SIN_PARRY: el contorno de lo que la katana no puede parar (proyectil.sinParry); todo lo demás se para
export const COLORES_PELIGRO = { A_JUGADORES: 0xff8c1a, A_DEMONIOS: 0x00b3ff, A_TODOS: 0xff3df0, SIN_PARRY: 0xb6ff00 };

export const MUNDO = {
  columnas: 34, filas: 20, columnasOcultas: 1, filasOcultas: 2, tile: 16,
  caidaMaxima: 600,    // Tope de velocidad al caer por un hueco y volver a entrar por arriba (px/s)
  vidaProyectil: 4000  // Con wrap los proyectiles no salen nunca de la pantalla: duran esto como máximo (ms)
};

// Orden de dibujo, de atrás hacia adelante: tiles (CargadorNivel: -3 a -1) → ítems (0) → Moncho → enemigos y jefe → todo
// lo que daña → efectos, textos y fantasma (70 y más). Moncho queda detrás de enemigos y peligros; lo demás, detrás de Moncho.
// CARTA: las cartas de la sala de pergaminos (la carta, +1 el texto, +2 los íconos, +3 la cadena): detrás de Moncho
export const PROFUNDIDAD = { CARTA: 6, NINJA: 10, ENEMIGOS: 30, JEFE: 32, RASTRO_PELIGRO: 33, PELIGROS: 34 };

// Tipos de la capa "logica" de los niveles
export const LOGICA = { VACIO: 0, SOLIDO: 1, PASARELA: 2, TRAMPA: 3, FUEGO: 4 };

// Tiles con significado propio en MapTileSet.png: están en la fila de especiales, al final de la hoja, para que reacomodar
// el resto no los mueva. RELLENO es un color liso (magenta) para lo que falta pintar. El fuego se anima en CUADROS_FUEGO
// cuadros seguidos desde FUEGO.
export const TILES = { RELLENO: 1504, TRAMPA: 1505, PIEDRA: 1506, FUEGO: 1507, CUADROS_FUEGO: 4 };

export const CONFIG = {
  VIDAS_INICIALES: 3,          // Por jugador: las vidas no se comparten
  FANTASMA_VELOCIDAD: 45,       // Velocidad con la que aparece el fantasma (px/s). No tiene tope
  FANTASMA_ACELERACION: 6,      // Cuánto más rápido va por cada segundo que pasa (px/s por segundo)
  FUEGO_ESPERA_MIN: 3000,       // Tiempo entre bolas de un tile de fuego: al azar entre estos dos valores (ms)
  FUEGO_ESPERA_MAX: 7000,
  DURACION_LLAMA: 5000,         // Lo que dura encendida la llama que deja una bola al quedar quieta (ms)
  // Pergamino negativo "el fuego se propaga mejor": los tiles de fuego escupen 'frecuencia' veces más seguido (y pueden
  // tener esa cantidad de bolas a la vez), las llamas duran 'vida' veces más y se multiplican las chances de los otros
  // pergaminos de fuego (más bolas, las llamas escupen fuego)
  FUEGO_PROPAGA: { frecuencia: 2, vida: 2 },
  // Variedad de las bolas de los tiles de fuego (las que salen hacia arriba o de costado). Algunas salen más altas
  // (la subida por un valor al azar entre los de 'alta') y algunas más abiertas (lo de costado por uno de 'abierta')
  VARIEDAD_BOLAS: { probAlta: 0.25, alta: [1.15, 1.45], probAbierta: 0.25, abierta: [1.3, 1.8] },
  FANTASMA_PISADO: 800,         // Pisado, el fantasma se frena y no daña durante esto (ms); después se enoja
  FANTASMA_ENOJO: 1.3,          // Enojado va esto más rápido y acelera esto más; ya no se lo puede pisar
  ENTRADA_ENEMIGO: 1200,        // Un enemigo es intocable mientras entra a la pantalla y esto más (ms)
  // Parpadeo de lo intocable (Moncho protegido, un enemigo que recién entra): 'duracion' ms visible y otro tanto casi
  // transparente ('alfaEnemigo'; el de Moncho depende de la protección). duro: prende y apaga de golpe (false: fundido).
  // Antes: 100 ms con fundido, que se notaba poco
  PARPADEO: { duracion: 180, alfaEnemigo: 0.35, duro: true },  // alfaEnemigo era 0.15: se veían muy fantasmales
  // Un demonio que se despierta del aturdimiento parpadea los últimos 'aviso' ms ('cada' ms prende y apaga, 'alfa' el
  // apagado). Si al despertarse está tocando a Moncho, no lo daña: lo empuja (x hacia afuera, y para arriba, durante 'duracion' ms) y por 'inmune' ms no
  // lo daña al tocarlo
  // saltitos: los que caminan, durante el aviso y apoyados, dan saltitos de 'alto' px cada vez que tocan el piso (0: no)
  // El enemigo que fue proyectil (malabar completo, boulder) se desintegra al terminar (Enemigo.desintegrar): mientras no
  // tenga su animación 'desintegrar', se parte en pedazos de 'lado' px de su dibujo que se alejan hasta 'distancia' px
  // en 'duracion' ms y se desvanecen
  DESINTEGRAR: { lado: 4, distancia: 14, duracion: 450 },
  DESPERTAR: { aviso: 500, cada: 80, alfa: 0.3, empuje: { x: 160, y: -180, duracion: 200 }, inmune: 300, saltitos: { alto: 3 } },
  // Lo que Moncho pisó no lo daña mientras sigan tocándose después del pisotón (hasta 'maximo' ms): así un jefe o un
  // demonio que sube no lo mata justo cuando se termina el parpadeo del pisotón
  PISADO_SIN_DAÑO: { maximo: 1500 },
  // Cuando falta un solo talismán (sistemas/UltimoTalisman.js): los de esa forma en el mapa tienen un halo que late
  // ('latidos' por segundo, 'escala' del tamaño, 'alfa' máximo) y sueltan chispas cada 'chispas' ms (0: sin chispas);
  // hud: el casillero vacío de esa forma parpadea arriba
  // Pisotón generoso (idea de Mariano): cayendo, lo pisa siempre que alguna parte de Moncho esté más arriba que la
  // cabeza del enemigo, aunque lo toque de costado (los personajes son casi del mismo tamaño). 'margen': px de más que
  // tiene que sobresalir (0 = apenas). activo: false vuelve a la regla de antes (pies hasta 8 px debajo de la cabeza,
  // o arriba en el cuadro anterior)
  PISOTON_GENEROSO: { activo: true, margen: 0 },
  // Pase entre niveles (sistemas/TransicionNivel.js): el nivel donde estabas baja y el nuevo entra desde arriba, pegados.
  // duracion en ms; curva: el ease de Phaser. Vale al ir a la sala de pergaminos y al volver de ella (no al recomenzar)
  TRANSICION_NIVEL: { activa: true, duracion: 900, curva: 'Sine.InOut' },
  // Registro de la partida (sistemas/Registro.js), para revisar algo raro: los eventos de toda la sesión y cada cuadro
  // de cada jugador de los últimos 'segundos'. Con la tecla (o "Guardar registro" en la pausa) se descarga un .json;
  // también solo al perder una vida o en el game over. Solo para probar: apagarlo (activo: false) en la versión final.
  REGISTRO: { activo: true, segundos: 90, tecla: 'F8', alPerderVida: true, alGameOver: true, alFallar: true },
  // Aviso antes de que un enemigo dispare o cargue (sistemas/AvisoDisparo.js): '!' sobre la cabeza, la silueta que
  // destella (cambia cada 'cada' ms) y un sonido. anticipo: ms que se queda quieto avisando antes de su animación de
  // tiro (el esqueleto, el arquero, el lanzador); el jefe avisa durante la espera antes de su ráfaga
  AVISO_DISPARO: { activo: true, anticipo: 350, signo: true, destello: true, sonido: true, colorSigno: '#FDE047', cada: 70 },
  ULTIMO_TALISMAN: { activo: true, color: 0xfde047, halo: { escala: 1.6, alfa: 0.8, latidos: 2 }, chispas: 900, hud: true },
  // El color de cada jugador (el de su Moncho): J1 rojo, J2 verde. Por ejemplo, el J1/J2 sobre la carta que agarró en la sala
  COLOR_JUGADOR: ['#EF4444', '#4ADE80'],
  TOPE_MONEDAS_CACERIA: 12,     // En la Cacería siguen cayendo monedas hasta este tope (sirven para pisar y llegar alto)
  INTERVALO_MONEDAS_CACERIA: 3000, // Cada cuánto cae una si hay menos que el tope (ms)
  // Un enemigo que camina parado donde no tiene lugar para caminar (un tile suelto) se queda quieto y gira cada tanto (ms, al azar entre los dos)
  GIRO_SIN_LUGAR: [1500, 3500],
  // Pergaminos
  DURACION_FURIA: 6000,         // Con "la furia se pasa": lo que dura enfurecido un demonio (ms)
  // Imán de talismanes: tres niveles que se suman (uno por pergamino). radio: distancia a la que atrae (px);
  // fuerza: aceleración hacia el ninja (px/s²)
  IMAN: [{ radio: 40, fuerza: 250 }, { radio: 56, fuerza: 375 }, { radio: 72, fuerza: 500 }],
  PROB_MUNICION_GRATIS: 0.2,
  // Parry que devuelve (roadmap 5.12): con true lo tienen todos, sin pergamino. velocidad: cuánto más rápido vuelve
  // (1: a la misma velocidad; el parry no le agrega). minima: px/s, por si llegaba casi quieto (0: sin mínimo)
  PARRY_DEVUELVE: { siempre: false, velocidad: 1, minima: 0 },
  // Pergamino proyectilesBuscan: todo lo tuyo que vuela (tiros, devueltos, ítems empujados, demonios lanzados) se
  // tuerce de a poco hacia el demonio más cercano que tenga adelante
  // (radio en px, giro: grados por segundo como máximo, cono: grados a cada lado de hacia donde va)
  PROYECTILES_BUSCAN: { radio: 120, giro: 35, cono: 45 },
  PROB_PARRY_RECARGA: 0.2,
  PROB_LLAMA_BOLA: 0.3,         // Una llama que se apaga escupe otra bola
  PROB_BOLA_EXTRA: 0.2,
  ESPERA_EXTENSION_TRAMPA: 5000, // Una trampa se extiende como mucho una vez cada este tiempo (ms); la nueva también espera
  PLATAFORMA_ANCHO: 3,          // Doble salto nivel 2: tiles de la plataforma fantasma
  PLATAFORMA_DURACION: 3000,    // Lo que dura la plataforma fantasma (ms); el último segundo titila
  BOLA_CELESTE_DURACION: 2500,  // Caída pesada nivel 2: lo que vive cada bola celeste (ms)
  // Todo lo que cae en vez de una moneda (moneda, mina, bomba especial, anillo) cae igual: desde arriba en una x al azar,
  // con este rebote y un empujón de costado (px/s, hacia un lado al azar). Donde queda, queda
  CAIDA_COMO_MONEDA: { rebote: 0.75, empuje: [25, 80] },
  PROB_MINA: 0.1,               // Con el pergamino: probabilidad de que caiga una mina en vez de una moneda
  PROB_BOMBA_ESPECIAL: 0.1,     // Con el pergamino: lo mismo con la bomba especial
  ESPERA_BOMBA_ESPECIAL: 4000,  // La bomba especial explota sola después de esto (ms)
  // Anillo de fuego (entidades/AnilloFuego.js, pergamino anilloFuego; ficha en Docs/Diseno/arma_anillo_de_fuego.md):
  // arma temporal que cae en vez de una moneda ('prob' por moneda, una sola vez por nivel). 'municion' tiros; cada uno
  // abre llamas alrededor de Moncho hasta 'radio' px en 'abre' ms, giran 'vueltas' veces y se apagan a los 'duracion' ms.
  // Lo que tocan: demonios (aturde en la Recolección, mata en la Cacería), jefe, fantasma (una vez), tiros enemigos
  // (parry) y monedas y talismanes (salen empujados). 'llamas': cuántas se dibujan (provisorio, hasta el gráfico)
  // Anillo de fuego (entidades/AnilloFuego.js). Al agarrarlo, 'carga': las llamas arrancan a carga.radio px, dan una vuelta
  // y se juntan sobre Moncho en carga.duracion ms (arrancan lento y se aceleran, como chupadas). Cada tiro: salen de Moncho
  // disparadas, dan una vuelta y frenan al abrirse hasta 'radio' px en 'duracion' ms, quemando todo lo que queda adentro.
  // El color de las llamas sale de a quién daña (mundo/Peligros.js). sonido del tiro: sonidos/anillo_tiro.wav
  // (29_ruido_medio) una vez por cada velocidad (1: normal; más rápido es más agudo, menos es más grave). Cada una empieza
  // cuando a la anterior le falta 'solape' (0.3: el último 30%) para terminar: un poco superpuestas. rapidez multiplica
  // todas las velocidades (más corto y más agudo, con la misma forma). sonidoCarga: al agarrarlo (sonidos/anillo_carga.wav,
  // 38_ruido_largo_con_pitido_final)
  ANILLO_FUEGO: { prob: 0.05, municion: 3, radio: 56, duracion: 400, llamas: 4, cooldown: 500,
    carga: { radio: 72, duracion: 500 }, sonido: { velocidades: [1.5, 1.3, 1.15], rapidez: 1.2, solape: 0.5, volumen: 0.5 },
    sonidoCarga: { velocidad: 0.9, volumen: 0.5 } },
  ESPERA_BOMBA_FURIOSO: 1800,   // Pergamino negativo: la bomba que suelta un furioso al morir explota después de esto (ms)
  ESPERA_RESPAWN: 2000,         // Tras caer fuera de la pantalla, el ninja reaparece arriba después de esto (ms)
  INVUL_RESPAWN: 2500,          // Invulnerabilidad al reaparecer, desde que toca el piso (ms)
  INVUL_INICIO: 1500,           // Lo mismo al aparecer al empezar el nivel (ms)
  TOTAL_NIVELES: 10,
  NIVELES_POR_BLOQUE: 5,        // Cada 5 niveles hay jefe: el 5 es intermedio y el 10 es el final
  NIVELES_FIJOS: { 1: 'inicio', 2: 'aprendizaje' }, // Número de nivel → id; el resto sale del pool
  // Qué tiers de mapa pueden salir en cada nivel (el tier va en el JSON del mapa: 1 fácil, 3 difícil).
  // Un nivel que no está acá acepta cualquiera. Si no queda ningún mapa de esos tiers, sale cualquiera.
  TIERS_POR_NIVEL: { 3: [1], 4: [1, 2], 6: [2], 7: [2, 3], 8: [3], 9: [3] },

  TIEMPO_RECOLECCION: 60,
  TIEMPO_MINIMO: 15,            // Piso del tiempo de un nivel aunque los pergaminos lo recorten
  DURACION_SALA: 10,            // Segundos de la sala de pergaminos
  CUENTA_SALA: 600,             // Lo que dura cada número de la cuenta regresiva de la sala (ms)
  SALA_OCULTA: 3000,            // Pergaminos negativos de la sala: tiempo con textos ocultos (ms)
  SALA_CADENA: 5000,            // Tiempo que una carta queda encadenada (ms)
  SALA_REVELAR: 2500,           // Al terminar la sala, lo que quedan a la vista las cartas elegidas, con el nivel oscurecido (ms)
  // Íconos grabados en las paredes de la sala (J1 a la izquierda, J2 a la derecha): por columna, desde esta altura (px)
  GRABADOS: { filas: 14, desdeY: 40 },
  NIVEL_SALA: 'sala-pergaminos',  TIEMPO_CACERIA: 30,
  TIEMPO_JEFE: 99,
  ALARMA_TIEMPO: 10,            // Desde acá el reloj se pone rojo y suena el tic
  ALARMA_URGENTE: 5,

  DURACION_INTRO: 2400,         // Cartel de inicio de nivel (ms)
  DURACION_SELLO: 1200,         // Cartel de "¡Sello roto!" (con el objetivo de la Cacería y el bono) antes de la Cacería (ms), con el juego quieto
  DURACION_CARTEL_FANTASMA: 1200, // Cartel del fantasma al acabarse el tiempo (ms)
  // Al cambiar de fase el juego frena hasta quedar quieto, sale el cartel (y se va rápido por arriba) y recién
  // después recupera la velocidad (sistemas/PausaDeFase.js). Con activa: false, los carteles salen con el juego andando.
  // Mientras dura, los jugadores no actúan: lo que aprieten se guarda y sale apenas vuelve la velocidad normal.
  PAUSA_FASE: { activa: true, frenado: 450, cartel: 1000, salida: 220, arranque: 450 },
  // Fondo propio de algunas fases (mundo/Fondo.js): PNG de public/assets/fondos/. El jefe y la sala tienen el suyo; las demás
  // usan el del mapa (la Cacería y el fantasma lo transforman con un ambiente, abajo). transicion: el fundido (ms, tiempo real).
  FONDOS_FASE: { activa: true, transicion: 700, archivos: { jefe: 'jefe', sala: 'sala' } },
  // Ambientes por fase sobre el fondo del mapa (mundo/Ambiente.js): solo el fondo, no plataformas ni personajes.
  // tinte: color en MULTIPLY (oscurece y tiñe); brillo: color en ADD (empuja el color, para que un fondo oscuro igual cambie);
  // niebla: capas que bajan y se mueven de costado. Un mapa los cambia o apaga con "ambientes" en su JSON.
  AMBIENTES: {
    activa: true,
    transicion: 900,
    caceria: { tinte: { color: 0xff3a2a, alfa: 0.8 }, brillo: { color: 0xa01800, alfa: 0.4 } },
    fantasma: { tinte: { color: 0x8a96b8, alfa: 0.45 }, niebla: { alfa: 0.6, capas: 3, velocidad: 10, altura: 0.6 } },
    // Variantes que un mapa puede elegir en el editor ("ambientes" en su JSON: el nombre de una variante, o null para apagarlo).
    // Cada una cambia solo lo que dice; el resto queda como el ambiente de arriba.
    variantes: {
      caceria: {
        suave: { tinte: { color: 0xff6a5a, alfa: 0.45 }, brillo: { color: 0x801000, alfa: 0.2 } },
        fuerte: { tinte: { color: 0xff2a1a, alfa: 0.9 }, brillo: { color: 0xb01800, alfa: 0.5 } },
        violeta: { tinte: { color: 0xb04ad0, alfa: 0.75 }, brillo: { color: 0x500a70, alfa: 0.35 } }
      },
      fantasma: {
        'sin niebla': { niebla: null },
        'niebla densa': { niebla: { alfa: 0.85, capas: 4, velocidad: 8, altura: 0.75 } }
      }
    }
  },
  // Golpe final: al completar el nivel la cámara se acerca a la última baja con un destello y el panel sale un momento
  // después. zoom: 1 lo apaga (el panel igual espera esperaPanel ms); que sea entero (2, 3) para que los píxeles no se
  // rompan. duracion: 0 salta directo (pixel perfect todo el tiempo); más, se acerca de a poco (los cuadros del medio
  // tienen zoom fraccionario). salida: al pasar de nivel, lo que tarda en volver a 1 antes del pase (ms).
  GOLPE_FINAL: { zoom: 2, duracion: 0, esperaPanel: 600, salida: 300 },
  // Bomba de humo (sistemas/BombaHumo.js): Moncho aparece con humo si su spawn está en la zona visible y desaparece con
  // humo al terminar el nivel. fps: velocidad de la animación (19 cuadros); cuadro: en cuál aparece o desaparece
  // (el 8 es el más tapado); cuadroAire: lo mismo con el humo sin base, cuando no hay piso cerca (14 cuadros, el 3 y 4 son
  // los más tapados). activa: false, como antes (cae desde el spawn y el nivel cambia sin humo)
  BOMBA_HUMO: { activa: true, fps: 20, cuadro: 8, cuadroAire: 3 },
  APARICION_JEFE: 1000,         // El jefe aparece a este tiempo de empezada la intro (ms)

  BONO_POR_SEGUNDO: 100,
  PUNTOS_BAJA: 100,
  BONO_JEFE: 5000,
  VALOR_MONEDA: 100,            // Lo que vale una moneda sin rebotar. Se cobra al final del nivel, por el combo máximo
  // Combo de monedas (reglas/Combo.js): ms que hay para agarrar la siguiente; si te matan con el reloj en cero, se anula
  COMBO: { ventana: 1500, anularConFantasma: true },
  CAIDA_VALOR_MONEDA: 0.8,      // En cada rebote la moneda vale esto respecto de lo que valía

  TOPE_ENEMIGOS_BASE: 3,
  TOPE_ENEMIGOS_MAX: 5,
  TOPE_ENEMIGOS_PRUEBA: 12,     // Lo más que se puede pedir desde el editor al probar un mapa (todos juntos)
  CUPO_CACERIA_BASE: 3,         // Demonios a cazar: base + nivel / 2, hasta el máximo
  CUPO_CACERIA_MAX: 6,
  INTERVALO_CACERIA: 500,
  INTERVALO_TALISMANES: 150,
  INTERVALO_DEMONIOS: 2000,

  // Caer de muy alto: se mide la altura caída (sigue sumando si se cae por un hueco y se vuelve a entrar por arriba).
  // Al tocar el piso desde esa altura: apretar saltar justo al tocarlo (ventanaAntes ms antes o ventanaDespues ms después)
  // aterriza bien, sin perder tiempo; con el boulder y el tiempo más justo (ventanaBoulder), rueda. Sin apretar, un
  // aterrizaje rápido (aterrizajeRapido ms sin control). Si apretó antes de la ventana (guardó el salto esperando rebotar
  // sobre algo y no había nada), castigo: de castigoMin a castigoMax ms, más cuanto más temprano apretó (hasta salto
  // guardado: bufferMaximo). En la caída peligrosa, con el piso o algo cerca, saltar guarda el salto y no gasta el doble salto.
  // Para sacar la mecánica entera: activa: false (el boulder deja de tener cuándo activarse).
  CAIDA_ALTA: {
    activa: true,
    altura: 190,                // 2/3 de la pantalla (px)
    ventanaAntes: 120,
    ventanaDespues: 120,
    ventanaBoulder: 100,        // Dentro de la ventana, a esta distancia del contacto (antes o después) rueda
    aterrizajeRapido: 150,
    bufferMaximo: 500,
    castigoMin: 250,
    castigoMax: 600,
    polvo: true,                // Al aterrizar bien, un poco de polvo en los pies (y el sonido snd-aterrizaje-bien)
    // Aviso al empezar la caída peligrosa (cuando empieza el pataleo): un tono que sube. desde/hasta en Hz, duracion en s
    sonido: { activo: true, desde: 300, hasta: 900, duracion: 0.15, volumen: 0.1 }
  },
  // Rescate: un jugador sin vidas se puede rescatar en el nivel siguiente (ver mundo/Rescate.js)
  RESCATE: {
    activo: true,
    espera: 1000,               // Después de que el vivo toca el piso, caen la llave y la jaula (ms)
    vidas: 1,                   // Con cuántas vidas vuelve el rescatado
    soltarConGolpe: true,       // Quien lleva la llave la suelta al recibir un golpe
    arrojar: { x: 220, y: -180 }, // Con la llave en la mano, atacar o disparar la arroja así
    conFantasma: false          // Con el reloj en cero (fantasma) la jaula no se abre: nadie reaparece
  },
  // Pisar un proyectil: cayendo sobre él y apretando saltar justo (en estos ms antes de tocarlo) se rebota encima.
  // Si no, golpea como siempre. Para sacarlo: activa: false.
  PISAR_PROYECTIL: { activa: true, ventana: 150 },
  BOULDER: {
    velocidad: 230,             // Velocidad del rodar (px/s)
    duracion: 600,              // Lo que dura rodando (ms)
    empujeNivel2: { x: 380, y: -220 },  // Nivel 2: así salen disparados los enemigos que toca
    duracionLanzado: 900        // Nivel 2: lo que un enemigo disparado golpea a otros (ms)
  },

  // Vida que le saca cada cosa a un jefe
  DAÑO_GOLPE: { katana: 1, proyectil: 1, pisoton: 2, explosion: 3, boulder: 2, llama: 1, anillo: 3 }
};

// Parámetros de movimiento del ninja. Gravedad efectiva = gravedadMundo + gravedadJugador = 800 px/s².
// Altura de un salto = velocidad² / (2 * 800). Con -350 son 76 px (4,8 tiles); las plataformas están cada 64 px.
export const FISICA = {
  gravedadMundo: 200,
  gravedadJugador: 600,

  velocidadCarrera: 112,        // Era 140: 20 % menos, para probar (Mariano, 2026-12-04)
  suavizado: 0.3,
  suavizadoAire: 0.4,           // En el aire, qué tan rápido responde al cambiar de dirección
  frenadoAire: 0.12,            // En el aire sin apretar nada, cuánto frena por cuadro (0 = sigue derecho)

  salto: -350,
  dobleSalto: -280,
  corteSalto: 0.45,             // Al soltar el botón en subida, la velocidad se multiplica por esto (salto variable)
  saltoPared: -240,
  empujePared: 200,
  gravedadSaltoPared: 0.6,      // Después de un salto de pared, mientras sube, la gravedad es esta fracción: más flotón y lento
  pisoton: -300,                // Caer sobre un enemigo sin apretar nada: menos que el salto normal (era -380)
  reboteItem: -250,             // Base sobre monedas y talismán: sin apretar no rebota (lo agarra); bufereado -400, perfecto -525
  pisotonSaltado: -520,         // Con el pergamino "salto de pisotón": el rebote alto llega al menos a esto
  // Rebote: caer sobre algo (enemigo, jefe, ítem, el compañero...) con el salto apretado hasta 'ventanaAntes' ms antes, o
  // apretándolo hasta 'ventanaDespues' ms después, sube 'factor' veces más que el rebote normal (premia la puntería; con
  // 1.36 da los -475 de antes). Si se apretó a 'perfecto.ventana' ms o menos del contacto (antes o después), es el rebote
  // perfecto: 'perfecto.factor' veces (más alto todavía, con chispas)
  rebote: { ventanaAntes: 250, ventanaDespues: 150, factor: 1.6, perfecto: { ventana: 50, factor: 2.1 } },
  caidaRapida: 480,
  // Caída pesada: al golpear el piso (no a un enemigo) suelta una onda que aturde a los demonios cercanos y lanza
  // monedas y talismanes como proyectiles tuyos. Cuanto más larga la caída, más grande y fuerte: entre altura[0] px
  // (lo mínimo: radio[0] y empuje[0]) y altura[1] px (lo máximo). subida: lo mínimo que sube lo empujado (px/s)
  caidaPesada: { altura: [24, 160], radio: [28, 72], empuje: [160, 320], subida: -140 },

  dash: 350,
  dashDuracion: 200,
  dashCooldown: 500,
  dobleToque: 250,              // Doble toque: al costado (dash, solo teclado) y abajo en el aire (caída pesada)

  coyote: 100,
  bufferSalto: 150,

  empujeEnemigo: { x: 200, y: -150 },  // Golpe de katana o proyectil a un enemigo que no muere
  empujeItem: { fuerza: 300, subidaMinima: -120 },  // Katana a un talismán o una moneda: se aleja del centro del ninja
  velocidadItemLanzado: 120,           // Un ítem empujado golpea hasta que anda más lento que esto (px/s)
  // Un ítem empujado es letal (con aura) hasta rebotar 'rebotes' veces contra el escenario o pasar 'duracion' ms;
  // después ya no daña ni aturde: al chocar con un demonio rebota en él (desvio: lo que conserva de la velocidad) y sigue.
  // rompeEn: al chocar tantas veces con el escenario se rompe (moneda o talismán; el talismán vuelve a caer desde
  // arriba, como cuando se pierde). 0: no se rompe
  itemLetal: { activo: true, rebotes: 2, duracion: 2000, desvio: 0.6, rompeEn: 4 },
  estelaPeligro: { activa: true, cada: 35, dura: 220, alfa: 0.55 },  // La estela de lo que vuela y daña: cada cuántos ms deja una copia y lo que dura
  auraPeligro: { activa: false, alfa: 0.9 },  // El aura de llama alrededor de lo que vuela y daña (graficos/aura.png)
  // Brillo que sigue la forma del dibujo de lo que vuela y daña, del color de a quién daña (solo con WebGL).
  // fuerza: intensidad hacia afuera; distancia: hasta dónde llega (px); calidad: más alto, más prolijo y más caro
  brilloPeligro: { activo: false, fuerza: 1.6, distancia: 8, calidad: 0.2 },  // Apagado: se ve más claro; el color lo da la estela
  empujeNinja: { x: 220, y: -160 },    // Katana al compañero
  parpadeoGolpe: 1200,          // Protección que queda después del aturdimiento (ms)
  parpadeoPisoton: 600,         // Protección después de pisar a un enemigo (ms)
  bloqueoSaltoPared: 250,       // Tiempo sin control horizontal después de saltar de la pared (ms)
  ventanaSaltoPared: 210,       // Salto de pared: hay que saltar hasta esto después de llegar a la pared (ms); después, se agarra
  coyotePared: 120,
  ayudaSaltoPared: true,        // Una rayita celeste en la pared mientras se puede hacer el salto de pared (se apaga con el tiempo)             // ...o hasta esto después de despegarse, si se despegó dentro de la ventana (ms)
  // Agarre de pared (todos, sin pergamino): en el aire, empujando contra una pared, se queda colgado 'duracion' ms y después
  // se desliza a 'deslizar' px/s. Con salto trepa un poquito ('trepar', una vez cada 'esperaTrepar' ms) y el agarre empieza de nuevo.
  // salida: al trepar más allá del borde de arriba, va hacia arriba de la pared a 'velocidad' px/s sin que mande el control,
  // al menos 'minimo' ms (para quedar bien parado y no en el borde) y hasta apoyar los pies, o 'duracion' ms como mucho.
  // Así no se pasa de una pared de un tile.
  agarrePared: { duracion: 700, deslizar: 50, trepar: -150, esperaTrepar: 300, salida: { activa: true, velocidad: 60, minimo: 150, duracion: 400 } },
  knockbackX: 180,
  knockbackY: -220,
  duracionStun: 500,

  roceItem: 0.92,               // Frenado de talismanes y monedas apoyados en el piso
  caidaShuriken: 40,            // Gravedad propia del shuriken (px/s²): cae muy poco en su recorrido
  anguloShuriken: 3,            // Sale apenas hacia arriba (grados), para no tocar enseguida el piso al tirarlo parado

  katanaDuracion: 230,
  katanaCooldown: 320,
  // Castigo por fallar: si el golpe termina sin tocar nada, el próximo ataque espera 'pausa' ms más que el cooldown
  // (no cuenta el katanazo del dash). activa: false para sacarlo. sonido: un tono corto que baja al terminar el golpe fallado
  katanaFallo: { activa: true, pausa: 250, sonido: true },
  // Combo de katana (para probar; activo: false vuelve a lo de arriba, con katanaCooldown y el castigo por fallar).
  // Sin tope de tajos: la animación de 'golpes' tajos (combo1, combo2, combo3 en datos/Animaciones.js) se repite mientras
  // se siga apretando. Entre un tajo y el siguiente esperan 'entreGolpes' ms; si se aprieta hasta 'ventana' ms después de
  // terminar un tajo, sigue el combo; si no, vuelve a empezar (sin castigo). 'fallos' fallos seguidos (tajos que no tocan
  // nada) en el mismo combo lo cortan: se queja ("uh!", con volumen 'queja' y velocidad 'velocidadQueja') y viene la espera
  // de 'alFinal' ms.
  // Acertar pone la cuenta de fallos en cero. (Antes: dos vueltas, seis tajos, y la espera siempre.)
  // duraciones: lo que dura cada tajo (ms), en orden
  // voces: volumen de los gritos ("ei!" en el primero y el segundo tajo de cada vuelta, "ataa!" en el tercero; 0: sin voces).
  // tonosVoces: velocidad de cada grito, en orden (más de 1, más agudo y corto): así el primer "ei!" y el segundo difieren
  // tajoEntero: el siguiente tajo espera a que termine el anterior (lo apretado durante el tajo se guarda y sale al
  // terminar, con katanaGenerosa.buffer); false: el siguiente corta al anterior a los 'entreGolpes' ms (se puede machacar)
  // sonidoFin: volumen del sonido que avisa que se cortó el combo y empieza la espera, junto con la queja (0: sin sonido)
  comboKatana: { activo: true, golpes: 3, fallos: 2, entreGolpes: 120, ventana: 300, alFinal: 320, duraciones: [180, 200, 240],
    voces: 0.5, tonosVoces: [0.9, 1.2, 1], tajoEntero: true, sonidoFin: 0.08, queja: 0.4, velocidadQueja: 0.8 },
  // Katana más generosa con el tiempo. buffer: apretar hasta estos ms antes de que termine la espera entre golpes no se
  // pierde, el golpe sale apenas se puede (0: como antes, se pierde). empate: si un enemigo toca a la vez a Moncho y a
  // la katana, primero se resuelve el katanazo (false: como antes, la física ve primero el choque)
  katanaGenerosa: { buffer: 150, empate: true },
  katanaExtra: 16,              // Pergaminos: lo que suma la katana hacia adelante o hacia arriba (px)
  // Atracción del golpe: si el enemigo o jefe enganchado por la puntería asistida (katanaAsistida) queda a no más de
  // 'distancia' px del alcance de la katana, Moncho va hacia él en cualquier dirección (en el piso y en el aire) a
  // 'velocidad' px/s: el tiempo sale de la distancia, con 'maxDuracion' ms de tope. Al terminar conserva 'conserva' de la
  // velocidad vertical (para que no siga subiendo de golpe). Antes: solo de costado, 20 px en 90 ms (unos 220 px/s).
  // pergamino: con "katana que atrae" (katanaAtrae), la distancia pasa a ser esta
  atraccionKatana: { activa: true, distancia: 20, velocidad: 350, maxDuracion: 150, conserva: 0.3, pergamino: { distancia: 36 } },
  // Retroceso al pegarle a algo que aguanta el golpe (jefe, escudo, samurái sin aturdir, inmune al aturdimiento):
  // Moncho sale hacia atrás a 'velocidad' px/s durante 'duracion' ms. inmunidadContacto: además, durante 'msInmunidad'
  // ms ese objetivo no lo daña al tocarlo (false para probar solo con el retroceso)
  retrocesoGolpe: { activo: true, velocidad: 120, duracion: 100, inmunidadContacto: true, msInmunidad: 150 },
  // Katana hacia arriba (arriba + katana): lo que toca sale para arriba. lado: fracción del empuje de costado que conserva
  katanaArriba: { subida: 260, lado: 0.25 },
  // Malabar (prueba; reglas/Malabar.js). El katanazo a un enemigo chico (de un tile) es un golpe común: le saca vida; si
  // lo mata, sale en la curva de muerte ('muerte': x e y px/s, arriba y lejos de Moncho, con 'gravedad' de más sobre la
  // del mundo, atravesando el escenario hasta salir de la pantalla) y un enemigo de 1 de vida no se puede jugglear; si
  // no, sale empujado (en la Cacería sin aturdirse: no se mueve por su cuenta ese rato pero daña; en la Recolección,
  // aturdido), con 'retroceso' del empuje de un golpe común (FISICA.empujeEnemigo) y cayendo como Moncho. Otro katanazo antes
  // de 'dobleToque' ms (en el aire o en el piso) lo agarra si está a menos de 'agarre' px, aunque el tajo no lo alcance de
  // lleno, y empieza el combo: Moncho y el enemigo son una unidad (el enemigo delante, a un tile, sin física propia, y
  // Moncho choca con el escenario con el ancho de los dos). Al unirse, Moncho va hasta el enemigo en 'acercarse' ms (si
  // ahí entra; si no, o con 0, el enemigo se pega a Moncho, si delante hay lugar; si tampoco, sigue suelto). Mientras
  // dura, el enemigo está aturdido y no daña, y Moncho no tiene poderes: pega, camina a 'velocidadUnido' de su velocidad
  // sin darse vuelta, y pegar hacia el otro lado (o a otro enemigo) suelta al que llevaba. Cada golpe del combo le da a
  // Moncho (también desde el piso) un empujón de 'saltito' px/s y después cae a no más de 'caidaFlotando' px/s durante
  // 'flota' ms: suben de a poco juntos. Los golpes le siguen sacando vida, pero quedarse sin vida no corta el combo: al
  // golpe número 'golpes' sale disparado alejándose de Moncho, un poco en diagonal ('salida.angulo' grados), a
  // 'velocidad' px/s, como proyectil del jugador: vuela como una moneda empujada (rebota 'salida.rebote', roza el piso) y
  // golpea a los otros mientras va rápido (FISICA.velocidadItemLanzado, FISICA.itemLetal); después muere. Si se corta
  // antes (pasan 'ventana' ms sin otro golpe, o lo suelta), cae desde donde está, sin saltar: sin vida muere (atraviesa
  // el escenario) y con vida queda aturdido.
  // En la Recolección no pierde vida: termina aturdido. No les pasa a los que aguantan el golpe (samurái sin aturdir,
  // inmunes al aturdimiento) ni a los jefes. false: la katana como antes.
  // Empezado en el piso es el combo de piso: no sube; cada golpe empuja a Moncho 'piso.avance' px/s hacia adelante (lo
  // frena una pared) y al completarlo sale a 'piso.angulo' grados (casi horizontal). Si Moncho se queda sin piso más que
  // FISICA.coyote, sigue como aéreo. El tajo hacia arriba (stick o flecha) en el de piso es el lanzador: Moncho sube a
  // 'lanzador.subida' px/s con el enemigo pegado y sigue el aéreo (la cuenta sigue). En el aéreo, el tajo hacia abajo es
  // el remate: Moncho sube 'remate.subidaMoncho' px/s, el enemigo baja a 'remate.velocidad' px/s ('remate.lado' de
  // costado) golpeando lo que encuentra, y al tocar el piso suelta la onda de la caída pesada (FISICA.caidaPesada, según
  // cuánto cayó) y se desintegra (en la Recolección queda aturdido)
  malabar: { activo: true, golpes: 6, ventana: 500, dobleToque: 220, retroceso: 0.6, agarre: 56, saltito: 125, flota: 450, caidaFlotando: 20,
    velocidad: 300, salida: { angulo: 25, rebote: 0.75 }, velocidadUnido: 0.5, acercarse: 90, piso: { avance: 110, angulo: 6, saltito: 70 }, lanzador: { subida: 330 },
    remate: { velocidad: 480, lado: 30, subidaMoncho: 140 }, muerte: { x: 110, y: -200, gravedad: 300 } },
  // Katana dirigida: con el stick, el tajo sale en el ángulo al que apunta, entre adelante y arriba, para alcanzar lo que
  // pasa en diagonal. Menos de 'minimo' grados es el golpe de costado (con la atracción); más de 'maximo', el de arriba.
  // teclado: arriba + un costado (o la cruz en diagonal) da el tajo a 45° (con false, como antes: arriba).
  // Lo que toca sale empujado en esa dirección (mezcla del empuje de costado y el de arriba)
  katanaDirigida: { activa: true, minimo: 20, maximo: 70, teclado: true },
  // Puntería asistida (snap): busca enemigos y jefes en un cono de ±'cono' grados alrededor de donde apuntás (el stick,
  // la cruz o las flechas; sin nada, adelante) y engancha al más alineado con el apunte. Llega hasta el alcance de la
  // katana más la distancia de la atracción, medido hasta el borde del cuerpo. abajo: cuánto puede bajar el tajo (grados);
  // recto: si el enganchado está a menos de esto del apunte, el tajo sale como apuntaste; seguir: mientras dura el tajo,
  // la katana sigue al enganchado. Sin nadie en el cono, el tajo sale adonde apuntaste. Nunca da vuelta a Moncho.
  katanaAsistida: { activa: true, cono: 30, abajo: 35, recto: 10, seguir: true },
  radioParry360: 22             // Pergamino: el parry alcanza esto alrededor del centro del ninja (px)
};

// Índices estándar de botones de joystick (layout Xbox / "standard gamepad")
// Teclas de cada jugador, con los nombres de Phaser.Input.Keyboard.KeyCodes
export const TECLAS = {
  // up apunta hacia arriba (katana hacia arriba); el salto tiene tecla propia
  J1: { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', salto: 'Z', ataque: 'X', especial: 'C' },
  J2: { up: 'W', down: 'S', left: 'A', right: 'D', salto: 'H', ataque: 'J', especial: 'K' }
};

export const PAD = { A: 0, B: 1, X: 2, Y: 3, L1: 4, R1: 5, SELECT: 8, START: 9, ARRIBA: 12, ABAJO: 13, IZQUIERDA: 14, DERECHA: 15 };
