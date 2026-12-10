// Malabar.js
// Combos en el aire con la katana (FISICA.malabar): el golpe levanta al enemigo chico en vez de despacharlo, y mientras
// se le siga pegando queda en el aire. Al cortarse, en la Cacería sale disparado en la dirección de Moncho hacia él como
// proyectil del jugador (y muere al frenar); en la Recolección sale como de un katanazo común y queda aturdido.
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
  const malabar = enemigo.malabar ?? (enemigo.malabar = { golpes: 0, despego: false, gravedad: tomarGravedad(enemigo) });
  Object.assign(malabar, { duenio: golpe.duenio, direccion, hasta: escena.time.now + ventana });
  malabar.golpes++;
  golpe.malabar = true;
  enemigo.reaturdir(Math.max(enemigo.config.duracionStun, ventana * 2), direccion * lado, -FISICA.malabar.saltito);
  Sonido.efecto(escena, 'snd-parry', 0.35, { rate: 1 + malabar.golpes * 0.08 });
  escena.efectoChispas(enemigo.x, enemigo.y, 0x7dd3fc);
  if (malabar.golpes >= golpes) terminarMalabar(escena, enemigo, 'golpes');
}

// Mientras dura, el enemigo cae como Moncho (el saltarín tiene menos gravedad, los que vuelan no tienen): con el mismo
// empujón hacen la misma curva y suben juntos. Al terminar vuelve a la suya
function tomarGravedad(enemigo) {
  const { body } = enemigo;
  const suya = { cae: body.allowGravity, extra: body.gravity.y };
  body.setAllowGravity(true);
  body.setGravityY(FISICA.gravedadJugador);
  return suya;
}

function devolverGravedad(enemigo, { cae, extra }) {
  if (!enemigo.body) return;
  enemigo.body.setAllowGravity(cae);
  enemigo.body.setGravityY(extra);
}

// Cada cuadro, desde el enemigo: cae despacito como Moncho (suben juntos), y se corta si se acabó la ventana o si tocó
// el piso después de despegar
export function seguirMalabar(escena, enemigo) {
  const { malabar } = enemigo;
  const enPiso = enemigo.body.blocked.down || enemigo.body.touching.down;
  if (!enPiso) malabar.despego = true;
  const { caidaFlotando } = FISICA.malabar;
  if (!enPiso && enemigo.body.velocity.y > caidaFlotando) enemigo.setVelocityY(caidaFlotando);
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
  const { duenio, direccion, golpes, gravedad } = enemigo.malabar;
  enemigo.malabar = null;
  devolverGravedad(enemigo, gravedad);
  const { velocidad, duracion } = FISICA.malabar;
  // De Moncho hacia el enemigo; sin Moncho, hacia donde iba el último golpe
  const desde = duenio && duenio.body ? duenio.body.center : null;
  const angulo = desde ? Math.atan2(enemigo.body.center.y - desde.y, enemigo.body.center.x - desde.x) : (direccion < 0 ? Math.PI : 0);
  const vx = Math.cos(angulo) * velocidad;
  const vy = Math.sin(angulo) * velocidad;
  anotar(escena, 'malabar', { golpes, corte: porQue, enemigo: enemigo.texture.key }, duenio);
  if (escena.reglas.enemigosVulnerables) {
    escena.lanzarEnemigo(enemigo, { duenio, direccion: Math.sign(vx) || direccion }, { vx, vy, duracion });
  } else {
    // En la Recolección no hace lío: sale como de un katanazo común, hacia el mismo lado, y queda aturdido
    const { x, y } = FISICA.empujeEnemigo;
    enemigo.reaturdir(enemigo.config.duracionStun, (Math.sign(vx) || direccion) * x, y);
  }
}
