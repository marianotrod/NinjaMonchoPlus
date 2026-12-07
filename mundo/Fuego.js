// Fuego.js
// Los tiles de fuego escupen bolas al azar por sus caras libres. Una bola rebota, pierde el impulso rápido y, cuando
// queda quieta sobre algo, se convierte en una llama que se apaga sola (comportamiento dejaLlama).
// El fuego de los demonios y del mapa te golpea y enfurece a los demonios. El de un jugador (pergamino fuegoAzul, bolas
// de la caída pesada, un tiro de fuego devuelto) golpea a los demonios con las reglas de la fase y a vos solo con fuego
// amigo. El dibujo sale de a quién daña (DIBUJOS_FUEGO): naranja, azul o magenta. Los pergaminos de fuego valen para todos.
import { BANDO, CONFIG, PROFUNDIDAD } from '../config.js';
import { DIBUJOS_FUEGO } from '../datos/Graficos.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';
import { comportamiento, prepararProyectil } from '../entidades/Armas.js';
import { dibujoDePeligro, pintarPeligro } from './Peligros.js';

const REBOTE_BOLA = 0.45;
const FRENO_BOLA = 50;           // Rozamiento horizontal (px/s²), para que termine quieta
const QUIETA = 30;               // Velocidad vertical (px/s) por debajo de la cual una bola apoyada se apaga en llama
const RADIO_BOLA = 5;
const SALIDA = 14;               // Distancia del centro del tile a la que nace la bola

// Cada cara del tile: la celda vecina que tiene que estar libre y con qué velocidad sale la bola
export const CARAS = [
  { col: 0, fila: -1, vx: [-100, 100], vy: -260 },
  { col: -1, fila: 0, vx: [-150, -90], vy: -160 },
  { col: 1, fila: 0, vx: [90, 150], vy: -160 },
  { col: 0, fila: 1, vx: [-40, 40], vy: 60 }
];

// Pergamino "el fuego se propaga mejor": multiplica lo que genera fuego (CONFIG.FUEGO_PROPAGA)
const propaga = (escena) => !!escena.modsGlobal.fuegoPropaga;
const frecuenciaFuego = (escena) => (propaga(escena) ? CONFIG.FUEGO_PROPAGA.frecuencia : 1);
export const duracionLlama = (escena) => CONFIG.DURACION_LLAMA * (propaga(escena) ? CONFIG.FUEGO_PROPAGA.vida : 1);
const probabilidad = (escena, p) => Math.min(1, p * frecuenciaFuego(escena));

const proximaBola = (escena, ahora) => ahora + Phaser.Math.Between(CONFIG.FUEGO_ESPERA_MIN, CONFIG.FUEGO_ESPERA_MAX) / frecuenciaFuego(escena);

// Una bola que rebota en todo y al quedar quieta deja una llama
const BOLA_QUE_PRENDE = { alChocarPared: 'rebota', pisaPasarelas: true, dejaLlama: true };

// Lo común a todas las bolas de fuego: su dibujo, su cuerpo y su caída
function armarBola(escena, bola, vx, vy) {
  bola.dibujos = DIBUJOS_FUEGO.bola;
  pintarPeligro(escena, bola);
  bola.body.setAllowGravity(true);
  bola.body.setGravityY(200);
  bola.body.setCircle(RADIO_BOLA, 1, 1);
  bola.setBounce(REBOTE_BOLA);
  bola.setVelocity(vx, vy);
  return bola;
}

export function crearBola(escena, x, y, vx, vy) {
  const bola = escena.dispararProyectilEnemigo(x, y, vx, vy, { gravedad: true });
  if (!bola) return null;
  prepararProyectil(bola, { ...BOLA_QUE_PRENDE, seRompeAlGolpear: true });
  armarBola(escena, bola, vx, vy);
  bola.setDragX(FRENO_BOLA);
  return bola;
}

// Una bola de un jugador
function bolaDe(escena, duenio, x, y, tipo, datos) {
  const bola = escena.proyectiles.create(x, y, DIBUJOS_FUEGO.bola.A_DEMONIOS);
  bola.bando = BANDO.JUGADORES;
  bola.tipo = tipo;
  prepararProyectil(bola, datos);
  bola.duenio = duenio;
  bola.golpeados = new Set();
  bola.nacimiento = escena.time.now;
  return bola;
}

// Algunas bolas salen más altas o más abiertas (CONFIG.VARIEDAD_BOLAS). La de abajo cae: no cambia.
function variar(cara, vx) {
  const { probAlta, alta, probAbierta, abierta } = CONFIG.VARIEDAD_BOLAS;
  let vy = cara.vy;
  if (vy >= 0) return { vx, vy };
  if (Math.random() < probAlta) vy *= Phaser.Math.FloatBetween(alta[0], alta[1]);
  if (Math.random() < probAbierta) vx *= Phaser.Math.FloatBetween(abierta[0], abierta[1]);
  return { vx: Math.round(vx), vy: Math.round(vy) };
}

export function escupirFuego(escena, tile) {
  const cara = Phaser.Math.RND.pick(tile.caras);
  const variada = variar(cara, Phaser.Math.Between(cara.vx[0], cara.vx[1]));
  const { vx } = variada;
  const x = tile.x + cara.col * SALIDA;
  const y = tile.y + cara.fila * SALIDA;
  tile.bola = crearBola(escena, x, y, vx, variada.vy);
  if (tile.bola) (tile.bolas ??= []).push(tile.bola);
  escena.efectoChispas(x, y, 0xf97316);
  // Pergamino: a veces sale una más
  if (escena.modsGlobal.bolaExtra && Math.random() < probabilidad(escena, CONFIG.PROB_BOLA_EXTRA)) {
    crearBola(escena, x, y, -vx, variada.vy);
    anotarPergamino(escena, 'bolaExtra');
  }
}

