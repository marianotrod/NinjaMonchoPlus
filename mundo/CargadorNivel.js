// CargadorNivel.js
// Arma un nivel en la escena a partir de su JSON. Las capas "fondo", "skin" y "bordes" son solo dibujo (índices del tileset);
// "bordes" (opcional) va encima del skin: tiles con transparencia para contornos irregulares, pasto, raíces.
// la capa "logica" crea los bloques físicos, que son invisibles. La fila y la columna 0 del archivo están fuera de pantalla.
// La trampa y el fuego son bloques sólidos. Lo que hacen está en NinjaMonchoScene y en mundo/Fuego.js.
import { LOGICA, MUNDO, TILES } from '../config.js';
import { CARAS } from './Fuego.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';

const aX = (col) => (col - MUNDO.columnasOcultas) * MUNDO.tile + MUNDO.tile / 2;
const aY = (fila) => (fila - MUNDO.filasOcultas) * MUNDO.tile + MUNDO.tile / 2;

// Profundidad de cada capa de dibujo: detrás de todo lo demás (ninjas, enemigos, ítems) y delante del fondo de la fase
const PROFUNDIDAD = { fondo: -3, skin: -2, bordes: -1 };

// Devuelve los dibujos por celda, para poder cambiarlos durante el nivel
function dibujarCapa(scene, grilla, clave, profundidad) {
  const dibujos = new Map();
  const dibujar = (frame, c, f) => (frame === TILES.FUEGO
    ? scene.add.sprite(aX(c), aY(f), clave, frame).play('tile-fuego').setDepth(profundidad)
    : scene.add.image(aX(c), aY(f), clave, frame).setDepth(profundidad));
  grilla.forEach((fila, f) => fila.forEach((frame, c) => {
    if (frame !== -1) dibujos.set(`${c},${f}`, dibujar(frame, c, f));
  }));
  rellenarBordes(grilla, dibujar, dibujos);
  return dibujos;
}

// Solo dibujo: cuando la pantalla tiembla, la cámara se corre unos píxeles y deja ver lo que está fuera del mapa. Por
// eso, a cada costado, la columna oculta se dibuja como la visible de al lado (lo que tenga pintado no se ve) y una
// columna más afuera; debajo de la última fila, dos filas más (también en las esquinas). La copia pegada al borde va
// espejada: asoma la continuación del lado de afuera (sin espejo asomaba el brillo del lado de adentro, una línea
// clara), corrida SOLAPE_BORDE px hacia adentro y por debajo, para que el contorno de la pared no se vea doble. La de
// más afuera, sin espejar, sigue a la anterior. No cambia la lógica ni el archivo
const SOLAPE_BORDE = 2;
function rellenarBordes(grilla, dibujar, dibujos) {
  const filas = grilla.length;
  const columnas = grilla[0] ? grilla[0].length : 0;
  if (!filas || !columnas) return;
  // [columna oculta, la visible de al lado, hacia adentro]
  const bordes = [[0, 1, 1], [columnas - 1, columnas - 2, -1]];
  bordes.forEach(([c]) => grilla.forEach((fila, f) => {
    const pintado = dibujos.get(`${c},${f}`);
    if (pintado) pintado.setVisible(false);
  }));
  // El dibujo de cada celda, con los costados extendidos (de -1 a columnas): [frame, espejado]
  const celda = (fila, c) => {
    const borde = bordes.find(([oculta, , adentro]) => c === oculta || c === oculta - adentro);
    if (!borde) return [fila[c], false];
    return [fila[borde[1]], c === borde[0]];
  };
  const copiar = (frame, c, f, espejoX, espejoY) => {
    if (frame === -1 || frame === undefined) return;
    const copia = dibujar(frame, c, f).setFlip(espejoX, espejoY);
    const borde = bordes.find(([oculta]) => oculta === c);
    if (borde) copia.setDepth(copia.depth - 0.01).setX(copia.x + borde[2] * SOLAPE_BORDE);
  };
  grilla.forEach((fila, f) => bordes.forEach(([c, , adentro]) => {
    [c, c - adentro].forEach(col => { const [frame, espejo] = celda(fila, col); copiar(frame, col, f, espejo, false); });
  }));
  const ultima = grilla[filas - 1];
  for (let c = -1; c <= columnas; c++) {
    const [frame, espejo] = celda(ultima, c);
    copiar(frame, c, filas, espejo, true);
    copiar(frame, c, filas + 1, espejo, false);
  }
}

