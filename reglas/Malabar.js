// Malabar.js
// Combos con la katana (FISICA.malabar). El primer katanazo es un golpe común: si lo deja sin vida, muere en el acto
// (sale en la curva de muerte, arriba y en diagonal, lejos de Moncho, atravesando el escenario, y suma los puntos); un
// enemigo de 1 de vida no se puede jugglear. Si le queda vida, sale empujado sin aturdirse (en la Recolección, donde no
// pierde vida, sí queda aturdido) y durante 'dobleToque' ms otro katanazo (aunque no lo alcance de lleno: basta que esté
// a 'agarre' px, delante) empieza el combo. En el aire, Moncho y el enemigo son una unidad (el enemigo, pegado delante,
// sin física propia, y Moncho choca con el escenario con el ancho de los dos; solo pega y hace sus saltitos). Los golpes
// del combo le siguen sacando vida, pero quedarse sin vida no lo corta: solo llegar a 'golpes', y ahí, en la Cacería,
// sale disparado como proyectil del jugador. Si se corta antes (pasan 'ventana' ms sin pegar, lo suelta, pega a otro),
// cae desde donde está, sin saltar: sin vida muere (atraviesa el escenario) y con vida queda aturdido.
// Dos modos: empezado en el piso, el combo no sube ni forman bloque (cada uno con su física; con cada golpe el enemigo
// da un saltito chico y los dos avanzan; al completarlo sale casi horizontal); con el tajo hacia arriba, o si alguno se
// queda sin piso (Moncho más que el coyote, el enemigo cayendo por un borde), pasa a ser aéreo: se unen y sigue el
// juggle. En el aire, el tajo hacia abajo es el remate: el enemigo baja como proyectil y al tocar el piso suelta
// la onda de la caída pesada (más grande cuanto más cayó) y se desintegra.
import { FISICA, MUNDO } from '../config.js';
import { PROTECCION } from './Fases.js';
import { Sonido } from '../sistemas/Sonido.js';
import { anotar } from '../sistemas/Registro.js';

// Solo la katana, a enemigos de un tile que se dejan aturdir (el samurái sin aturdir para el golpe antes de llegar acá)
export function puedeMalabar(escena, enemigo, golpe) {
  if (!FISICA.malabar.activo || golpe.tipo !== 'katana' || !golpe.duenio) return false;
  if (enemigo.esJefe || enemigo.lanzado || enemigo.inmuneStun || escena.modsGlobal.enemigosInmunesStun || !enemigo.body) return false;
  return Math.max(enemigo.body.width, enemigo.body.height) <= MUNDO.tile;
}

