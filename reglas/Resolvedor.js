// Resolvedor.js
// Todo contacto que hace algo es un golpe, y acá se decide qué provoca según las reglas de la fase, el bando y la protección.
// Un golpe es { tipo, bando, duenio, fuenteX, daño, direccion, origen, empuje }:
//   tipo:      katana | proyectil | pisoton | explosion | contacto | trampa | llama | fantasma | boulder
//   lanza:     boulder nivel 2: el enemigo sale disparado como proyectil en vez de recibir el golpe
//   direccion: -1 o 1, para empujar con la fuerza propia de cada objetivo
//   arriba:    katana hacia arriba: empuja para arriba (FISICA.katanaArriba)
//   angulo:    katana en diagonal (FISICA.katanaDirigida): empuja en esa dirección
//   origen:    desde dónde empuja: los ítems se alejan de ese punto
//   empuje:    { vx, vy }, para los golpes que empujan distinto a cada objetivo (explosiones)
//   autor:     el enemigo que pegó (por contacto o con su proyectil): si mata, festeja
import { BANDO, CONFIG, FISICA } from '../config.js';
import { i18n } from '../i18n.js';
import { Sonido } from '../sistemas/Sonido.js';
import { GOLPE_AL_NINJA } from './Fases.js';
import { soltarLlave } from '../mundo/Rescate.js';
import { anotar, efecto as anotarPergamino } from '../sistemas/Registro.js';
import { golpearMalabar, puedeMalabar } from './Malabar.js';

// normal: lo aturden y lo dañan. invulnerable: lo aturden, pero no recibe daño. intocable: no le pasa nada.
export const PROTECCION = { NORMAL: 'normal', INVULNERABLE: 'invulnerable', INTOCABLE: 'intocable' };

export function crearGolpe(tipo, datos = {}) {
  return { tipo, bando: BANDO.JUGADORES, daño: CONFIG.DAÑO_GOLPE[tipo] ?? 0, ...datos };
}

function empujeDe(golpe, fuerza) {
  if (golpe.empuje) return golpe.empuje;
  if (golpe.arriba) {
    const { subida, lado } = FISICA.katanaArriba;
    return { vx: (golpe.direccion ?? 1) * fuerza.x * lado, vy: -subida };
  }
  if (golpe.angulo) {
    // En diagonal: entre el empuje de costado y el de arriba, según el ángulo
    const { subida, lado } = FISICA.katanaArriba;
    const t = Math.max(0, golpe.angulo) / 90;  // Hacia abajo (puntería asistida) empuja como de costado
    return { vx: (golpe.direccion ?? 1) * fuerza.x * (1 - t * (1 - lado)), vy: fuerza.y + (-subida - fuerza.y) * t };
  }
  return { vx: (golpe.direccion ?? 1) * fuerza.x, vy: fuerza.y };
}

function empujeDesde(origen, objetivo) {
  const { fuerza, subidaMinima } = FISICA.empujeItem;
  const angulo = Math.atan2(objetivo.y - origen.y, objetivo.x - origen.x);
  return { vx: Math.cos(angulo) * fuerza, vy: Math.min(subidaMinima, Math.sin(angulo) * fuerza) };
}

// Un proyectil o una explosión de un jugador solo golpea a un jugador si algún modificador lo permite.
// Con fuego amigo todo es negro y golpea a todos, incluido quien lo lanzó.
export function golpeaAliado(escena, golpe, ninja) {
  if (golpe.tipo !== 'proyectil' && golpe.tipo !== 'explosion' && golpe.tipo !== 'llama') return false;  // llama: el fuego azul
  const { fuegoAmigo, dañoPropio } = escena.modsGlobal;
  return fuegoAmigo || (golpe.duenio === ninja && dañoPropio);
}