function crearBloque(scene, c, f, tipo) {
  const bloque = scene.bloquesFisicos.create(aX(c), aY(f), 'MapTileSet', 0).setVisible(false);
  bloque.col = c;
  bloque.fila = f;
  bloque.body.updateFromGameObject();
  bloque.esOneWay = tipo === LOGICA.PASARELA;
  bloque.esTrampa = tipo === LOGICA.TRAMPA;
  if (bloque.esOneWay) {
    bloque.body.checkCollision.down = false;
    bloque.body.checkCollision.left = false;
    bloque.body.checkCollision.right = false;
  }
  return bloque;
}

// Bordes internos: cada tile es una caja aparte, y entre dos sólidos pegados queda una costura. Algo que sube en
// diagonal contra una pared de tiles apilados se engancha en la esquina de abajo del tile de arriba y la física la toma
// como un techo (la bomba tirada contra una pared perdía el impulso hacia arriba y quedaba arrastrándose por el piso).
// Las caras que dan a otro sólido no se pueden tocar desde afuera: se apagan. Las pasarelas no cuentan como vecino.
const VECINOS = [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'left'], [1, 0, 'right']];
const solido = (scene, c, f) => {
  const bloque = scene.bloquesPorCelda.get(`${c},${f}`);
  return bloque && bloque.active && !bloque.esOneWay ? bloque : null;
};
function ajustarBordes(scene, c, f) {
  const bloque = solido(scene, c, f);
  if (!bloque) return;
  VECINOS.forEach(([dc, df, cara]) => { bloque.body.checkCollision[cara] = !solido(scene, c + dc, f + df); });
}
// Después de poner o sacar un bloque: él y sus cuatro vecinos
function ajustarBordesAlrededor(scene, c, f) {
  ajustarBordes(scene, c, f);
  VECINOS.forEach(([dc, df]) => ajustarBordes(scene, c + dc, f + df));
}

// Cambia un bloque sólido a otro tipo y su dibujo (trampa ↔ piedra)
// ¿Hay un bloque sólido (no pasarela) en la línea entre dos puntos? Para que la katana no corte a través de paredes.
// Mira cada 4 px; no cuenta los últimos 2 px de cada punta (lo que está apoyado o pegado a un bloque no queda tapado).
// Con wrap, si la línea cruza el borde (más de media pantalla), no tapa
export function hayParedEntre(scene, x1, y1, x2, y2) {
  if (!scene.bloquesPorCelda) return false;
  const largo = Math.hypot(x2 - x1, y2 - y1);
  if (largo <= 4 || (scene.conWrap && Math.abs(x2 - x1) > scene.scale.width / 2)) return false;
  const pasos = Math.ceil(largo / 4);
  for (let i = 0; i <= pasos; i++) {
    const t = Math.min(largo - 2, Math.max(2, (i / pasos) * largo)) / largo;
    const c = Math.floor((x1 + (x2 - x1) * t) / MUNDO.tile) + MUNDO.columnasOcultas;
    const f = Math.floor((y1 + (y2 - y1) * t) / MUNDO.tile) + MUNDO.filasOcultas;
    const bloque = scene.bloquesPorCelda.get(`${c},${f}`);
    if (bloque && bloque.active && !bloque.esOneWay) return true;
  }
  return false;
}

// Un tiro nace un poco adelante de quien lo tira. Pegado a una pared, nacería metido en ella, y la física no saca algo
// que arranca tan adentro: la atravesaría. Se mira en línea recta desde quien lo tira (desdeX) hasta el frente del
// tiro y, si hay un bloque sólido, el tiro se corre hasta quedar contra su cara (y después choca como siempre).
// Devuelve si lo corrió.
export function sacarDeLaPared(scene, proyectil, desdeX) {
  if (!scene.bloquesPorCelda) return false;
  const b = proyectil.body;
  const direccion = Math.sign(b.center.x - desdeX) || Math.sign(b.velocity.x) || 1;
  const medio = b.width / 2;
  const frente = b.center.x + direccion * (medio - 0.1);
  const filas = [b.top + 1, b.center.y, b.bottom - 1].map(y => Math.floor(y / MUNDO.tile) + MUNDO.filasOcultas);
  for (let x = desdeX; ; x += direccion * 4) {
    const hasta = direccion > 0 ? Math.min(x, frente) : Math.max(x, frente);
    const c = Math.floor(hasta / MUNDO.tile) + MUNDO.columnasOcultas;
    if (filas.some(f => { const bloque = scene.bloquesPorCelda.get(`${c},${f}`); return bloque && bloque.active && !bloque.esOneWay; })) {
      const cara = (c - MUNDO.columnasOcultas + (direccion > 0 ? 0 : 1)) * MUNDO.tile;
      const corrimiento = cara - direccion * (medio + 0.5) - b.center.x;
      const { x: vx, y: vy } = b.velocity;
      b.reset(proyectil.x + corrimiento, proyectil.y);
      b.velocity.set(vx, vy);
      return true;
    }
    if (hasta === frente) return false;
  }
}