// Un katanazo. empuje: el de un golpe común que no mata (Resolvedor.empujeDe). El primero es un golpe común que deja
// abierto el doble toque; los siguientes son el combo: lo levantan, lo mantienen aturdido y cuentan. Marca el golpe del
// combo para que el ninja haga su saltito
export function golpearMalabar(escena, enemigo, golpe, empuje) {
  const { golpes, ventana, dobleToque } = FISICA.malabar;
  const direccion = golpe.direccion ?? 1;
  const ninja = golpe.duenio;
  // Cambió de blanco: suelta al que llevaba (se corta su combo)
  if (ninja && ninja.combo && ninja.combo.enemigo !== enemigo && ninja.combo.enemigo.malabar) terminarMalabar(escena, ninja.combo.enemigo, 'cambio');
  if (enemigo.proteccion === PROTECCION.NORMAL && !golpe.soloAturde) enemigo.hp -= golpe.daño;
  Sonido.efecto(escena, 'snd-parry', 0.35, { rate: 1 + (enemigo.malabar ? enemigo.malabar.golpes : 0) * 0.08 });
  escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
  if (!enemigo.malabar) {
    primerGolpe(escena, enemigo, ninja, direccion, empuje);
    return;
  }
  const malabar = enemigo.malabar;
  const intencion = (ninja && ninja.tajoIntencion) || {};
  // Empieza el combo: cae como Moncho (con el mismo empujón hacen la misma curva) y choca otra vez con el escenario.
  // En el piso, el combo de piso (no sube); en el aire, el aéreo
  if (malabar.golpes === 1) {
    enemigo.retrocesoHasta = 0;
    malabar.fisica ??= enemigo.tomarFisicaDeGolpe();
    malabar.modo = ninja && ninja.body && (ninja.body.blocked.down || ninja.body.touching.down) ? 'piso' : 'aire';
    anotar(escena, 'malabar agarrado', { enemigo: enemigo.texture.key, ms: Math.round(escena.time.now - malabar.desde), modo: malabar.modo }, ninja);
  }
  Object.assign(malabar, { duenio: ninja, direccion, hasta: escena.time.now + ventana });
  malabar.golpes++;
  // Lo que hace Moncho con este golpe (accionMalabar, después de la atracción): el saltito del aéreo, el avance del de
  // piso, el lanzador o el saltito del remate
  let accion = malabar.modo === 'piso' ? 'avance' : 'saltito';
  if (malabar.modo === 'piso' && intencion.arriba) {
    malabar.modo = 'aire';
    accion = 'lanzar';
    anotar(escena, 'malabar lanzado arriba', { enemigo: enemigo.texture.key, golpes: malabar.golpes }, ninja);
  } else if (malabar.modo === 'aire' && intencion.abajo && malabar.golpes >= 2 && !(ninja.body.blocked.down || ninja.body.touching.down)) {
    accion = 'remate';
  }
  golpe.malabar = accion;
  const { lanzador, saltito, piso } = FISICA.malabar;
  const subida = accion === 'lanzar' ? lanzador.subida : (accion === 'saltito' ? saltito : (accion === 'avance' ? piso.saltito : 0));
  enemigo.reaturdir(Math.max(enemigo.config.duracionStun, ventana * 2), 0, malabar.unido ? 0 : -subida);
  // En el aire se unen (el lanzador, pegado en el lugar: suben juntos); en el piso cada uno sigue con lo suyo
  if (!malabar.unido && ninja && ninja.body && malabar.modo === 'aire') unir(escena, ninja, enemigo, accion === 'lanzar');
  // En el de piso también está en combo (solo pega y camina despacio), pero sin bloque: su cuerpo no cambia
  else if (malabar.modo === 'piso' && ninja && !ninja.combo) ninja.combo = { enemigo, cuerpo: null, dir: ninja.flipX ? -1 : 1, acercar: null };
  if (accion === 'remate') terminarMalabar(escena, enemigo, 'remate');
  else if (malabar.golpes >= golpes) terminarMalabar(escena, enemigo, 'golpes');
}

// El golpe común: sin vida muere en el acto, en la curva de muerte; con vida sale empujado ('retroceso' del empuje de
// un golpe común; sin aturdirse en la Cacería, en la Recolección aturdido) y queda abierto el doble toque. Mientras
// tanto cae como Moncho (en el aire no se le escapa: el saltarín, el que vuela)
function primerGolpe(escena, enemigo, ninja, direccion, empuje) {
  const { dobleToque, muerte, retroceso } = FISICA.malabar;
  const ahora = escena.time.now;
  if (enemigo.proteccion === PROTECCION.NORMAL && enemigo.hp <= 0) {
    const { vx, vy } = curvaDeMuerte(enemigo, ninja, direccion);
    escena.matarEnemigo(enemigo, ninja, { vx, vy, gravedad: muerte.gravedad });
    return;
  }
  enemigo.malabar = { golpes: 1, despego: false, duenio: ninja, direccion, desde: ahora, hasta: ahora + dobleToque, fisica: enemigo.tomarFisicaDeGolpe() };
  if (ninja) ninja.malabarPendiente = enemigo;
  enemigo.inmuneStun = escena.modsGlobal.enemigosInmunesStun;
  const vx = empuje.vx * retroceso, vy = empuje.vy * retroceso;
  if (enemigo.proteccion === PROTECCION.NORMAL) enemigo.retroceder(dobleToque, vx, vy);
  else enemigo.aturdir(enemigo.config.duracionStun, vx, vy);
}

// Arriba y en diagonal, del lado contrario a Moncho (FISICA.malabar.muerte)
function curvaDeMuerte(enemigo, ninja, direccion) {
  const { x, y } = FISICA.malabar.muerte;
  const lado = ninja && Math.abs(enemigo.x - ninja.x) >= 1 ? Math.sign(enemigo.x - ninja.x) : direccion;
  return { vx: lado * x, vy: y };
}