function golpearNinja(escena, ninja, golpe) {
  const aliado = golpe.bando === ninja.bando;
  if (aliado && golpeaAliado(escena, golpe, ninja) && !ninja.muerto && !ninja.eliminado && escena.reglas.jugable) {
    anotarPergamino(escena, escena.modsGlobal.fuegoAmigo ? 'fuegoAmigo' : 'dañoPropio', { golpe: golpe.tipo, de: golpe.duenio ? golpe.duenio.indice + 1 : null }, ninja);
  }
  if (aliado && !golpeaAliado(escena, golpe, ninja)) {
    if (golpe.tipo === 'proyectil' || golpe.tipo === 'llama') return;
    const { vx, vy } = empujeDe(golpe, FISICA.empujeNinja);
    ninja.empujar(vx, vy);
    return;
  }
  const { reglas } = escena;
  if (!reglas.jugable || escena.modoDiosActivo) return;
  if (ninja.muerto || ninja.eliminado) return;

  // El fantasma es la excepción: mata en cualquier fase y no le importa el parpadeo tras un golpe o un pisotón,
  // que el jugador podría provocar a propósito. Solo respeta la caída al aparecer.
  const esFantasma = golpe.tipo === 'fantasma';
  if (esFantasma ? ninja.apareciendo : ninja.proteccion === PROTECCION.INTOCABLE) return;
  const efecto = esFantasma ? GOLPE_AL_NINJA.VIDA : reglas.golpeAlNinja;
  if (efecto === GOLPE_AL_NINJA.NADA) return;

  let muere = efecto === GOLPE_AL_NINJA.VIDA && !golpe.soloAturde && (esFantasma || ninja.proteccion === PROTECCION.NORMAL);
  anotarGolpe(escena, ninja, golpe, muere);
  // Pergamino: el escudo se gasta y salva de una muerte. Al fantasma no le importa.
  if (muere && !esFantasma && ninja.mods.escudos > 0) {
    ninja.mods.escudos--;
    anotarPergamino(escena, 'escudo', { quedan: ninja.mods.escudos }, ninja);
    escena.mostrarTextoFlotante(ninja.x, ninja.y - 16, i18n.t('escudo_usado'), '#93C5FD');
    muere = false;
  }

  if (muere) {
    // Sale despedido, atraviesa el escenario y cae fuera de la pantalla: recién ahí pierde la vida (jugadorCayoFuera)
    ninja.morir(golpe.fuenteX);
    if (golpe.autor && golpe.autor.active && golpe.autor.festejar) golpe.autor.festejar();
    escena.cameras.main.shake(250, 0.012);
    escena.alMorirNinja(ninja);
  } else if (ninja.aplicarDaño(golpe.fuenteX)) {
    escena.cameras.main.shake(150, 0.008);
    escena.mostrarTextoFlotante(ninja.x, ninja.y, i18n.t('ouch'), '#EF4444');
  } else {
    return;
  }
  if (reglas.hayTalismanes) escena.perderTalismanes(ninja);
  soltarLlave(escena, ninja);  // Rescate: quien lleva la llave la suelta
}

// Para el registro de la partida: qué le pegó y dónde estaban los dos cuerpos (este cuadro y el anterior)
function anotarGolpe(escena, ninja, golpe, muere) {
  const caja = (b) => b ? { x: Math.round(b.x), arriba: Math.round(b.top), abajo: Math.round(b.bottom), ancho: b.width, alto: b.height, arribaAntes: Math.round(b.prev.y), vy: Math.round(b.velocity.y) } : null;
  const autor = golpe.autor;
  anotar(escena, muere ? 'golpe que mata' : 'golpe', {
    golpe: golpe.tipo, de: autor && autor.texture ? autor.texture.key : null, fuenteX: Math.round(golpe.fuenteX ?? 0),
    proteccion: ninja.proteccion, ninjaCaja: caja(ninja.body), autorCaja: autor && autor.body ? caja(autor.body) : null,
    autorEstado: autor ? { aturdido: !!autor.aturdido, enfurecido: !!autor.enfurecido } : null
  }, ninja);
}

