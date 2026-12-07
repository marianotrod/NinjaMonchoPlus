// AnilloFuego.js
// Anillo de fuego: arma temporal (CONFIG.ANILLO_FUEGO; ficha en Docs/Diseno/arma_anillo_de_fuego.md). Con el pergamino
// positivo anilloFuego, una vez por nivel puede caer en vez de una moneda; la agarra cualquiera. Reemplaza por un rato el
// arma que tenías (queda guardada, en el HUD se ve transparente) y al gastar los tiros o morir vuelve la de antes. No
// pasa a la partida: el nivel siguiente arranca con el arma de siempre.
// Al agarrarlo, 4 llamas en cruz aparecen lejos, dan una vuelta y se juntan sobre Moncho (la carga). Cada tiro es al
// revés: salen de Moncho, dan una vuelta y se alejan hasta desaparecer. Lo que queda dentro del círculo (sin importar
// las paredes) lo resuelve el Resolvedor como un golpe 'anillo' (en la Recolección aturde, en la Cacería mata), los
// tiros enemigos se paran como con el parry, las monedas y talismanes salen empujados como proyectiles de quien tiró y
// el compañero sale empujado (con fuego amigo, golpeado). Moncho no queda protegido mientras giran.
import { BANDO, CONFIG, PROFUNDIDAD } from '../config.js';
import { DIBUJOS_FUEGO } from '../datos/Graficos.js';
import { dibujoDePeligro } from '../mundo/Peligros.js';
import { EVENTOS } from '../datos/Eventos.js';
import { crearGolpe, resolverGolpe } from '../reglas/Resolvedor.js';
import { Sonido } from '../sistemas/Sonido.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';

export const ARMA_ANILLO = 'anilloFuego';

// Cae en vez de una moneda (spawnearMoneda), una sola vez por nivel, y cae como ella (caerComoMoneda). Antes flotaba
// con un tween que le ganaba a la gravedad: quedaba trabado arriba, fuera de la pantalla
export function puedeCaerAnillo(escena) {
  return !!escena.modsGlobal.anilloFuego && !escena.anilloSalio && Math.random() < CONFIG.ANILLO_FUEGO.prob;
}

export function soltarAnillo(escena, x = Phaser.Math.Between(32, 480), y = -8) {
  escena.anilloSalio = true;
  anotarPergamino(escena, 'anilloFuego', { cae: true });
  const item = escena.armasSueltas.create(x, y, 'ItemArmaFuego');
  item.setDepth(PROFUNDIDAD.PELIGROS);
  escena.caerComoMoneda(item);
  item.armaTemporal = ARMA_ANILLO;
  return item;
}

// La toma un jugador: guarda el arma que tenía (si ya tenía el anillo, suma los tiros)
export function agarrarAnillo(escena, ninja, item) {
  if (!item.active || ninja.muerto || ninja.eliminado) return;
  escena.tweens.killTweensOf(item);
  item.destroy();
  const yaLoTenia = ninja.arma === ARMA_ANILLO;
  if (!yaLoTenia) ninja.armaAnterior = { arma: ninja.arma, municion: ninja.municion };
  ninja.municion = CONFIG.ANILLO_FUEGO.municion + (yaLoTenia ? ninja.municion : 0);
  ninja.arma = ARMA_ANILLO;
  const { velocidad, volumen } = CONFIG.ANILLO_FUEGO.sonidoCarga;
  Sonido.efecto(escena, 'snd-anillo-carga', volumen, { rate: velocidad });  // tools/sonidos: agarrar_anillo
  cargarAnillo(escena, ninja);
  anotarPergamino(escena, 'anilloFuego', { agarra: true }, ninja);
  escena.events.emit(EVENTOS.ARMA, ninja.indice, ninja.arma, ninja.municion);
}

// Vuelve el arma de antes (sin tiros o al morir)
export function soltarArmaTemporal(escena, ninja) {
  if (ninja.arma !== ARMA_ANILLO) return;
  const anterior = ninja.armaAnterior || { arma: null, municion: 0 };
  ninja.arma = anterior.arma;
  ninja.municion = anterior.municion;
  ninja.armaAnterior = null;
  escena.events.emit(EVENTOS.ARMA, ninja.indice, ninja.arma, ninja.municion);
}

