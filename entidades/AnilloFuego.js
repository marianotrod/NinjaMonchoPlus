// AnilloFuego.js
// Anillo de fuego: arma temporal (CONFIG.ANILLO_FUEGO; ficha en Docs/Diseno/arma_anillo_de_fuego.md). Con el pergamino
// positivo anilloFuego, una vez por nivel puede caer en vez de una moneda; la agarra cualquiera. Reemplaza por un rato el
// arma que tenías (queda guardada, en el HUD se ve transparente) y al gastar los tiros o morir vuelve la de antes. No
// pasa a la partida: el nivel siguiente arranca con el arma de siempre.
// Cada tiro abre llamas alrededor de Moncho que giran y se apagan; lo que tocan lo resuelve el Resolvedor como un golpe
// 'anillo' (en la Recolección aturde, en la Cacería mata), los tiros enemigos se paran como con el parry y las monedas y
// talismanes salen empujados como proyectiles de quien tiró. Moncho no queda protegido mientras giran.
// Dibujo provisorio: llamas del fuego que giran (cuando esté el de Mariano, se cambia en dibujarAnillo).
import { CONFIG, PROFUNDIDAD } from '../config.js';
import { EVENTOS } from '../datos/Eventos.js';
import { crearGolpe, resolverGolpe } from '../reglas/Resolvedor.js';
import { Sonido } from '../sistemas/Sonido.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';

export const ARMA_ANILLO = 'anilloFuego';

// Cae en vez de una moneda (spawnearMoneda), una sola vez por nivel
export function puedeCaerAnillo(escena) {
  return !!escena.modsGlobal.anilloFuego && !escena.anilloSalio && Math.random() < CONFIG.ANILLO_FUEGO.prob;
}

export function soltarAnillo(escena, x = Phaser.Math.Between(32, 480), y = -8) {
  escena.anilloSalio = true;
  anotarPergamino(escena, 'anilloFuego', { cae: true });
  const item = escena.armasSueltas.create(x, y, 'anillo-fuego-item');
  item.setDepth(PROFUNDIDAD.PELIGROS).setBounce(0.3);
  item.setCollideWorldBounds(true);
  item.armaTemporal = ARMA_ANILLO;
  escena.tweens.add({ targets: item, y: '-=2', duration: 300, yoyo: true, repeat: -1 });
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
  Sonido.beep(escena, 660, 0.12, 0.1, 'triangle');
  escena.efectoChispas(ninja.x, ninja.y, 0xf97316);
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
  const { radio, abre, duracion } = CONFIG.ANILLO_FUEGO;
  const golpeados = new Set();
  const inicio = escena.time.now;
  const dibujo = dibujarAnillo(escena);
  Sonido.ruido(escena, 0.35, 0.18);  // Provisorio (tools/sonidos: anillo_fuego)
  escena.cameras.main.shake(120, 0.004);

  const cortar = () => {
    escena.events.off('update', actualizar);
    escena.events.off('shutdown', cortar);
    dibujo.destruir();
  };
  function actualizar() {
    const t = Math.min(1, (escena.time.now - inicio) / duracion);
    const r = radio * Math.min(1, (escena.time.now - inicio) / abre);
    dibujo.mover(ninja.x, ninja.y, r, t);
    if (escena.esFaseJugable() && ninja.active && !ninja.muerto) quemarAlrededor(escena, ninja, r, golpeados);
    if (t >= 1) cortar();
  }
  escena.events.on('update', actualizar);
  escena.events.once('shutdown', cortar);
}

// Provisorio: llamas animadas del fuego en círculo. mover(x, y, radio, t de 0 a 1)
function dibujarAnillo(escena) {
  const { llamas, vueltas } = CONFIG.ANILLO_FUEGO;
  const sprites = Array.from({ length: llamas }, () => escena.add.sprite(0, 0, 'llama').play('llama').setDepth(PROFUNDIDAD.NINJA + 1));
  return {
    mover(x, y, r, t) {
      const giro = t * vueltas * Math.PI * 2;
      const alfa = t > 0.7 ? (1 - t) / 0.3 : 1;
      sprites.forEach((s, i) => {
        const a = giro + (i * Math.PI * 2) / llamas;
        s.setPosition(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r)).setAlpha(alfa);
      });
    },
    destruir() { sprites.forEach(s => s.destroy()); }
  };
}

function quemarAlrededor(escena, ninja, r, golpeados) {
  const circulo = new Phaser.Geom.Circle(ninja.x, ninja.y, r);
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
    .filter(p => p.tipo !== 'bomba' && !p.sinParry && escena.proyectilGolpea(p, ninja))
    .forEach(p => golpear(p, () => escena.pararProyectil(ninja, p)));
  // El fantasma: como un golpe de katana o un pisotón, lo frena una sola vez y se enoja
  (escena.fantasmas || []).forEach(f => golpear(f, () => { if (!f.pisado && !f.enojado) f.serPisado(); }));
  // El compañero: lo empuja (con fuego amigo, lo golpea), como la katana
  escena.jugadores.filter(otro => otro !== ninja && !otro.eliminado).forEach(otro => golpear(otro));
}