// El punto de un objeto más cercano a (x, y), un poco hacia adentro (para mirar si hay una pared en el medio)
export function puntoMasCercano(objeto, x, y) {
  const b = objeto.getBounds();
  const adentro = 2;
  return {
    x: Phaser.Math.Clamp(x, b.left + Math.min(adentro, b.width / 2), b.right - Math.min(adentro, b.width / 2)),
    y: Phaser.Math.Clamp(y, b.top + Math.min(adentro, b.height / 2), b.bottom - Math.min(adentro, b.height / 2))
  };
}

export function cambiarTile(scene, c, f, tipo, frame) {
  const bloque = scene.bloquesPorCelda.get(`${c},${f}`);
  if (!bloque) return;
  scene.logica[f][c] = tipo;
  bloque.esTrampa = tipo === LOGICA.TRAMPA;
  const clave = `${c},${f}`;
  if (scene.dibujos.has(clave)) scene.dibujos.get(clave).destroy();
  scene.dibujos.set(clave, scene.add.image(aX(c), aY(f), 'MapTileSet', frame).setDepth(PROFUNDIDAD.skin));
}

// Doble salto nivel 2: una pasarela temporal en las celdas vacías bajo los pies, alineada a la grilla como cualquier otra
export function crearPlataformaFantasma(scene, x, pies) {
  const { tile, columnasOcultas, filasOcultas } = MUNDO;
  const fila = Math.floor(pies / tile) + filasOcultas;
  const centro = Math.floor(x / tile) + columnasOcultas;
  const desde = centro - Math.floor(scene.anchoPlataforma / 2);
  const piezas = [];
  for (let c = desde; c < desde + scene.anchoPlataforma; c++) {
    if (scene.logica[fila]?.[c] !== LOGICA.VACIO) continue;
    scene.logica[fila][c] = LOGICA.PASARELA;
    const bloque = crearBloque(scene, c, fila, LOGICA.PASARELA);
    const dibujo = scene.add.image(aX(c), aY(fila), 'plataforma-fantasma').setDepth(5);
    piezas.push({ c, bloque, dibujo });
  }
  if (!piezas.length) return;
  const { duracion } = scene;
  scene.time.delayedCall(duracion - 1000, () => {
    piezas.forEach(({ dibujo }) => scene.tweens.add({ targets: dibujo, alpha: 0.2, duration: 120, yoyo: true, repeat: -1 }));
  });
  scene.time.delayedCall(duracion, () => {
    piezas.forEach(({ c, bloque, dibujo }) => {
      if (scene.logica[fila][c] === LOGICA.PASARELA) scene.logica[fila][c] = LOGICA.VACIO;
      bloque.destroy();
      scene.tweens.killTweensOf(dibujo);
      dibujo.destroy();
    });
  });
}

// Un bloque se puede volver trampa si es sólido, está a la vista, no es de las paredes de los costados
// y no tiene nada encima
export function puedeSerTrampa(scene, c, f) {
  const { columnas, filasOcultas } = MUNDO;
  const pared = c <= 1 || c >= columnas - 2;
  return !pared && f >= filasOcultas && scene.logica[f]?.[c] === LOGICA.SOLIDO && scene.logica[f - 1]?.[c] === LOGICA.VACIO;
}

export function trampasAlAzar(scene, cantidad) {
  const candidatos = [];
  scene.logica.forEach((fila, f) => fila.forEach((tipo, c) => { if (puedeSerTrampa(scene, c, f)) candidatos.push([c, f]); }));
  const elegidos = Phaser.Utils.Array.Shuffle(candidatos).slice(0, cantidad);
  elegidos.forEach(([c, f]) => cambiarTile(scene, c, f, LOGICA.TRAMPA, TILES.TRAMPA));
  if (elegidos.length) anotarPergamino(scene, 'trampasAlAzar', { bloques: elegidos.length });
}

// Una trampa tocada contagia a un bloque vecino
export function extenderTrampa(scene, bloque) {
  const ahora = scene.time.now;
  if (ahora < (bloque.proximaExtension ?? 0)) return;
  bloque.proximaExtension = ahora + scene.esperaExtension;
  const vecinos = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dc, df]) => [bloque.col + dc, bloque.fila + df]);
  const posibles = vecinos.filter(([c, f]) => puedeSerTrampa(scene, c, f));
  if (posibles.length) {
    const [c, f] = Phaser.Utils.Array.GetRandom(posibles);
    cambiarTile(scene, c, f, LOGICA.TRAMPA, TILES.TRAMPA);
    // La recién contagiada no contagia enseguida: si no, crece en cadena
    const nueva = scene.bloquesPorCelda.get(`${c},${f}`);
    if (nueva) nueva.proximaExtension = ahora + scene.esperaExtension;
    anotarPergamino(scene, 'trampaSeExtiende', { col: c, fila: f, trampas: scene.logica.flat().filter(t => t === LOGICA.TRAMPA).length });
  }
}