function golpearEnemigo(escena, enemigo, golpe) {
  if (enemigo.muerto || enemigo.intocable || golpe.bando === enemigo.bando) return;
  // Ya sin vida, saliendo en la curva de muerte: solo otro katanazo (el doble toque) lo puede agarrar (reglas/Malabar.js)
  if (enemigo.malabar && enemigo.malabar.muriendo && golpe.tipo !== 'katana') return;
  // Pergamino: el primer demonio del nivel tiene un escudo que se rompe con el primer golpe
  if (enemigo.escudo) {
    enemigo.romperEscudo();
    escena.efectoChispas(enemigo.x, enemigo.y, 0x93c5fd);
    return;
  }
  // Samurái: hasta que no está aturdido, la katana rebota y lo demás solo lo aturde
  if (enemigo.config.necesitaStun && !enemigo.aturdido) {
    if (golpe.tipo === 'katana') {
      Sonido.efecto(escena, 'snd-parry', 0.5, { rate: 0.7 });
      escena.efectoChispas(enemigo.x, enemigo.y, 0xffffff);
      if (golpe.duenio) golpe.duenio.empujar(-(golpe.direccion ?? 1) * 150, -100);
      return;
    }
    const { vx, vy } = empujeDe(golpe, FISICA.empujeEnemigo);
    enemigo.aturdir(enemigo.config.duracionStun, golpe.tipo === 'pisoton' ? 0 : vx, golpe.tipo === 'pisoton' ? 100 : vy);
    escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
    return;
  }
  // Malabar: el katanazo a un enemigo chico deja abierto el doble toque que empieza el combo (reglas/Malabar.js)
  if (puedeMalabar(escena, enemigo, golpe)) {
    golpearMalabar(escena, enemigo, golpe, empujeDe(golpe, FISICA.empujeEnemigo));
    return;
  }
  if (golpe.lanza) {
    escena.lanzarEnemigo(enemigo, golpe);
    return;
  }
  if (escena.reglas.enemigosVulnerables && !golpe.soloAturde) {
    enemigo.hp -= golpe.daño;
    if (enemigo.hp <= 0) {
      escena.matarEnemigo(enemigo, golpe.duenio);
      return;
    }
  }
  // Pisado y vivo (en la Recolección): se hunde y queda aturdido
  if (golpe.tipo === 'pisoton') {
    enemigo.alSerPisado();
    enemigo.inmuneStun = escena.modsGlobal.enemigosInmunesStun;
    enemigo.aturdir(enemigo.config.duracionStun, 0, enemigo.body.velocity.y);
    escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
    return;
  }
  const { vx, vy } = empujeDe(golpe, FISICA.empujeEnemigo);
  enemigo.inmuneStun = escena.modsGlobal.enemigosInmunesStun;
  enemigo.aturdir(enemigo.config.duracionStun, vx, vy);
  if (golpe.tipo !== 'explosion') {
    Sonido.efecto(escena, 'snd-parry', 0.35);
    escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
  }
}

// Un ítem empujado pasa a ser un proyectil de quien lo empujó, hasta que frena. No se tiñe: lleva aura y estela.
function lanzarItem(escena, item, golpe) {
  const { vx, vy } = golpe.empuje ?? empujeDesde(golpe.origen, item);
  item.setVelocity(vx, vy);
  item.lanzador = golpe.duenio ?? null;
  item.lanzadoEn = escena.time.now;
  item.fuegoDejado = false;  // Fuego azul: lo deja el primer toque con el piso de cada empujón
  item.golpeados = new Set();
  item.choques = 0;  // Cada empujón cuenta de nuevo los choques que lo rompen (FISICA.itemLetal.rompeEn)
  // Letal por unos rebotes o un rato (FISICA.itemLetal); lo lleva la escena (contarRebotesItem).
  // Los rebotes de más de quien lo empuja (pergamino 'rebotes') también cuentan, y cada uno suma su parte del rato
  const { activo, rebotes, duracion } = FISICA.itemLetal;
  const extra = (golpe.duenio && golpe.duenio.mods && golpe.duenio.mods.rebotesExtra) || 0;
  item.letal = true;
  item.rebotesLetales = activo ? rebotes + extra : Infinity;
  item.rebotesExtraLetales = activo ? extra : 0;
  item.letalHasta = activo ? escena.time.now + duracion * (1 + extra / Math.max(1, rebotes)) : Infinity;
  item.tocaba = true;  // Si sale desde el piso, eso no cuenta como rebote
}

// Ítem empujado que ya no es letal: golpea, pero solo aturde
export const itemLetal = (item) => itemLanzado(item) && item.letal !== false;

export const itemLanzado = (item) =>
  !!item.lanzador && Math.hypot(item.body.velocity.x, item.body.velocity.y) >= FISICA.velocidadItemLanzado;

// Sin bando: talismanes y monedas
export function resolverGolpe(escena, objetivo, golpe) {
  // Sin nadie en pie, lo de los jugadores que sigue en juego solo aturde (si moriste primero, perdiste)
  if (golpe.bando === BANDO.JUGADORES && objetivo.bando !== BANDO.JUGADORES && escena.nadieEnPie && escena.nadieEnPie()) {
    golpe = { ...golpe, soloAturde: true };
  }
  if (objetivo.esJefe) {
    if (!golpe.soloAturde) objetivo.recibirDaño(golpe.daño);
  } else if (objetivo.bando === BANDO.DEMONIOS) {
    golpearEnemigo(escena, objetivo, golpe);
  } else if (objetivo.bando === BANDO.JUGADORES) {
    golpearNinja(escena, objetivo, golpe);
  } else {
    lanzarItem(escena, objetivo, golpe);
  }
}