// Un tiro: las llamas se abren, giran alrededor de Moncho y se apagan. Cada cosa recibe un solo golpe por tiro
export function activarAnillo(escena, ninja) {
  const { radio, duracion } = CONFIG.ANILLO_FUEGO;
  const golpeados = new Set();
  // Semi superpuesto y bajando de tono (tools/sonidos: anillo_fuego)
  const { velocidades, rapidez, solape, volumen } = CONFIG.ANILLO_FUEGO.sonido;
  const audio = escena.cache.audio.get('snd-anillo-tiro');
  const largo = (audio && audio.duration ? audio.duration : 0.44) * 1000;  // ms, a velocidad normal
  let demora = 0;
  velocidades.map(v => v * rapidez).forEach(rate => {
    escena.time.delayedCall(demora, () => Sonido.efecto(escena, 'snd-anillo-tiro', volumen, { rate }));
    demora += (largo / rate) * (1 - solape);
  });
  girarLlamas(escena, ninja, duracion, t => radio * (1 - (1 - t) * (1 - t)), (r) => {  // Salen rápido y frenan
    if (escena.esFaseJugable() && ninja.active && !ninja.muerto) quemarAlrededor(escena, ninja, r, golpeados);
  });
}

// La carga al agarrarlo: las llamas vienen de lejos y se juntan sobre Moncho. Solo se ve, no quema
function cargarAnillo(escena, ninja) {
  const { radio, duracion } = CONFIG.ANILLO_FUEGO.carga;
  girarLlamas(escena, ninja, duracion, t => radio * (1 - t * t));  // Arrancan lento y se aceleran hacia Moncho
}

// Las llamas en cruz dan una vuelta entera alrededor de Moncho (lo siguen si se mueve) en 'duracion' ms, a la
// distancia radioEn(t) (t de 0 a 1); alPaso(radio) en cada cuadro. Al terminar desaparecen.
function girarLlamas(escena, ninja, duracion, radioEn, alPaso = () => {}) {
  const { llamas } = CONFIG.ANILLO_FUEGO;
  const hoja = dibujoDePeligro(escena, BANDO.JUGADORES, DIBUJOS_FUEGO.anillo);  // Azul; con fuego amigo, magenta
  const sprites = Array.from({ length: llamas }, () => escena.add.sprite(ninja.x, ninja.y, hoja, 0).setDepth(PROFUNDIDAD.NINJA + 1));
  const cuadros = escena.textures.get(hoja).frameTotal - 1;  // Sin el cuadro __BASE
  const inicio = escena.time.now;
  const cortar = () => {
    escena.events.off('update', actualizar);
    escena.events.off('shutdown', cortar);
    sprites.forEach(s => s.destroy());
  };
  function actualizar() {
    const t = Math.min(1, (escena.time.now - inicio) / duracion);
    const r = radioEn(t);
    sprites.forEach((s, i) => {
      // Ángulo en pantalla (y hacia abajo): la primera arranca arriba y giran en sentido antihorario
      const a = -Math.PI / 2 + (i * Math.PI * 2) / llamas - t * Math.PI * 2;
      s.setPosition(Math.round(ninja.x + Math.cos(a) * r), Math.round(ninja.y + Math.sin(a) * r));
      s.setFrame(Phaser.Math.Wrap(Math.round((-Math.PI / 2 - a) / (Math.PI * 2) * cuadros), 0, cuadros));
    });
    alPaso(r);
    if (t >= 1) cortar();
  }
  escena.events.on('update', actualizar);
  escena.events.once('shutdown', cortar);
  actualizar();
}

function quemarAlrededor(escena, ninja, r, golpeados) {
  const circulo = new Phaser.Geom.Circle(ninja.x, ninja.y, r + 6);  // + media llama
  const alcanza = (o) => o && o.active && !golpeados.has(o) && Phaser.Geom.Intersects.CircleToRectangle(circulo, o.getBounds());
  const golpe = (o) => crearGolpe('anillo', { duenio: ninja, origen: ninja, fuenteX: ninja.x, direccion: Math.sign(o.x - ninja.x) || 1 });
  const golpear = (o, accion = () => resolverGolpe(escena, o, golpe(o))) => {
    if (!alcanza(o)) return;
    golpeados.add(o);
    accion();
  };
  escena.enemigos.getChildren().slice().forEach(e => golpear(e));
  if (escena.jefe && escena.jefe.active && !escena.jefe.muerto) golpear(escena.jefe);
  escena.items.getChildren().slice().forEach(item => golpear(item));
  escena.proyectiles.getChildren().slice()
    .filter(p => !p.sinParry && escena.proyectilGolpea(p, ninja))
    .forEach(p => golpear(p, () => escena.pararProyectil(ninja, p)));
  // El fantasma: como un golpe de katana o un pisotón, lo frena una sola vez y se enoja
  (escena.fantasmas || []).forEach(f => golpear(f, () => { if (!f.pisado && !f.enojado) f.serPisado(); }));
  // El compañero: lo empuja (con fuego amigo, lo golpea), como la katana
  escena.jugadores.filter(otro => otro !== ninja && !otro.eliminado).forEach(otro => golpear(otro));
}
