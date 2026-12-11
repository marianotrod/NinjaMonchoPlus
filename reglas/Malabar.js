// Malabar.js
// Combos en el aire con la katana (FISICA.malabar): el golpe levanta al enemigo chico en vez de despacharlo, y mientras
// se le siga pegando queda en el aire. Desde el segundo golpe, Moncho y el enemigo son una unidad: el enemigo, pegado
// delante, sin física propia, y Moncho choca con el escenario con el ancho de los dos; solo pega (y hace sus saltitos).
// Pegarle a otro enemigo suelta al que llevaba. Si se completa el combo ('golpes'), en la Cacería sale disparado un poco en
// diagonal hacia adelante como proyectil del jugador (y muere al frenar); si se corta antes, muere ahí nomás, como de un
// katanazo común. En la Recolección, al cortarse o completarse, sale como de un katanazo común y queda aturdido.
import { FISICA, MUNDO } from '../config.js';
import { Sonido } from '../sistemas/Sonido.js';
import { anotar } from '../sistemas/Registro.js';

// Solo la katana, a enemigos de un tile que se dejan aturdir (el samurái sin aturdir para el golpe antes de llegar acá)
export function puedeMalabar(escena, enemigo, golpe) {
  if (!FISICA.malabar.activo || golpe.tipo !== 'katana' || !golpe.duenio) return false;
  if (enemigo.esJefe || enemigo.lanzado || enemigo.inmuneStun || escena.modsGlobal.enemigosInmunesStun || !enemigo.body) return false;
  return Math.max(enemigo.body.width, enemigo.body.height) <= MUNDO.tile;
}

// Un golpe más: lo levanta, lo mantiene aturdido y cuenta. Marca el golpe para que el ninja haga su saltito
export function golpearMalabar(escena, enemigo, golpe) {
  const { golpes, ventana, lado } = FISICA.malabar;
  const direccion = golpe.direccion ?? 1;
  const ninja = golpe.duenio;
  // Cambió de blanco: suelta al que llevaba (se corta su combo)
  if (ninja && ninja.combo && ninja.combo.enemigo !== enemigo && ninja.combo.enemigo.malabar) terminarMalabar(escena, ninja.combo.enemigo, 'cambio');
  const malabar = enemigo.malabar ?? (enemigo.malabar = { golpes: 0, despego: false, fisica: enemigo.tomarFisicaDeGolpe() });
  Object.assign(malabar, { duenio: ninja, direccion, hasta: escena.time.now + ventana });
  malabar.golpes++;
  golpe.malabar = true;
  enemigo.reaturdir(Math.max(enemigo.config.duracionStun, ventana * 2), malabar.unido ? 0 : direccion * lado, malabar.unido ? 0 : -FISICA.malabar.saltito);
  if (!malabar.unido && malabar.golpes >= 2 && ninja && ninja.body) unir(escena, ninja, enemigo);
  Sonido.efecto(escena, 'snd-parry', 0.35, { rate: 1 + malabar.golpes * 0.08 });
  escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
  if (malabar.golpes >= golpes) terminarMalabar(escena, enemigo, 'golpes');
}

// Mientras dura, el enemigo cae como Moncho y no rebota (Enemigo.tomarFisicaDeGolpe: el saltarín tiene menos gravedad
// y rebota, los que vuelan no tienen gravedad): con el mismo empujón hacen la misma curva y suben juntos. Al terminar
// vuelve a la suya
// La unidad: el enemigo pegado delante de Moncho, a un tile, con los pies a su altura. Solo si ahí hay lugar (si no,
// sigue suelto). Moncho choca con el escenario con el ancho de los dos (de su espalda al frente del enemigo)
function unir(escena, ninja, enemigo) {
  const dir = ninja.flipX ? -1 : 1;
  const nb = ninja.body, eb = enemigo.body;
  const ex = nb.center.x + dir * MUNDO.tile;
  const ocupado = escena.physics.overlapRect(ex - eb.width / 2 + 1, nb.bottom - eb.height + 1, eb.width - 2, eb.height - 2, false, true)
    .some(b => !(b.gameObject && b.gameObject.esOneWay));
  if (ocupado) return;
  const cuerpo = { w: nb.width, h: nb.height, ox: nb.offset.x, oy: nb.offset.y };
  const ancho = Math.round(cuerpo.w / 2 + MUNDO.tile + eb.width / 2);
  enemigo.malabar.unido = { dir, bajo: eb.bottom - enemigo.y };
  eb.moves = false;
  ninja.combo = { enemigo, cuerpo, dir };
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
    else ponerEnUnidad(enemigo);
    return;
  }
  const enPiso = enemigo.body.blocked.down || enemigo.body.touching.down;
  if (!enPiso) malabar.despego = true;
  const { caidaFlotando } = FISICA.malabar;
  if (!enPiso && malabar.golpes >= 2 && enemigo.body.velocity.y > caidaFlotando) enemigo.setVelocityY(caidaFlotando);
  if (escena.time.now >= malabar.hasta) terminarMalabar(escena, enemigo, 'ventana');
  else if (malabar.despego && enPiso) terminarMalabar(escena, enemigo, 'piso');
}

// El saltito del ninja con cada golpe, también desde el piso: sube con el enemigo (después de la atracción, que si no
// lo pisa). Después flota un rato: cae despacito (Ninja: caidaFlotando). Soltar el salto no lo corta
export function saltitoMalabar(ninja) {
  ninja.setVelocityY(Math.min(ninja.body.velocity.y, -FISICA.malabar.saltito));
  ninja.saltoCortable = false;
  ninja.flotarHasta = ninja.sceneRef.time.now + FISICA.malabar.flota;
}

function terminarMalabar(escena, enemigo, porQue) {
  const { duenio, golpes, fisica, unido } = enemigo.malabar;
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
  const angulo = Phaser.Math.DegToRad(salida.angulo);
  const vx = Math.cos(angulo) * velocidad * direccion;
  const vy = -Math.sin(angulo) * velocidad;
  const desde = duenio && duenio.body ? duenio.body.center : null;
  const relativo = desde ? { dx: Math.round(enemigo.body.center.x - desde.x), dy: Math.round(enemigo.body.center.y - desde.y) } : {};
  anotar(escena, 'malabar', { golpes, corte: porQue, enemigo: enemigo.texture.key, ...relativo, evy: Math.round(enemigo.body.velocity.y) }, duenio);
  const completo = golpes >= FISICA.malabar.golpes;
  if (escena.reglas.enemigosVulnerables && !completo) {
    // Combo cortado: muere (cae despedido, como todos)
    escena.matarEnemigo(enemigo, duenio);
  } else if (escena.reglas.enemigosVulnerables) {
    // Un proyectil más: vuela como una moneda empujada por la katana (NinjaMonchoScene.lanzarEnemigo)
    escena.lanzarEnemigo(enemigo, { duenio, direccion: Math.sign(vx) || direccion }, { vx, vy, duracion: FISICA.itemLetal.duracion, comoMoneda: { rebote: salida.rebote } });
  } else {
    // En la Recolección no hace lío: sale como de un katanazo común, hacia el mismo lado, y queda aturdido
    const { x, y } = FISICA.empujeEnemigo;
    enemigo.reaturdir(enemigo.config.duracionStun, (Math.sign(vx) || direccion) * x, y);
  }
}
