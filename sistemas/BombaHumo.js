// BombaHumo.js
// La bomba de humo (sprites/SmokeBomb-Sheet.png, cuadros de 48x48; CONFIG.BOMBA_HUMO). Moncho aparece con humo si su
// spawn está en la zona visible (no en las filas ocultas de arriba: ahí cae como siempre) y desaparece con humo al
// terminar el nivel. En el cuadro 'cuadro' (el más tapado) Moncho aparece o desaparece.
// Dónde sale: si hay piso pegado debajo de Moncho o a un tile, el humo con base, apoyado sobre ese piso; si no, el humo
// sin base (sprites/SmokeBomb-Aire-Sheet.png, 48x48; Moncho cambia en 'cuadroAire') centrado en el cuerpo. Sin esa hoja, usa la de base.
import { CONFIG, PROFUNDIDAD } from '../config.js';
import { Sonido } from './Sonido.js';

// Las filas ocultas de arriba quedan en y negativa
export const spawnVisible = (punto) => punto.y > 0;

// Hasta dónde se busca piso debajo de los pies: pegado o a un tile
const BUSCAR_PISO = 16 + 2;

// La parte de arriba del piso bajo el cuerpo (bloques y pasarelas), o null si no hay a menos de un tile
function pisoDebajo(escena, body) {
  const cuerpos = escena.physics.overlapRect(body.left + 2, body.bottom - 1, body.width - 4, BUSCAR_PISO, false, true)
    .filter(cuerpo => cuerpo.top >= body.bottom - 1);
  return cuerpos.length ? Math.min(...cuerpos.map(cuerpo => cuerpo.top)) : null;
}

// El humo para este ninja: apoyado en el piso si lo hay cerca, si no en el aire (centrado en el cuerpo)
function humoPara(escena, ninja, alCuadro, alTerminar) {
  const { body } = ninja;
  const piso = pisoDebajo(escena, body);
  if (piso !== null || !escena.textures.exists('bomba-humo-aire')) {
    return humo(escena, ninja.x, piso ?? body.bottom, alCuadro, alTerminar);
  }
  return humo(escena, ninja.x, body.center.y, alCuadro, alTerminar, true);
}

// El humo en (x, y): con base, y es el piso; en el aire, el centro. alCuadro: al llegar al cuadro de CONFIG.BOMBA_HUMO;
// alTerminar: al terminar la animación
export function humo(escena, x, y, alCuadro, alTerminar, enAire = false) {
  const clave = enAire ? 'bomba-humo-aire' : 'bomba-humo';
  const nube = escena.add.sprite(Math.round(x), Math.round(y), clave).setOrigin(0.5, enAire ? 0.5 : 1).setDepth(PROFUNDIDAD.NINJA + 1);
  nube.enAire = enAire;
  let llego = false;
  const llegar = () => {
    if (llego) return;
    llego = true;
    if (alCuadro) alCuadro();
  };
  nube.on('animationupdate', (animacion, cuadro) => { if (cuadro.index - 1 >= (enAire ? CONFIG.BOMBA_HUMO.cuadroAire : CONFIG.BOMBA_HUMO.cuadro)) llegar(); });
  nube.once('animationcomplete', () => {
    llegar();
    nube.destroy();
    if (alTerminar) alTerminar();
  });
  nube.play(clave);
  Sonido.ruido(escena, 0.25, 0.12);  // Provisorio: un "puf" de ruido corto (tools/sonidos: bomba_humo)
  return nube;
}

// Oculto y sin cuerpo hasta que el humo lo muestre
export function ocultarNinja(ninja) {
  ninja.enHumo = true;
  ninja.setVisible(false);
  ninja.body.enable = false;
}

function mostrarNinja(ninja) {
  ninja.enHumo = false;
  if (!ninja.active || ninja.eliminado) return;
  ninja.setVisible(true);
  ninja.body.enable = true;
}

// Aparece con humo donde está (su spawn), si está en la zona visible
export function aparecerConHumo(escena, ninja) {
  if (!CONFIG.BOMBA_HUMO.activa || !spawnVisible(ninja)) {
    if (ninja.enHumo) mostrarNinja(ninja);
    return;
  }
  const nube = humoPara(escena, ninja, () => mostrarNinja(ninja));
  ocultarNinja(ninja);
  return nube;
}

// Al terminar el nivel: si la cámara está acercada (golpe final) vuelve primero, después el humo sobre cada Moncho que
// se ve, y al terminar el humo, alTerminar (el pase al nivel siguiente)
export function desaparecerConHumo(escena, alTerminar) {
  const ninjas = escena.jugadores.filter(j => j.active && j.visible && !j.eliminado && !j.muerto);
  if (!CONFIG.BOMBA_HUMO.activa || !ninjas.length) {
    alTerminar();
    return;
  }
  const soltarHumo = () => {
    let faltan = ninjas.length;
    ninjas.forEach(j => humoPara(escena, j, () => j.setVisible(false), () => {
      faltan--;
      if (faltan === 0) alTerminar();
    }));
  };
  const camara = escena.cameras.main;
  const salida = CONFIG.GOLPE_FINAL.salida;
  if (camara.zoom !== 1 && salida > 0) {
    const { width, height } = escena.scale;
    camara.pan(width / 2, height / 2, salida, 'Quad.easeInOut');
    camara.zoomTo(1, salida, 'Quad.easeInOut');
    escena.time.delayedCall(salida + 20, soltarHumo);
    return;
  }
  soltarHumo();
}
