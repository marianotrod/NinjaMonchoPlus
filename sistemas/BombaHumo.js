// BombaHumo.js
// La bomba de humo (sprites/SmokeBomb-Sheet.png, cuadros de 48x48; CONFIG.BOMBA_HUMO). Moncho aparece con humo si su
// spawn está en la zona visible (no en las filas ocultas de arriba: ahí cae como siempre) y desaparece con humo al
// terminar el nivel. El humo sale con el centro de abajo en los pies de Moncho; en el cuadro 'cuadro' (el más tapado)
// Moncho aparece o desaparece.
import { CONFIG, PROFUNDIDAD } from '../config.js';
import { Sonido } from './Sonido.js';

// Las filas ocultas de arriba quedan en y negativa
export const spawnVisible = (punto) => punto.y > 0;

// El humo en (x, pies). alCuadro: al llegar al cuadro de CONFIG.BOMBA_HUMO; alTerminar: al terminar la animación
export function humo(escena, x, pies, alCuadro, alTerminar) {
  const nube = escena.add.sprite(Math.round(x), Math.round(pies), 'bomba-humo').setOrigin(0.5, 1).setDepth(PROFUNDIDAD.NINJA + 1);
  let llego = false;
  const llegar = () => {
    if (llego) return;
    llego = true;
    if (alCuadro) alCuadro();
  };
  nube.on('animationupdate', (animacion, cuadro) => { if (cuadro.index - 1 >= CONFIG.BOMBA_HUMO.cuadro) llegar(); });
  nube.once('animationcomplete', () => {
    llegar();
    nube.destroy();
    if (alTerminar) alTerminar();
  });
  nube.play('bomba-humo');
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
  ocultarNinja(ninja);
  humo(escena, ninja.x, ninja.body.bottom, () => mostrarNinja(ninja));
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
    ninjas.forEach(j => humo(escena, j.x, j.body.bottom, () => j.setVisible(false), () => {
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
