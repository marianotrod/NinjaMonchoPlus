// Malabar.js
// Combos en el aire con la katana (FISICA.malabar). El primer katanazo es un golpe común: le saca vida; si lo mata sale
// volando en la curva de muerte (arriba y en diagonal, lejos de Moncho, atravesando el escenario) y si no, sale empujado
// y aturdido. Un segundo katanazo antes de 'dobleToque' ms lo agarra (aunque el tajo no lo alcance de lleno: basta que
// esté a 'agarre' px) y empieza el combo: Moncho y el enemigo son una unidad (el enemigo, pegado delante, sin física
// propia, y Moncho choca con el escenario con el ancho de los dos; solo pega y hace sus saltitos). Los golpes del combo
// le siguen sacando vida, pero quedarse sin vida no lo corta: solo llegar a 'golpes', y ahí, en la Cacería, sale
// disparado como proyectil del jugador. Si se corta antes (pasan 'ventana' ms sin pegar, lo suelta, pega a otro), sin
// vida cae en la curva de muerte y con vida queda aturdido. En la Recolección no pierde vida: termina aturdido.
// Dos modos: empezado en el piso, el combo no sube (Moncho avanza un poco con cada golpe; al completarlo sale casi
// horizontal); con el tajo hacia arriba (o si Moncho se queda sin piso más que el coyote) pasa a ser aéreo: sube y
// sigue el juggle. En el aire, el tajo hacia abajo es el remate: el enemigo baja como proyectil y al tocar el piso suelta
// la onda de la caída pesada (más grande cuanto más cayó) y se desintegra.
import { FISICA, MUNDO } from '../config.js';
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
  if (escena.reglas.enemigosVulnerables && !golpe.soloAturde) enemigo.hp -= golpe.daño;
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
    if (malabar.fisica) enemigo.body.setGravityY(FISICA.gravedadJugador);
    else malabar.fisica = enemigo.tomarFisicaDeGolpe();
    malabar.muriendo = false;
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
  const subida = accion === 'lanzar' ? FISICA.malabar.lanzador.subida : (accion === 'saltito' ? FISICA.malabar.saltito : 0);
  enemigo.reaturdir(Math.max(enemigo.config.duracionStun, ventana * 2), 0, malabar.unido ? 0 : -subida);
  if (!malabar.unido && ninja && ninja.body) unir(escena, ninja, enemigo);
  if (accion === 'remate') terminarMalabar(escena, enemigo, 'remate');
  else if (malabar.golpes >= golpes) terminarMalabar(escena, enemigo, 'golpes');
}

// El golpe común: sin vida, sale en la curva de muerte (todavía en juego hasta que pase el doble toque, para poder
// agarrarlo; no choca con el escenario ni daña); con vida, empujado y aturdido como siempre
function primerGolpe(escena, enemigo, ninja, direccion, empuje) {
  const { dobleToque, muerte } = FISICA.malabar;
  const ahora = escena.time.now;
  // El último de la Cacería muere en el acto (no hay a quién más pegarle: el nivel se completa enseguida)
  if (enemigo.hp <= 0 && escena.reglas.cuentaBajas && escena.enemigos.countActive(true) <= 1 && escena.enemigosPorAparecer <= 0) {
    const { vx, vy } = curvaDeMuerte(enemigo, ninja, direccion);
    escena.matarEnemigo(enemigo, ninja, { vx, vy, gravedad: muerte.gravedad });
    return;
  }
  const malabar = enemigo.malabar = { golpes: 1, despego: false, duenio: ninja, direccion, desde: ahora, hasta: ahora + dobleToque, fisica: null };
  if (ninja) ninja.malabarPendiente = enemigo;
  if (enemigo.hp <= 0) {
    malabar.muriendo = true;
    malabar.fisica = enemigo.tomarFisicaDeGolpe(muerte.gravedad);
    const { vx, vy } = curvaDeMuerte(enemigo, ninja, direccion);
    enemigo.reaturdir(Math.max(enemigo.config.duracionStun, dobleToque * 2), vx, vy);
  } else {
    enemigo.inmuneStun = escena.modsGlobal.enemigosInmunesStun;
    enemigo.reaturdir(enemigo.config.duracionStun, empuje ? empuje.vx : direccion * FISICA.empujeEnemigo.x, empuje ? empuje.vy : FISICA.empujeEnemigo.y);
  }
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

function unir(escena, ninja, enemigo) {
  const dir = ninja.flipX ? -1 : 1;
  const nb = ninja.body, eb = enemigo.body;
  const { acercarse } = FISICA.malabar;
  // Moncho va hasta el enemigo: su centro a un tile detrás del enemigo, con los pies a la altura de los del enemigo
  // En el combo de piso, Moncho no sube: va de costado y el enemigo baja a su altura al pegarse
  const destino = { x: eb.center.x - dir * MUNDO.tile, abajo: enemigo.malabar.modo === 'piso' ? nb.bottom : eb.bottom };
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
  if (!ninja.body) return;
  ninja.body.setSize(combo.cuerpo.w, combo.cuerpo.h, false);
  ninja.body.setOffset(combo.cuerpo.ox, combo.cuerpo.oy);
}

// Cada cuadro, desde el enemigo: unido, va pegado a Moncho; suelto (un solo golpe, o sin lugar para unirse), desde el
// segundo golpe cae despacito como Moncho y con uno solo hace la curva entera y cae. Se corta si se acabó la ventana,
// si suelto tocó el piso después de despegar, o si Moncho deja de estar libre (lo golpearon, murió)
export function seguirMalabar(escena, enemigo) {
  const { malabar } = enemigo;
  if (malabar.unido) {
    const ninja = malabar.duenio;
    const libre = ninja && ninja.body && ninja.active && ninja.combo && ninja.combo.enemigo === enemigo && !ninja.combo.suelta
      && !ninja.aturdido && !ninja.muerto && !ninja.eliminado && !ninja.rodando;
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
  if (!enPiso && malabar.golpes >= 2 && enemigo.body.velocity.y > caidaFlotando) enemigo.setVelocityY(caidaFlotando);
  if (malabar.golpes === 1) {
    // El golpe común: pasado el doble toque termina (sale de la curva de muerte o sigue aturdido)
    if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'golpe');
    return;
  }
  if (malabar.modo === 'piso' && malabar.duenio && malabar.duenio.body) sinPiso(escena, malabar, malabar.duenio.body);
  if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'ventana');
  else if (malabar.modo !== 'piso' && malabar.despego && enPiso) terminarMalabar(escena, enemigo, 'piso');
}

