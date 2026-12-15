// Animaciones.js
// Animaciones de Moncho y de los enemigos dibujados en una hoja de cuadros de 16x16. Los cuadros se numeran desde 0, de izquierda a
// derecha y fila por fila (una hoja de 256 px de ancho tiene 16 cuadros por fila: la segunda fila empieza en el 16).
// Para cambiar un dibujo se reemplaza el PNG; si cambian los números de cuadro, se corrige esta tabla, sin tocar código.
//   cuadros: '0-2' (del 0 al 2), '2-0' (al revés), '18' (uno solo) o '4,5,4' (en ese orden)
//   fps:     cuadros por segundo (si no está, 10)
//   loop:    se repite; si no, queda en el último cuadro
//   cae:     solo en 'muerto'. false: la animación no sirve para caer (era una explosión): cae despedido con el primer
//            cuadro de quieto, como los que no tienen 'muerto' (ya no explota ninguno)
//   espejo:  los cuadros están dibujados mirando al revés que el resto de la hoja: al cargar se dan vuelta
//   sueltaEnElUltimo: solo enemigos. Lo que tira sale al llegar al último cuadro, que queda un momento (el brazo
//            estirado): la acción dura hasta ahí. Si no está, la acción dura la animación entera
//   alBajar: solo enemigos. Otra animación que reemplaza a esta desde que empieza a bajar de un salto y hasta que termina
//            la acción (puede ser la misma si sube y baja igual)
// Nombres que usa Moncho (NinjaSpriteSheet.png y NinjaCoopSprite.png, con los mismos números de cuadro):
//   idle, poses, caminar, saltar, caer, caidaAlta, stun, lanzar, saltoPared, colgado, trepar, aterrizajeJusto, golpePiso,
//   aturdidoPiso, rodar, combo1, combo2, combo3
// Nombres que usan los enemigos (el que falte, se reemplaza por el comportamiento de antes):
//   quieto, caminar, volar, preparaSalto, subir, caer, lanzar, aturdido, despertar, risa, muerto,
//   preparaArco y disparar (el arco del samurái), brinco, carga y preparaCarga (la embestida del samurái),
//   tambor (el pato azul tirando rayos), aviso (el anticipo antes de tirar, con el '!'; si no está, sigue como estaba)
//   desintegrar (el que fue proyectil, al terminar; sin ella se parte en pedacitos: CONFIG.DESINTEGRAR)
const MONCHO = {
  idle:            { cuadros: '9' },                           // Recién quieto
  // Quieto un rato (espera, ms): poses. fps 0.5 = cada pose dura 2 segundos
  poses:           { cuadros: '22-27', fps: 0.5, loop: true, espera: 3000 },
  caminar:         { cuadros: '0-4', fps: 12, loop: true },
  saltar:          { cuadros: '5' },
  caer:            { cuadros: '7' },
  caidaAlta:       { cuadros: '54-55', fps: 8, loop: true },  // Cayendo desde tan alto que el aterrizaje es peligroso
  stun:            { cuadros: '10-13', fps: 12, loop: true }, // Golpeado, y cayendo al perder una vida
  lanzar:          { cuadros: '15-17', fps: 15 },             // Al tirar el arma (shuriken, bumerán, bomba)
  // Salto de pared: pica en la pared y vuela mirándola, hasta que vuelve a mover o hace otra cosa.
  // Dibujado con la pared a la derecha (el juego lo da vuelta).
  saltoPared:      { cuadros: '19-20', fps: 10 },   // 19 un instante al picar; 20 hasta recuperar el control (sin loop)
  colgado:         { cuadros: '50' },                         // Agarrado o deslizando por la pared (pared a la derecha)
  trepar:          { cuadros: '50-52', fps: 12 },             // El saltito para trepar
  aterrizajeJusto: { cuadros: '29-30', fps: 8 },              // Boulder: saltó apenas a tiempo, aterriza sin perder el control
  golpePiso:       { cuadros: '37', fps: 8 },                 // Aterrizaje pesado: el golpe contra el piso...
  aturdidoPiso:    { cuadros: '38-39', fps: 6, loop: true },  // ...y queda aturdido hasta que termina el castigo
  rodar:           { cuadros: '32-35', fps: 14, loop: true }, // Boulder
  // Combo de katana (FISICA.comboKatana): un golpe por tramo. Dibujados mirando a la izquierda (espejo)
  combo1:          { cuadros: '41-42', fps: 10, espejo: true },
  combo2:          { cuadros: '43-45', fps: 14, espejo: true },
  combo3:          { cuadros: '46-48', fps: 12, espejo: true }
};