// Caída pesada nivel 2: una bola como las del tile de fuego, pero del jugador: solo daña a los enemigos (salvo fuego
// amigo). No deja llama: rebota unas veces y se apaga.
export function crearBolaCeleste(escena, duenio, x, y, vx, vy) {
  const bola = bolaDe(escena, duenio, x, y, 'bolaCeleste', { vida: CONFIG.BOLA_CELESTE_DURACION, pisaPasarelas: true });
  bola.rebotesRestantes = 3;
  return armarBola(escena, bola, vx, vy);
}

// Como las del tile de fuego, pero de un jugador: rebota y al quedar quieta deja una llama
export function crearBolaAzul(escena, duenio, x, y, vx, vy) {
  const bola = bolaDe(escena, duenio, x, y, 'bolaAzul', BOLA_QUE_PRENDE);
  bola.rebotesRestantes = 0;
  armarBola(escena, bola, vx, vy);
  bola.setDragX(FRENO_BOLA);
  return bola;
}

// duenio: el jugador, si el fuego es de un jugador (sin dueño, de los demonios)
export function encenderLlama(escena, x, piso, duenio = null) {
  const textura = dibujoDePeligro(escena, duenio ? BANDO.JUGADORES : BANDO.DEMONIOS, DIBUJOS_FUEGO.llama);
  const llama = escena.llamas.create(x, piso - 8, textura).setDepth(PROFUNDIDAD.PELIGROS);
  if (duenio) {
    llama.bando = BANDO.JUGADORES;
    llama.duenio = duenio;
    llama.golpeados = new Set();  // A cada demonio lo golpea una vez
  }
  const bola = (bx, by, vx, vy) => (duenio ? crearBolaAzul(escena, duenio, bx, by, vx, vy) : crearBola(escena, bx, by, vx, vy));
  llama.body.setSize(12, 12);
  llama.body.setOffset(2, 4);
  llama.play(textura);
  escena.time.delayedCall(duracionLlama(escena), () => {
    if (!llama.active) return;
    if (llama.body) llama.body.enable = false;
    // Pergamino: al apagarse puede escupir otra bola
    // Con el fuego que se propaga, escupe varias (hacia los dos lados)
    if (escena.modsGlobal.llamaBola && Math.random() < probabilidad(escena, CONFIG.PROB_LLAMA_BOLA)) {
      anotarPergamino(escena, 'llamaBola');
      const primera = Phaser.Math.Between(-80, 80);
      bola(llama.x, llama.y - 4, primera, -220);
      // Las demás, hacia el otro lado que la primera
      for (let i = 1; i < frecuenciaFuego(escena); i++) {
        bola(llama.x, llama.y - 4, -Math.sign(primera || 1) * Phaser.Math.Between(20, 80), -220);
      }
    }
    escena.tweens.add({ targets: llama, alpha: 0, duration: 300, onComplete: () => llama.destroy() });
  });
}

function apagarBolasQuietas(escena) {
  escena.proyectiles.getChildren().filter(p => comportamiento(p, 'dejaLlama')).forEach(bola => {
    const apoyada = bola.body.blocked.down || bola.body.touching.down;
    if (!apoyada || Math.abs(bola.body.velocity.y) > QUIETA) return;
    encenderLlama(escena, bola.x, bola.body.bottom, bola.bando === BANDO.JUGADORES ? bola.duenio : null);
    bola.destroy();
  });
}

// Lo primero que toca el piso deja fuego (no las paredes ni el techo): los tiros enemigos con proyectilDejaBola (naranja)
// y lo que tira o empuja un jugador con fuegoAzul. Una vez por tiro (un tiro devuelto es nuevo). Lo que ya es fuego
// (dejaLlama) la deja al frenar, no al tocar el piso. piso: la altura del piso que tocó
export function fuegoAlPiso(escena, objeto, piso) {
  if (objeto.fuegoDejado || comportamiento(objeto, 'dejaLlama') || comportamiento(objeto, 'alChocarPared') === 'atraviesa') return;
  const deJugador = objeto.bando === BANDO.JUGADORES || (objeto.lanzador && objeto.lanzador.mods);
  const duenio = deJugador ? (objeto.duenio || objeto.lanzador) : null;
  if (deJugador ? !(duenio && duenio.mods && duenio.mods.fuegoAzul) : !escena.modsGlobal.proyectilDejaBola) return;
  objeto.fuegoDejado = true;
  encenderLlama(escena, objeto.x, piso, duenio);
  anotarPergamino(escena, deJugador ? 'fuegoAzul' : 'proyectilDejaBola', {}, duenio);
}

// Cada tile tiene su propio turno, y no escupe otra bola mientras la anterior siga en juego
export function actualizarFuego(escena, ahora) {
  apagarBolasQuietas(escena);
  if (!escena.reglas.escupeFuego) return;
  escena.tilesFuego.forEach(tile => {
    tile.proxima ??= proximaBola(escena, ahora);
    if (ahora < tile.proxima) return;
    tile.proxima = proximaBola(escena, ahora);
    // Normalmente una bola por tile a la vez; con el fuego que se propaga, más
    tile.bolas = (tile.bolas ?? []).filter(bola => bola.active);
    if (tile.bolas.length < frecuenciaFuego(escena)) escupirFuego(escena, tile);
  });
}
