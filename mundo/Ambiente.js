// Ambiente.js
// Efectos de ambiente por fase sobre el fondo del mapa (CONFIG.AMBIENTES). Cada mapa tiene su fondo, así que la Cacería y
// el fantasma no lo reemplazan: lo transforman. Van entre el fondo (cielo y capa Fondo) y el skin, así que no tocan las
// plataformas ni a los personajes.
//   tinte:  un color en modo MULTIPLY: oscurece y tiñe (la Cacería, rojiza; el fantasma, fría)
//   brillo: un color en modo ADD, suave: empuja el color (la Cacería, más roja y saturada aunque el fondo ya sea oscuro)
//   niebla: capas de niebla que bajan al entrar y se mueven despacio de costado (el fantasma)
// Un mapa elige una variante (CONFIG.AMBIENTES.variantes) o lo apaga con "ambientes": { "caceria": "suave" o null } en su
// JSON (desde el editor, en las propiedades del nivel). También acepta un objeto con lo que cambia.
// Entra y sale con un fundido en tiempo real (sigue durante la pausa de fase), como el fondo.
import { CONFIG } from '../config.js';

const CAPA = { tinte: -2.6, brillo: -2.5, niebla: -2.4 };  // Entre la capa Fondo (-3) y el skin (-2)
const TEXTURA_NIEBLA = 'niebla-ambiente';

export function crearAmbiente(escena) {
  escena.ambiente = { actual: null, capas: [] };
}

// nombre: 'caceria', 'fantasma' o null (sin ambiente)
export function cambiarAmbiente(escena, nombre) {
  const ambiente = escena.ambiente;
  if (!ambiente || ambiente.actual === nombre) return;
  ambiente.actual = nombre;
  ambiente.capas.forEach(capa => { capa.meta = 0; });  // Las del ambiente anterior se van con un fundido
  const datos = datosDe(escena, nombre);
  if (!datos) return;
  if (datos.tinte) ambiente.capas.push(rectangulo(escena, datos.tinte, CAPA.tinte, Phaser.BlendModes.MULTIPLY));
  if (datos.brillo) ambiente.capas.push(rectangulo(escena, datos.brillo, CAPA.brillo, Phaser.BlendModes.ADD));
  if (datos.niebla) ambiente.capas.push(...niebla(escena, datos.niebla));
}

// Cada cuadro, con el delta de update (que no se escala)
export function actualizarAmbiente(escena, delta) {
  const ambiente = escena.ambiente;
  if (!ambiente) return;
  const paso = delta / Math.max(1, CONFIG.AMBIENTES.transicion);
  ambiente.capas = ambiente.capas.filter(capa => {
    const { obj } = capa;
    const alfa = obj.alpha + Math.sign(capa.meta - obj.alpha) * Math.min(Math.abs(capa.meta - obj.alpha), paso * Math.max(capa.meta, capa.maximo));
    obj.setAlpha(alfa);
    if (capa.niebla) {
      obj.tilePositionX += capa.niebla.vx * delta / 1000;
      obj.y += (capa.niebla.y - obj.y) * Math.min(1, paso * 2);  // Baja hasta su lugar mientras aparece
    }
    if (capa.meta === 0 && alfa <= 0.001) {
      obj.destroy();
      return false;
    }
    return true;
  });
}

function datosDe(escena, nombre) {
  if (!nombre || !CONFIG.AMBIENTES.activa) return null;
  const base = CONFIG.AMBIENTES[nombre] || null;
  const delMapa = escena.partida && escena.partida.datosNivel && escena.partida.datosNivel.ambientes;
  if (!delMapa || !(nombre in delMapa)) return base;
  const eleccion = delMapa[nombre];
  if (eleccion === null) return null;  // Apagado en este mapa
  const cambios = typeof eleccion === 'string' ? (CONFIG.AMBIENTES.variantes[nombre] || {})[eleccion] : eleccion;
  return cambios ? { ...base, ...cambios } : base;
}

function rectangulo(escena, { color, alfa }, capa, modo) {
  const obj = escena.add.rectangle(256, 144, 512, 288, color).setDepth(capa).setBlendMode(modo).setAlpha(0);
  return { obj, meta: alfa, maximo: alfa };
}

// Varias capas de niebla a distintas alturas, más transparentes las de arriba, moviéndose hacia lados distintos
function niebla(escena, { alfa, capas, velocidad, altura }) {
  texturaDeNiebla(escena);
  return Array.from({ length: capas }, (_, i) => {
    const y = 288 - altura * 288 * (i / Math.max(1, capas - 1)) * 0.8 - 40;
    const obj = escena.add.tileSprite(256, y - 60, 512, 128, TEXTURA_NIEBLA).setDepth(CAPA.niebla).setAlpha(0);
    obj.tilePositionX = i * 97;
    const meta = alfa * (1 - i * 0.25);
    return { obj, meta, maximo: meta, niebla: { y, vx: velocidad * (1 + i * 0.5) * (i % 2 ? -1 : 1) } };
  });
}

// Manchas suaves de blanco, que empalman a izquierda y derecha para repetirse sin corte
function texturaDeNiebla(escena) {
  if (escena.textures.exists(TEXTURA_NIEBLA)) return;
  const ancho = 256, alto = 128;
  const textura = escena.textures.createCanvas(TEXTURA_NIEBLA, ancho, alto);
  const ctx = textura.getContext();
  for (let i = 0; i < 18; i++) {
    const x = Phaser.Math.Between(0, ancho), y = Phaser.Math.Between(alto * 0.35, alto * 0.8), r = Phaser.Math.Between(28, 60);
    for (const dx of [-ancho, 0, ancho]) {
      const g = ctx.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }
  textura.refresh();
}