// Una cara escupe si la celda vecina está libre. Si el tile está rodeado no se registra.
function registrarFuego(scene, grilla, c, f) {
  const libre = ({ col, fila }) => {
    const tipo = grilla[f + fila]?.[c + col];
    return tipo === LOGICA.VACIO || tipo === LOGICA.PASARELA;
  };
  const caras = CARAS.filter(libre);
  if (caras.length > 0) scene.tilesFuego.push({ x: aX(c), y: aY(f), caras });
}

// Gimnasio: pone (o saca, con VACIO) un tile de cualquier tipo durante el nivel, con su bloque y su dibujo.
// Las caras del fuego dependen de las celdas vecinas: se vuelven a calcular todas.
const DIBUJO_DE = { [LOGICA.SOLIDO]: 47, [LOGICA.PASARELA]: 9, [LOGICA.TRAMPA]: TILES.TRAMPA, [LOGICA.FUEGO]: TILES.FUEGO };  // 47 roca, 9 pasarela de hielo
export function pintarCelda(scene, c, f, tipo) {
  if (!scene.logica[f] || scene.logica[f][c] === undefined || scene.logica[f][c] === tipo) return false;
  const clave = `${c},${f}`;
  if (scene.bloquesPorCelda.has(clave)) { scene.bloquesPorCelda.get(clave).destroy(); scene.bloquesPorCelda.delete(clave); }
  if (scene.dibujos.has(clave)) { scene.dibujos.get(clave).destroy(); scene.dibujos.delete(clave); }
  scene.logica[f][c] = tipo;
  if (tipo !== LOGICA.VACIO) {
    scene.bloquesPorCelda.set(clave, crearBloque(scene, c, f, tipo));
    const dibujo = tipo === LOGICA.FUEGO
      ? scene.add.sprite(aX(c), aY(f), 'MapTileSet', TILES.FUEGO).play('tile-fuego')
      : scene.add.image(aX(c), aY(f), 'MapTileSet', DIBUJO_DE[tipo]);
    dibujo.setDepth(PROFUNDIDAD.skin);
    scene.dibujos.set(clave, dibujo);
  }
  ajustarBordesAlrededor(scene, c, f);
  scene.tilesFuego = [];
  scene.logica.forEach((fila, ff) => fila.forEach((t, cc) => { if (t === LOGICA.FUEGO) registrarFuego(scene, scene.logica, cc, ff); }));
  return true;
}

export function construirNivel(scene, nivel) {
  const { clave } = nivel.tileset;
  dibujarCapa(scene, nivel.capas.fondo, clave, PROFUNDIDAD.fondo);
  scene.dibujos = dibujarCapa(scene, nivel.capas.skin, clave, PROFUNDIDAD.skin);
  if (nivel.capas.bordes) dibujarCapa(scene, nivel.capas.bordes, clave, PROFUNDIDAD.bordes);

  // Copia de la lógica: los pergaminos pueden cambiar tiles, y el archivo del nivel se usa de nuevo al recomenzar
  scene.logica = nivel.capas.logica.map(fila => [...fila]);
  scene.bloquesFisicos = scene.physics.add.staticGroup();
  scene.bloquesPorCelda = new Map();
  scene.tilesFuego = [];
  scene.logica.forEach((fila, f) => fila.forEach((tipo, c) => {
    if (tipo !== LOGICA.VACIO) scene.bloquesPorCelda.set(`${c},${f}`, crearBloque(scene, c, f, tipo));
    if (tipo === LOGICA.FUEGO) registrarFuego(scene, scene.logica, c, f);
  }));
  scene.bloquesPorCelda.forEach(bloque => ajustarBordes(scene, bloque.col, bloque.fila));

  // Cada ninja aparece en la celda de su spawn, columna y fila, y desde ahí cae
  const spawnDe = (jugador) => {
    const { col, fila } = nivel.objetos.find(o => o.tipo === 'spawnJugador' && o.jugador === jugador);
    return { x: aX(col), y: aY(fila) };
  };
  // Puntos opcionales de donde caen la llave y la jaula del rescate (mundo/Rescate.js)
  scene.puntosRescate = nivel.objetos.filter(o => o.tipo === 'spawnRescate').map(({ col, fila }) => ({ x: aX(col), y: aY(fila) }));
  return [spawnDe(1), spawnDe(2)];
}