// El segundo toque: agarra al que el primero dejó abierto aunque el tajo no lo alcance de lleno (si sale volando, en un
// rato ya está lejos), si está del lado al que pega Moncho. Devuelve el enemigo si hay uno para agarrar
export function pendienteDeAgarrar(escena, ninja) {
  const enemigo = ninja.malabarPendiente;
  if (!enemigo) return null;
  const m = enemigo.malabar;
  if (!enemigo.active || enemigo.muerto || !m || m.golpes !== 1 || escena.time.now >= m.hasta) {
    ninja.malabarPendiente = null;
    return null;
  }
  // Solo del lado al que pega: a uno que quedó a su espalda no (Moncho cruzaba al otro lado para ponerse detrás)
  const delante = (enemigo.x - ninja.x) * (ninja.flipX ? -1 : 1) >= -2;
  return delante && Phaser.Math.Distance.Between(ninja.x, ninja.y, enemigo.x, enemigo.y) <= FISICA.malabar.agarre ? enemigo : null;
}

// Mientras dura, el enemigo cae como Moncho y no rebota (Enemigo.tomarFisicaDeGolpe: el saltarín tiene menos gravedad
// y rebota, los que vuelan no tienen gravedad): con el mismo empujón hacen la misma curva y suben juntos. Al terminar
// vuelve a la suya
// La unidad: el enemigo delante de Moncho, a un tile, con los pies a su altura. Con FISICA.malabar.acercarse (ms) es
// Moncho el que va hasta el enemigo (el enemigo queda donde está), si en ese lugar entra Moncho; si no (o con 0), el
// enemigo se pega a Moncho, si delante hay lugar (si no, sigue suelto). Moncho choca con el escenario con el ancho de
// los dos (de su espalda al frente del enemigo)
const libre = (escena, x, y, w, h) => !escena.physics.overlapRect(x + 1, y + 1, w - 2, h - 2, false, true)
  .some(b => !(b.gameObject && b.gameObject.esOneWay));

// enElLugar: se pega el enemigo a Moncho sin que Moncho vaya (el lanzador: salen juntos desde el piso)
function unir(escena, ninja, enemigo, enElLugar = false) {
  const dir = ninja.flipX ? -1 : 1;
  const nb = ninja.body, eb = enemigo.body;
  const acercarse = enElLugar ? 0 : FISICA.malabar.acercarse;
  // Moncho va hasta el enemigo: su centro a un tile detrás del enemigo, con los pies a la altura de los del enemigo
  const destino = { x: eb.center.x - dir * MUNDO.tile, abajo: eb.bottom };
  const va = acercarse > 0 && (eb.center.x - nb.center.x) * dir > 0 && libre(escena, destino.x - nb.width / 2, destino.abajo - nb.height, nb.width, nb.height);
  if (!va) {
    const ex = nb.center.x + dir * MUNDO.tile;
    if (!libre(escena, ex - eb.width / 2, nb.bottom - eb.height, eb.width, eb.height)) return;
  }
  const cuerpo = { w: nb.width, h: nb.height, ox: nb.offset.x, oy: nb.offset.y };
  const ancho = Math.round(cuerpo.w / 2 + MUNDO.tile + eb.width / 2);
  enemigo.malabar.unido = { dir, bajo: eb.bottom - enemigo.y };
  eb.moves = false;
  ninja.combo = { enemigo, cuerpo, dir, acercar: va ? { ...destino, hasta: escena.time.now + acercarse } : null };
  nb.setSize(ancho, cuerpo.h, false);
  nb.setOffset(dir > 0 ? cuerpo.ox : cuerpo.ox + cuerpo.w - ancho, cuerpo.oy);
  ponerEnUnidad(enemigo);
  anotar(escena, 'malabar unido', { enemigo: enemigo.texture.key }, ninja);
}

// Cada cuadro: el enemigo donde le toca en la unidad (después de la física: Moncho ya se movió)
function ponerEnUnidad(enemigo) {
  const ninja = enemigo.malabar.duenio;
  const { dir, bajo } = enemigo.malabar.unido;
  const nb = ninja.body;
  if (ninja.combo.acercar) return;  // Moncho todavía va hacia él: el enemigo espera donde está
  const { w } = ninja.combo.cuerpo;
  const centroMoncho = nb.x + (dir > 0 ? w / 2 : nb.width - w / 2);
  enemigo.body.reset(centroMoncho + dir * MUNDO.tile, nb.bottom - bajo);
}

