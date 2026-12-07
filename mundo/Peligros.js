// Peligros.js
// Todo lo que vuela y daña lleva un aura de llama y deja una estela, las dos del color de a quién daña:
//   naranja: a los jugadores (proyectiles de enemigos, el fuego del mapa)
//   azul: a los demonios (lo que tira o empuja un jugador)
//   magenta: a todos (lo de un jugador con fuego amigo o daño propio)
// Los mismos tres colores valen para los dibujos del fuego (bolas, llamas, anillo): dibujoDePeligro.
// Vale para los proyectiles, los ítems lanzados y los enemigos lanzados por el boulder. Cuando deja de ser peligroso
// (un ítem que frena o se pisa) o deja de ser letal (FISICA.itemLetal: ya no daña), pierde las dos y vuelve a su capa.
// El aura es graficos/aura.png (blanca: se tiñe acá). Colores en COLORES_PELIGRO; se apagan en FISICA.auraPeligro y estelaPeligro.
// El brillo (FISICA.brilloPeligro) es un contorno que sigue la forma del dibujo, cuadro a cuadro: no hay que dibujarlo.
// Lo que la katana no puede parar (sinParry) lleva el contorno y la estela de COLORES_PELIGRO.SIN_PARRY, distinto de todo lo demás.
import { BANDO, COLORES_PELIGRO, FISICA, PROFUNDIDAD } from '../config.js';
import { itemLetal } from '../reglas/Resolvedor.js';

// Capas de dibujo: el peligro va arriba de su aura y su estela, y las tres arriba del fondo y del mapa
const CAPA_RASTRO = PROFUNDIDAD.RASTRO_PELIGRO;  // Lo que vuela y daña va delante de Moncho
const CAPA_PELIGRO = PROFUNDIDAD.PELIGROS;

// A quién daña lo que lanzó un bando: 'A_JUGADORES', 'A_DEMONIOS' o 'A_TODOS' (las claves de COLORES_PELIGRO)
export function aQuienDaña(escena, bando) {
  if (bando === BANDO.DEMONIOS) return 'A_JUGADORES';
  const { fuegoAmigo, dañoPropio } = escena.modsGlobal;
  return fuegoAmigo || dañoPropio ? 'A_TODOS' : 'A_DEMONIOS';
}

export const colorDePeligro = (escena, bando) => COLORES_PELIGRO[aQuienDaña(escena, bando)];

// dibujos: uno por cada a quién daña (DIBUJOS_FUEGO en datos/Graficos.js)
export const dibujoDePeligro = (escena, bando, dibujos) => dibujos[aQuienDaña(escena, bando)];

// Lo que tiene dibujos por color (objeto.dibujos) toma el de su bando: al nacer y al cambiar de dueño (parry)
export function pintarPeligro(escena, objeto) {
  if (!objeto.dibujos) return;
  const dibujo = dibujoDePeligro(escena, objeto.bando, objeto.dibujos);
  if (escena.textures.exists(dibujo)) objeto.setTexture(dibujo);  // Sin ese dibujo todavía, queda el que tiene
}

// Por grupo, el bando de quien volvió peligroso al objeto, o null si ahora no daña
const BANDO_DEL_PELIGRO = [
  ['proyectiles', p => p.bando],
  ['items', item => (itemLetal(item) ? item.lanzador.bando ?? BANDO.JUGADORES : null)],  // Sin letalidad, sin aura
  ['enemigos', enemigo => (enemigo.lanzado ? enemigo.lanzado.duenio?.bando ?? BANDO.JUGADORES : null)]
];

export function marcarPeligros(escena) {
  BANDO_DEL_PELIGRO.forEach(([grupo, bandoDe]) => escena[grupo].getChildren().forEach(objeto => {
    const bando = objeto.active ? bandoDe(objeto) : null;
    if (bando) {
      const color = colorDePeligro(escena, bando);
      seguirAura(escena, objeto, color);
      dejarEstela(escena, objeto, objeto.sinParry ? COLORES_PELIGRO.SIN_PARRY : color);  // Lo que no se para, con otro color
    } else if (objeto.aura !== undefined) {
      apagar(objeto);
    }
  }));
}

function seguirAura(escena, objeto, color) {
  if (objeto.aura === undefined) {
    objeto.capaOriginal = objeto.depth;
    objeto.setDepth(CAPA_PELIGRO);
    objeto.aura = null;
    objeto.once('destroy', () => apagar(objeto));
  }
  ponerBrillo(objeto, objeto.sinParry ? COLORES_PELIGRO.SIN_PARRY : color);  // Lo que no se para, con otro contorno
  const { activa, alfa } = FISICA.auraPeligro;
  if (!activa) return;
  if (!objeto.aura) objeto.aura = escena.add.sprite(objeto.x, objeto.y, 'aura').play('aura').setAlpha(alfa).setDepth(CAPA_RASTRO);
  objeto.aura.setPosition(objeto.x, objeto.y).setTint(color).setVisible(objeto.visible);  // Un arma recién tirada nace oculta
}

// Solo con WebGL (preFX); con Canvas no se ve
function ponerBrillo(objeto, color) {
  const { activo, fuerza, distancia, calidad } = FISICA.brilloPeligro;
  if (!activo || !objeto.preFX) return;
  if (!objeto.brillo) {
    objeto.preFX.setPadding(distancia + 2);  // Lugar alrededor del dibujo para que el brillo no se corte
    objeto.brillo = objeto.preFX.addGlow(color, fuerza, 0, false, calidad, distancia);
  }
  objeto.brillo.color = color;
}

function dejarEstela(escena, objeto, color) {
  const { activa, cada, dura, alfa } = FISICA.estelaPeligro;
  if (!activa || !objeto.visible || escena.time.now < (objeto.proximaEstela ?? 0)) return;
  objeto.proximaEstela = escena.time.now + cada;
  const copia = escena.add.image(objeto.x, objeto.y, objeto.texture.key, objeto.frame.name)
    .setFlipX(objeto.flipX).setRotation(objeto.rotation).setTintFill(color).setAlpha(alfa).setDepth(CAPA_RASTRO);
  escena.tweens.add({ targets: copia, alpha: 0, scale: 0.6, duration: dura, onComplete: () => copia.destroy() });
}

function apagar(objeto) {
  if (objeto.aura) objeto.aura.destroy();
  if (objeto.brillo) {
    if (objeto.preFX) {
      objeto.preFX.remove(objeto.brillo);
      objeto.preFX.setPadding(0);
    }
    delete objeto.brillo;
  }
  if (objeto.active && objeto.capaOriginal !== undefined) objeto.setDepth(objeto.capaOriginal);
  delete objeto.aura;
  delete objeto.capaOriginal;
}
