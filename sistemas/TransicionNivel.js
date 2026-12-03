// TransicionNivel.js
// Pase de un nivel al siguiente (y a la sala de pergaminos y de vuelta): el nivel donde estabas baja y el nuevo entra
// desde arriba, pegados. Antes de cambiar se saca una foto de la zona visible (sin la UI); al empezar el nuevo, la foto
// queda pegada debajo y la cámara sube hasta el nuevo. Solo se ve la zona visible: las filas de arriba que no se ven
// del nivel nuevo quedan fuera. Mientras dura, el juego está quieto. Se calibra en CONFIG.TRANSICION_NIVEL.
import { CONFIG } from '../config.js';

const TEXTURA = 'nivel-anterior';

// Saca la foto y después cambia de nivel (cambiar: lo que se hacía antes, parar la UI y reiniciar la escena).
// También desde el título, para que el primer nivel entre igual.
export function salirDelNivel(escena, cambiar) {
  const { activa } = CONFIG.TRANSICION_NIVEL;
  if (!activa || escena.saliendoDelNivel) {
    if (!escena.saliendoDelNivel) cambiar();
    return;
  }
  escena.saliendoDelNivel = true;
  // Si la cámara está acercada (golpe final), primero vuelve a 1 y después la foto
  const camara = escena.cameras && escena.cameras.main;
  const salida = CONFIG.GOLPE_FINAL.salida;
  if (camara && camara.zoom !== 1 && salida > 0) {
    const { width, height } = escena.scale;
    camara.pan(width / 2, height / 2, salida, 'Quad.easeInOut');
    camara.zoomTo(1, salida, 'Quad.easeInOut');
    escena.time.delayedCall(salida + 20, () => fotoYCambiar(escena, cambiar));
    return;
  }
  if (camara && camara.zoom !== 1) camara.setZoom(1).centerOn(escena.scale.width / 2, escena.scale.height / 2);
  fotoYCambiar(escena, cambiar);
}

function fotoYCambiar(escena, cambiar) {
  // La UI (HUD, carteles, el panel del nivel) no va en la foto
  if (escena.scene.isActive('UIScene')) escena.scene.setVisible(false, 'UIScene');
  escena.game.renderer.snapshot((imagen) => {
    if (escena.textures.exists(TEXTURA)) escena.textures.remove(TEXTURA);
    escena.textures.addImage(TEXTURA, imagen);
    escena.registry.set('transicionNivel', true);
    cambiar();
  });
}

// Al empezar el nivel nuevo: si se viene de otro, el desplazamiento; después, alTerminar
export function entrarAlNivel(escena, alTerminar) {
  const { activa, duracion, curva } = CONFIG.TRANSICION_NIVEL;
  const viene = escena.registry.get('transicionNivel');
  escena.registry.set('transicionNivel', false);
  if (!activa || !viene || !escena.textures.exists(TEXTURA)) {
    alTerminar();
    return;
  }
  const { width, height } = escena.scale;
  const camara = escena.cameras.main;
  // La foto va pegada debajo del nivel nuevo, encima de todo lo del mundo (por si el nivel tiene algo más abajo)
  const foto = escena.add.image(width / 2, height * 1.5, TEXTURA).setDisplaySize(width, height).setDepth(1000);
  camara.scrollY = height;
  escena.physics.world.pause();
  escena.time.paused = true;
  escena.enTransicionNivel = true;
  escena.tweens.add({
    targets: camara, scrollY: 0, duration: duracion, ease: curva,
    onComplete: () => {
      foto.destroy();
      if (escena.textures.exists(TEXTURA)) escena.textures.remove(TEXTURA);
      camara.scrollY = 0;
      escena.physics.world.resume();
      escena.time.paused = false;
      escena.enTransicionNivel = false;
      alTerminar();
    }
  });
}