// Moncho vuelve a su cuerpo y a sus poderes
export function soltarUnidad(ninja) {
  const combo = ninja.combo;
  if (!combo) return;
  ninja.combo = null;
  if (!ninja.body || !combo.cuerpo) return;  // El de piso no cambia el cuerpo
  ninja.body.setSize(combo.cuerpo.w, combo.cuerpo.h, false);
  ninja.body.setOffset(combo.cuerpo.ox, combo.cuerpo.oy);
}

// Cada cuadro, desde el enemigo: unido, va pegado a Moncho; suelto (un solo golpe, o sin lugar para unirse), desde el
// segundo golpe cae despacito como Moncho y con uno solo hace la curva entera y cae. Se corta si se acabó la ventana,
// si suelto tocó el piso después de despegar, o si Moncho deja de estar libre (lo golpearon, murió)
export function seguirMalabar(escena, enemigo) {
  const { malabar } = enemigo;
  // Moncho sigue en el combo (no lo soltó, no lo golpearon)
  const ninja = malabar.duenio;
  const libre = ninja && ninja.body && ninja.active && ninja.combo && ninja.combo.enemigo === enemigo && !ninja.combo.suelta
    && !ninja.aturdido && !ninja.muerto && !ninja.eliminado && !ninja.rodando;
  if (malabar.unido) {
    if (!libre) terminarMalabar(escena, enemigo, 'suelto');
    else if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'ventana');
    else {
      sinPiso(escena, malabar, ninja.body);
      ponerEnUnidad(enemigo);
    }
    return;
  }
  const enPiso = enemigo.body.blocked.down || enemigo.body.touching.down;
  if (!enPiso) malabar.despego = true;
  const { caidaFlotando } = FISICA.malabar;
  if (!enPiso && malabar.golpes >= 2 && malabar.modo !== 'piso' && enemigo.body.velocity.y > caidaFlotando) enemigo.setVelocityY(caidaFlotando);
  if (malabar.golpes === 1) {
    // El golpe común: pasado el doble toque ya no se lo puede agarrar
    if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'golpe');
    return;
  }
  if (malabar.modo === 'piso' && !libre) {
    terminarMalabar(escena, enemigo, 'suelto');
    return;
  }
  if (malabar.modo === 'piso') seguirEnPiso(escena, enemigo);
  if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'ventana');
  else if (malabar.modo !== 'piso' && malabar.despego && enPiso) terminarMalabar(escena, enemigo, 'piso');
}

// El combo de piso: el enemigo va delante de Moncho, a un tile, por su cuenta (lo frena una pared, cae por un borde).
// Pasa a aéreo (y se unen) si Moncho se queda sin piso más que el coyote o si el enemigo cae por debajo de sus pies
function seguirEnPiso(escena, enemigo) {
  const { malabar } = enemigo;
  const ninja = malabar.duenio;
  if (!ninja || !ninja.body || !ninja.active) return;
  const nb = ninja.body, eb = enemigo.body;
  const dir = ninja.flipX ? -1 : 1;
  const objetivo = nb.center.x + dir * MUNDO.tile;
  // Lo que se mueve Moncho más lo que le falta para llegar (sin eso queda atrasado cuando Moncho camina)
  enemigo.setVelocityX(Phaser.Math.Clamp(nb.velocity.x + (objetivo - eb.center.x) * 12, -FISICA.velocidadCarrera, FISICA.velocidadCarrera));
  sinPiso(escena, malabar, nb);
  if (malabar.modo === 'piso' && eb.bottom > nb.bottom + MUNDO.tile / 2) malabar.modo = 'aire';
  if (malabar.modo === 'aire' && !malabar.unido) unir(escena, ninja, enemigo);
}

function sinPiso(escena, malabar, cuerpo) {
  if (malabar.modo !== 'piso') return;
  if (cuerpo.blocked.down || cuerpo.touching.down) {
    malabar.sinPisoDesde = null;
    return;
  }
  malabar.sinPisoDesde ??= escena.time.now;
  if (escena.time.now - malabar.sinPisoDesde >= FISICA.coyote) malabar.modo = 'aire';
}

