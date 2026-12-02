// UltimoTalisman.js
// Cuando falta un solo talismán para romper el sello, se marca (CONFIG.ULTIMO_TALISMAN): los de esa forma que están en el
// mapa tienen un halo que late y sueltan chispas cada tanto, y en el HUD parpadea el casillero vacío (UIScene).
import { CONFIG } from '../config.js';

const TIPOS = ['cuadrado', 'triangulo', 'rombo'];

// La forma que falta si falta uno solo (3 de cada una), o null
export function formaQueFalta(conteo) {
  const faltan = TIPOS.map(tipo => [tipo, Math.max(0, 3 - (conteo[tipo] || 0))]).filter(([, n]) => n > 0);
  return faltan.length === 1 && faltan[0][1] === 1 ? faltan[0][0] : null;
}

// Cada cuadro, desde la escena del juego
export function actualizarUltimoTalisman(escena, delta) {
  const config = CONFIG.ULTIMO_TALISMAN;
  const marcas = escena.marcasUltimo || (escena.marcasUltimo = new Map());
  if (!escena.halosSiguen) {
    // El halo va donde quedó el talismán después de la física (si no, va un cuadro atrasado cuando cae)
    const seguir = () => marcas.forEach((halo, item) => { if (item.active) halo.setPosition(item.x, item.y).setRotation(item.rotation); });
    escena.events.on('postupdate', seguir);
    escena.events.once('shutdown', () => { escena.events.off('postupdate', seguir); escena.marcasUltimo = null; escena.halosSiguen = false; });
    escena.halosSiguen = true;
  }
  const tipo = config.activo && escena.reglas.hayTalismanes && escena.inventario ? formaQueFalta(escena.contarInventario()) : null;
  const buscados = tipo ? escena.items.getChildren().filter(item => item.active && item.esTalisman && item.texture.key === tipo) : [];

  // Se van las marcas de lo que ya no hace falta (lo juntaron, se rompió el sello, perdió los talismanes)
  marcas.forEach((halo, item) => {
    if (buscados.includes(item)) return;
    halo.destroy();
    marcas.delete(item);
  });

  const ahora = escena.time.now;
  const alfa = config.halo.alfa * (0.55 + 0.45 * Math.sin(ahora / 1000 * Math.PI * 2 * config.halo.latidos));
  buscados.forEach(item => {
    let halo = marcas.get(item);
    if (!halo) {
      halo = escena.add.image(item.x, item.y, item.texture.key).setTintFill(config.color).setBlendMode(Phaser.BlendModes.ADD)
        .setScale(config.halo.escala).setDepth(item.depth - 0.01);
      marcas.set(item, halo);
    }
    halo.setPosition(item.x, item.y).setRotation(item.rotation).setAlpha(alfa);
  });

  // Chispas cada tanto, en tiempo real (también se ven si el juego está frenado)
  escena.chispasUltimo = (escena.chispasUltimo || 0) + delta;
  if (config.chispas && buscados.length && escena.chispasUltimo >= config.chispas) {
    escena.chispasUltimo = 0;
    buscados.forEach(item => escena.efectoChispas(item.x, item.y, config.color));
  }
}