export const ANIMACIONES = {
  ninja: MONCHO,
  ninja_coop: MONCHO,
  esqueleto: {
    quieto:       { cuadros: '0-2', fps: 6, loop: true },
    risa:         { cuadros: '4-5', fps: 6, loop: true },  // Cuando mata a un ninja, si está en el piso
    caminar:      { cuadros: '7-12', fps: 10, loop: true },
    lanzar:       { cuadros: '14-16', fps: 8, sueltaEnElUltimo: true },  // La cuchilla sale al llegar al último cuadro
    preparaSalto: { cuadros: '18', fps: 7 },               // Lo que dura es lo que se agacha antes de saltar
    subir:        { cuadros: '19' },
    caer:         { cuadros: '21' },                       // Cayendo, o empujado como proyectil
    aturdido:     { cuadros: '23-24', fps: 8 },            // Queda en el último mientras dura el aturdimiento
    despertar:    { cuadros: '26-27', fps: 8 },            // Al final del aturdimiento
    muerto:       { cuadros: '30' }                        // Sin usar por ahora (el 30 está vacío; el último dibujado es el 29)
  },
  samurai: {
    quieto:       { cuadros: '0-2,2-0', fps: 6, loop: true },  // Mira a un lado y vuelve
    risa:         { cuadros: '4-6', fps: 6, loop: true },
    caminar:      { cuadros: '8-13', fps: 10, loop: true },
    preparaArco:  { cuadros: '15', fps: 4 },               // Lo que dura es lo que apunta
    disparar:     { cuadros: '17-19', fps: 10, sueltaEnElUltimo: true },  // La flecha sale al llegar al último cuadro
    preparaSalto: { cuadros: '21', fps: 7 },
    subir:        { cuadros: '23' },
    caer:         { cuadros: '25' },
    aturdido:     { cuadros: '27-28', fps: 8 },
    despertar:    { cuadros: '30-31', fps: 8 },
    muerto:       { cuadros: '33-36', fps: 8 },
    brinco:       { cuadros: '38', alBajar: 'carga' },     // Sube del primer brinco estirado; al bajar, bolita
    carga:        { cuadros: '39-40', fps: 14, loop: true },  // Bolita: desde que baja del primer brinco y en el boulder roll
    preparaCarga: { cuadros: '21' }                        // Solo si la carga no tiene saltos
  },
  // Pato azul. Entre una animación y otra hay un cuadro vacío de separador
  // Toda la hoja del pato está dibujada mirando a la izquierda (espejo): caminaba al revés
  PatoAzul: {
    quieto:       { cuadros: '0', espejo: true },
    caminar:      { cuadros: '0-4', fps: 10, loop: true, espejo: true },
    tambor:       { cuadros: '6-7', fps: 10, loop: true, espejo: true },  // Golpea el tambor: avisa y tira los rayos
    subir:        { cuadros: '9-10', fps: 10, espejo: true },
    caer:         { cuadros: '12-13', fps: 10, loop: true, espejo: true },
    aturdido:     { cuadros: '15-16', fps: 8, loop: true, espejo: true },
    muerto:       { cuadros: '18-19', fps: 8, loop: true, espejo: true }   // Cabeza abajo: cae fuera de la pantalla
  },
  volador: {
    volar:        { cuadros: '0-3', fps: 10, loop: true },
    muerto:       { cuadros: '4-5', fps: 10, cae: false }  // Era su explosión: ya no se usa (cae con el primer cuadro de volar)
  }
};

export const claveAnimacion = (textura, nombre) => `${textura}-${nombre}`;

// '0-2,5' → [0, 1, 2, 5]
export function listaDeCuadros(texto) {
  return String(texto).split(',').flatMap(parte => {
    const [desde, hasta = desde] = parte.split('-').map(Number);
    const paso = hasta >= desde ? 1 : -1;
    return Array.from({ length: Math.abs(hasta - desde) + 1 }, (_, i) => desde + i * paso);
  });
}

// Lo que tarda en mostrar todos sus cuadros una vez (ms)
export const duracionAnimacion = (animacion) => listaDeCuadros(animacion.cuadros).length / (animacion.fps ?? 10) * 1000;

// Las crea BootScene una sola vez
// Da vuelta en la hoja los cuadros de las animaciones con 'espejo' (antes de crear las animaciones)
export function espejarCuadros(textures) {
  Object.entries(ANIMACIONES).forEach(([clave, lista]) => {
    const cuadros = [...new Set(Object.values(lista).filter(a => a.espejo).flatMap(a => listaDeCuadros(a.cuadros)))];
    if (!cuadros.length || !textures.exists(clave)) return;
    const textura = textures.get(clave);
    const imagen = textura.getSourceImage();
    const { width: ancho, height: alto } = textura.get(0);
    const lienzo = document.createElement('canvas');
    lienzo.width = imagen.width;
    lienzo.height = imagen.height;
    const ctx = lienzo.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(imagen, 0, 0);
    const columnas = Math.floor(imagen.width / ancho);
    cuadros.forEach(n => {
      const x = (n % columnas) * ancho, y = Math.floor(n / columnas) * alto;
      ctx.clearRect(x, y, ancho, alto);
      ctx.save();
      ctx.translate(x + ancho, y);
      ctx.scale(-1, 1);
      ctx.drawImage(imagen, x, y, ancho, alto, 0, 0, ancho, alto);
      ctx.restore();
    });
    textures.remove(clave);
    textures.addSpriteSheet(clave, lienzo, { frameWidth: ancho, frameHeight: alto });
  });
}

export function crearAnimaciones(anims) {
  Object.entries(ANIMACIONES).forEach(([textura, lista]) => {
    Object.entries(lista).forEach(([nombre, animacion]) => {
      anims.create({
        key: claveAnimacion(textura, nombre),
        frames: listaDeCuadros(animacion.cuadros).map(frame => ({ key: textura, frame })),
        frameRate: animacion.fps ?? 10,
        repeat: animacion.loop ? -1 : 0
      });
    });
  });
}