// Lo que hace Moncho con cada golpe del combo (después de la atracción, que si no lo pisa). Soltar el salto no lo corta.
//   saltito (aéreo): sube con el enemigo y después flota un rato (cae despacito: Ninja, caidaFlotando)
//   avance (de piso): un empujoncito hacia adelante (lo frena una pared, por la colisión)
//   lanzar (el tajo hacia arriba en el de piso): sube fuerte con el enemigo pegado; desde ahí, aéreo
//   remate (el tajo hacia abajo en el aéreo): un saltito chico mientras el enemigo baja
export function accionMalabar(ninja, accion) {
  const { saltito, flota, piso, lanzador, remate } = FISICA.malabar;
  const ahora = ninja.sceneRef.time.now;
  ninja.saltoCortable = false;
  if (accion === 'avance') {
    ninja.setVelocityX((ninja.flipX ? -1 : 1) * piso.avance);
  } else if (accion === 'lanzar') {
    ninja.setVelocityY(-lanzador.subida);
    ninja.flotarHasta = 0;
  } else if (accion === 'remate') {
    ninja.setVelocityY(Math.min(ninja.body.velocity.y, -remate.subidaMoncho));
    ninja.flotarHasta = ahora + flota;
  } else {
    ninja.setVelocityY(Math.min(ninja.body.velocity.y, -saltito));
    ninja.flotarHasta = ahora + flota;
  }
}

function terminarMalabar(escena, enemigo, porQue) {
  const { duenio, golpes, fisica, unido, modo } = enemigo.malabar;
  // Unidos, sale alejándose de Moncho (hacia donde estaba pegado)
  const direccion = unido ? unido.dir : enemigo.malabar.direccion;
  enemigo.malabar = null;
  if (unido && enemigo.body) enemigo.body.moves = true;
  if (duenio && duenio.combo && duenio.combo.enemigo === enemigo) soltarUnidad(duenio);
  enemigo.devolverFisica(fisica);
  const { velocidad, salida } = FISICA.malabar;
  // Un poco en diagonal hacia adelante, del lado al que pegó (siempre igual: se puede prever adónde va)
  const angulo = Phaser.Math.DegToRad(modo === 'piso' ? FISICA.malabar.piso.angulo : salida.angulo);
  const vx = Math.cos(angulo) * velocidad * direccion;
  const vy = -Math.sin(angulo) * velocidad;
  const desde = duenio && duenio.body ? duenio.body.center : null;
  const relativo = desde ? { dx: Math.round(enemigo.body.center.x - desde.x), dy: Math.round(enemigo.body.center.y - desde.y) } : {};
  anotar(escena, 'malabar', { golpes, corte: porQue, enemigo: enemigo.texture.key, ...relativo, evy: Math.round(enemigo.body.velocity.y) }, duenio);
  if (duenio && duenio.malabarPendiente === enemigo) duenio.malabarPendiente = null;
  const completo = golpes >= FISICA.malabar.golpes;
  const sinVida = enemigo.proteccion === PROTECCION.NORMAL && enemigo.hp <= 0;
  if (porQue === 'remate') {
    // Baja como proyectil (golpea a lo que encuentra) y al tocar el piso suelta la onda (NinjaMonchoScene.impactoRemate)
    const { velocidad: abajo, lado } = FISICA.malabar.remate;
    escena.lanzarEnemigo(enemigo, { duenio, direccion }, { vx: direccion * lado, vy: abajo, duracion: FISICA.itemLetal.duracion, remate: { desdeY: enemigo.body.bottom } });
  } else if (golpes === 1) {
    // El golpe común: pasó el doble toque sin agarrarlo; sigue con lo suyo
  } else if (!completo && sinVida) {
    // Combo cortado sin vida: cae desde donde está, sin saltar, atravesando el escenario
    escena.matarEnemigo(enemigo, duenio, { vx: 0, vy: 0, gravedad: FISICA.malabar.muerte.gravedad });
  } else if (!completo) {
    // Combo cortado con vida (o en la Recolección): cae desde donde está y queda aturdido
    enemigo.reaturdir(enemigo.config.duracionStun, 0, 0);
  } else if (enemigo.proteccion === PROTECCION.NORMAL) {
    // Un proyectil más: vuela como una moneda empujada por la katana (NinjaMonchoScene.lanzarEnemigo)
    escena.lanzarEnemigo(enemigo, { duenio, direccion: Math.sign(vx) || direccion }, { vx, vy, duracion: FISICA.itemLetal.duracion, comoMoneda: { rebote: salida.rebote } });
  } else {
    // En la Recolección no hace lío: sale como de un katanazo común, hacia el mismo lado, y queda aturdido
    const { x, y } = FISICA.empujeEnemigo;
    enemigo.reaturdir(enemigo.config.duracionStun, (Math.sign(vx) || direccion) * x, y);
  }
}

