// AvisoDisparo.js
// Antes de que un enemigo dispare (o cargue), un aviso claro y igual para todos (CONFIG.AVISO_DISPARO):
//   un "!" sobre la cabeza, la silueta que destella en blanco y un sonido corto que sube.
// No toca el tinte del enemigo (furia, escudo, aturdido): la silueta es una copia encima que lo sigue.
// Se corta solo si el enemigo muere, queda aturdido o desaparece. Cuando Mariano tenga dibujo y sonido, van acá.
import { CONFIG } from '../config.js';
import { Sonido } from './Sonido.js';
import { estilo } from './Estilo.js';

export function anunciarDisparo(enemigo, duracion) {
  const { activo, signo, destello, sonido, colorSigno, cada } = CONFIG.AVISO_DISPARO;
  const escena = enemigo.scene;
  if (!activo || !escena || duracion <= 0) return;
  const fin = escena.time.now + duracion;
  const arriba = () => enemigo.getBounds().top - 2;
  const marca = signo ? escena.add.text(enemigo.x, arriba(), '!', estilo(8, colorSigno)).setOrigin(0.5, 1).setDepth(90) : null;
  const silueta = destello ? escena.add.image(enemigo.x, enemigo.y, enemigo.texture.key, enemigo.frame.name).setTintFill(0xffffff).setDepth(enemigo.depth + 1) : null;
  if (sonido) Sonido.silbido(escena, 520, 1040, Math.min(0.2, duracion / 1000), 0.06, 'square');

  const seguir = () => {
    const ahora = escena.time.now;
    if (!enemigo.active || enemigo.muerto || enemigo.aturdido || ahora >= fin) {
      terminar();
      return;
    }
    if (marca) marca.setPosition(Math.round(enemigo.x), Math.round(arriba()));
    if (silueta) {
      silueta.setTexture(enemigo.texture.key, enemigo.frame.name).setFlipX(enemigo.flipX).setRotation(enemigo.rotation)
        .setScale(enemigo.scaleX, enemigo.scaleY).setOrigin(enemigo.originX, enemigo.originY).setPosition(enemigo.x, enemigo.y)
        .setVisible(Math.floor((fin - ahora) / cada) % 2 === 0);
    }
  };
  const terminar = () => {
    escena.events.off('postupdate', seguir);
    if (marca) marca.destroy();
    if (silueta) silueta.destroy();
  };
  escena.events.on('postupdate', seguir);
  escena.events.once('shutdown', terminar);
}