// El combo de piso pasa a aéreo si Moncho se queda sin piso más que el coyote (FISICA.coyote: se pasó de un borde)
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
  if (unido) {
    if (enemigo.body) enemigo.body.moves = true;
    if (duenio && duenio.combo && duenio.combo.enemigo === enemigo) soltarUnidad(duenio);
  }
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
  const sinVida = escena.reglas.enemigosVulnerables && enemigo.hp <= 0;
  if (porQue === 'remate') {
    // Baja como proyectil (golpea a lo que encuentra) y al tocar el piso suelta la onda (NinjaMonchoScene.impactoRemate)
    const { velocidad: abajo, lado } = FISICA.malabar.remate;
    escena.lanzarEnemigo(enemigo, { duenio, direccion }, { vx: direccion * lado, vy: abajo, duracion: FISICA.itemLetal.duracion, remate: { desdeY: enemigo.body.bottom } });
  } else if (golpes === 1) {
    // El golpe común: si lo mató, sigue la misma curva como cuerpo; si no, queda aturdido como estaba
    if (sinVida) escena.matarEnemigo(enemigo, duenio, cuerpoQueSigue(enemigo));
  } else if (!completo && sinVida) {
    // Combo cortado sin vida: cae en la curva de muerte
    const { vx: cx, vy: cy } = curvaDeMuerte(enemigo, duenio, direccion);
    escena.matarEnemigo(enemigo, duenio, { vx: cx, vy: cy, gravedad: FISICA.malabar.muerte.gravedad });
  } else if (!completo) {
    // Combo cortado con vida (o en la Recolección): sale como de un katanazo común y queda aturdido
    const { x, y } = FISICA.empujeEnemigo;
    enemigo.reaturdir(enemigo.config.duracionStun, direccion * x, y);
  } else if (escena.reglas.enemigosVulnerables) {
    // Un proyectil más: vuela como una moneda empujada por la katana (NinjaMonchoScene.lanzarEnemigo)
    escena.lanzarEnemigo(enemigo, { duenio, direccion: Math.sign(vx) || direccion }, { vx, vy, duracion: FISICA.itemLetal.duracion, comoMoneda: { rebote: salida.rebote } });
  } else {
    // En la Recolección no hace lío: sale como de un katanazo común, hacia el mismo lado, y queda aturdido
    const { x, y } = FISICA.empujeEnemigo;
    enemigo.reaturdir(enemigo.config.duracionStun, (Math.sign(vx) || direccion) * x, y);
  }
}

// Para que el cuerpo siga la curva que traía el enemigo (Enemigo.dejarCuerpo)
function cuerpoQueSigue(enemigo) {
  return { vx: enemigo.body.velocity.x, vy: enemigo.body.velocity.y, gravedad: FISICA.malabar.muerte.gravedad };
}
