import { i18n } from '../i18n.js';
import { ARRANQUE_DEBUG, CONFIG, TILES } from '../config.js';
import { GRAFICOS, GRAFICOS_ANIMADOS, GRAFICOS_ANIMADOS_24, GRAFICOS_CUADROS, GRAFICOS_UNA_VEZ } from '../datos/Graficos.js';
import { crearAnimaciones, espejarCuadros } from '../datos/Animaciones.js';
import { armarCartas } from '../reglas/Pergaminos.js';
import { EFECTOS } from '../datos/Pergaminos.js';
import { Guardado } from '../sistemas/Guardado.js';
import { nuevaPartida } from '../reglas/Partida.js';
import { aplicarAjustesGuardados, partidaDeGimnasio } from '../sistemas/Gimnasio.js';
import { cargarNiveles, registrarNiveles } from '../mundo/Niveles.js';

// Carga todos los recursos una sola vez, genera las texturas provisorias, crea las animaciones
// y recupera las preferencias guardadas. Después pasa al título (o directo a un nivel en modo debug).
export default class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    const barraFondo = this.add.rectangle(256, 144, 202, 10, 0x333333);
    const barra = this.add.rectangle(156, 144, 0, 6, 0x4ADE80).setOrigin(0, 0.5);
    this.load.on('progress', (valor) => { barra.width = 200 * valor; });
    this.load.once('complete', () => { barraFondo.destroy(); barra.destroy(); });

    cargarNiveles(this.load);

    // public/assets: musica/, sonidos/, sprites/ (hojas de cuadros), tiles/, fondos/, graficos/ (sueltos) y pergaminos/
    const A = 'public/assets/';
    this.load.image('fondo-cielo', `${A}fondos/Cielo.webp`);
    // Fondos de cada fase (ver CONFIG.FONDOS_FASE): se reemplaza el PNG para cambiarlos
    Object.values(CONFIG.FONDOS_FASE.archivos).filter(Boolean).forEach(archivo => this.load.image(`fondo-${archivo}`, `${A}fondos/${archivo}.png`));
    this.load.spritesheet('MapTileSet', `${A}tiles/MapTileSet.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('ninja', `${A}sprites/NinjaSpriteSheet.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('ninja_coop', `${A}sprites/NinjaCoopSprite.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('cuadrado', `${A}sprites/cuadrado.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('triangulo', `${A}sprites/triangulo.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('rombo', `${A}sprites/rombo.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('coin', `${A}sprites/coin.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('demonio', `${A}sprites/demonio.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('escudo_roto', `${A}sprites/escudo_roto-Sheet.png`, { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('bomba-humo', `${A}sprites/SmokeBomb-Sheet.png`, { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('bomba-humo-aire', `${A}sprites/SmokeBomb-Aire-Sheet.png`, { frameWidth: 48, frameHeight: 48 });

    GRAFICOS.forEach(clave => this.load.image(clave, `${A}graficos/${clave}.png`));
    // Íconos de los pergaminos: el de la carta y el grabado en la pared de la sala (archivos distintos, para cambiar uno sin el otro)
    EFECTOS.forEach(({ id }) => {
      this.load.image(`icono-perg-${id}`, `${A}pergaminos/cartas/${id}.png`);
      this.load.image(`grabado-perg-${id}`, `${A}pergaminos/grabados/${id}.png`);
    });
    [...GRAFICOS_ANIMADOS, ...GRAFICOS_CUADROS, ...GRAFICOS_UNA_VEZ].forEach(clave => this.load.spritesheet(clave, `${A}graficos/${clave}.png`, { frameWidth: 16, frameHeight: 16 }));
    GRAFICOS_ANIMADOS_24.forEach(clave => this.load.spritesheet(clave, `${A}graficos/${clave}.png`, { frameWidth: 24, frameHeight: 24 }));

    this.load.audio('musica-fondo', [`${A}musica/GameMusic.ogg`, `${A}musica/GameMusic.mp3`]);
    this.load.audio('musica-cueva', [`${A}musica/CaveMusic.mp3`]);
    this.load.audio('musica-agua', [`${A}musica/WaterMusic.mp3`]);
    this.load.audio('musica-jefe', [`${A}musica/BossMusic.mp3`]);
    this.load.audio('musica-win', [`${A}musica/WinMusic.ogg`, `${A}musica/WinMusic.mp3`]);
    this.load.audio('musica-lose', [`${A}musica/LoseMusic.ogg`, `${A}musica/LoseMusic.mp3`]);
    this.load.audio('snd-salto', [`${A}sonidos/Jump.ogg`, `${A}sonidos/Jump.mp3`]);
    this.load.audio('snd-caida', [`${A}sonidos/Fall.ogg`, `${A}sonidos/Fall.mp3`]);
    this.load.audio('snd-parry', [`${A}sonidos/Parry.ogg`, `${A}sonidos/Parry.mp3`]);
    this.load.audio('snd-grito', [`${A}sonidos/Shout.ogg`, `${A}sonidos/Shout.mp3`]);
    this.load.audio('snd-grito-final', [`${A}sonidos/FinalShout.ogg`, `${A}sonidos/FinalShout.mp3`]);
    this.load.audio('snd-shuriken', [`${A}sonidos/Shuriken.ogg`, `${A}sonidos/Shuriken.mp3`]);
    this.load.audio('snd-stun', [`${A}sonidos/Stun.ogg`, `${A}sonidos/Stun.mp3`]);
    this.load.audio('snd-aterrizaje-bien', [`${A}sonidos/aterrizaje_bien.wav`]);  // pcm_01 de los ripeados (provisorio)
    this.load.audio('snd-kiai', [`${A}sonidos/kiai_ei.wav`]);         // pcm_06 "ei!": el segundo tajo del combo de katana
    this.load.audio('snd-kiai-final', [`${A}sonidos/kiai_ataa.wav`]);  // pcm_04 "ataa!": el último tajo de cada vuelta del combo
    this.load.audio('snd-queja', [`${A}sonidos/queja_uh.wav`]);        // pcm_07 "uh!": un tajo del combo que falla
    this.load.audio('snd-anillo-carga', [`${A}sonidos/anillo_carga.wav`]);  // 38_ruido_largo_con_pitido_final: la carga del anillo de fuego
    this.load.audio('snd-anillo-tiro', [`${A}sonidos/anillo_tiro.wav`]);    // 29_ruido_medio: el tiro (CONFIG.ANILLO_FUEGO.sonido)
  }

  create() {
    registrarNiveles(this.cache);
    this.crearAnimaciones();

    i18n.setIdioma(Guardado.leer('idioma', 'es'));
    this.registry.set('volMusica', Guardado.leer('volMusica', 5));
    this.registry.set('volSonido', Guardado.leer('volSonido', 5));
    this.registry.set('record', Guardado.leer('record', 0));

    if (ARRANQUE_DEBUG.gimnasio) {
      aplicarAjustesGuardados();
      this.registry.set('partida', partidaDeGimnasio(ARRANQUE_DEBUG.jugadores, ARRANQUE_DEBUG.mapa));
      this.scene.start('NinjaMonchoScene');
    } else if (ARRANQUE_DEBUG.nivel) {
      const partida = nuevaPartida(ARRANQUE_DEBUG.jugadores, ARRANQUE_DEBUG.nivel);
      partida.jefeForzado = ARRANQUE_DEBUG.jefe;
      if (ARRANQUE_DEBUG.sala) {
        // Probar una sala: arranca en ella y después sigue el nivel pedido, sin forzar el mapa
        partida.enSala = true;
        partida.salaForzada = ARRANQUE_DEBUG.mapa;
        partida.cartas = armarCartas(partida);
      } else {
        partida.mapaForzado = ARRANQUE_DEBUG.mapa;
      }
      this.registry.set('partida', partida);
      this.scene.start('NinjaMonchoScene');
    } else {
      this.scene.start('TitleScene');
    }
  }

  // La bomba en dos dibujos: la bola (los pixeles iguales en todos los cuadros) y las chispas de la mecha (los que
  // cambian). El brillo de peligro va solo en la bola: con las chispas, el contorno cambiaba de forma 10 veces por
  // segundo y la bomba parecía temblar. Sale de graficos/bomba.png al cargar: el PNG no se toca
  separarBomba() {
    if (!this.textures.exists('bomba')) return;
    const img = this.textures.get('bomba').getSourceImage();
    const lado = 16, cuadros = Math.floor(img.width / lado);
    const lienzo = document.createElement('canvas');
    lienzo.width = img.width; lienzo.height = lado;
    const ctx = lienzo.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const origen = ctx.getImageData(0, 0, img.width, lado).data;
    const bola = this.textures.createCanvas('bomba-bola', lado, lado);
    const chispas = this.textures.createCanvas('bomba-chispas', img.width, lado);
    const datosBola = bola.context.createImageData(lado, lado);
    const datosChispas = chispas.context.createImageData(img.width, lado);
    const pixel = (x, y) => (y * img.width + x) * 4;
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
      const valores = [...Array(cuadros)].map((_, c) => origen.slice(pixel(c * lado + x, y), pixel(c * lado + x, y) + 4).join(','));
      if (valores.every(v => v === valores[0])) {
        datosBola.data.set(origen.slice(pixel(x, y), pixel(x, y) + 4), (y * lado + x) * 4);
      } else {
        for (let c = 0; c < cuadros; c++) datosChispas.data.set(origen.slice(pixel(c * lado + x, y), pixel(c * lado + x, y) + 4), pixel(c * lado + x, y));
      }
    }
    bola.context.putImageData(datosBola, 0, 0);
    chispas.context.putImageData(datosChispas, 0, 0);
    for (let c = 0; c < cuadros; c++) chispas.add(c, 0, c * lado, 0, lado, lado);
    bola.refresh();
    chispas.refresh();
    this.anims.create({ key: 'bomba-chispas', frames: [...Array(cuadros)].map((_, c) => ({ key: 'bomba-chispas', frame: c })), frameRate: 10, repeat: -1 });
  }

  crearAnimaciones() {
    [...GRAFICOS_ANIMADOS, ...GRAFICOS_ANIMADOS_24].forEach(clave => this.anims.create({
      key: clave, frames: this.anims.generateFrameNumbers(clave), frameRate: 10, repeat: -1
    }));
    this.separarBomba();
    // Si falta el PNG, no se crea: el juego sigue sin ese efecto
    GRAFICOS_UNA_VEZ.filter(clave => this.textures.exists(clave)).forEach(clave => this.anims.create({
      key: clave, frames: this.anims.generateFrameNumbers(clave), frameRate: 14, repeat: 0
    }));
    this.anims.create({
      key: 'tile-fuego', frameRate: 8, repeat: -1,
      frames: this.anims.generateFrameNumbers('MapTileSet', { start: TILES.FUEGO, end: TILES.FUEGO + TILES.CUADROS_FUEGO - 1 })
    });

    espejarCuadros(this.textures);  // Los cuadros dibujados al revés (espejo en datos/Animaciones.js)
    crearAnimaciones(this.anims);  // Las de Moncho y las de los enemigos con hoja de cuadros (datos/Animaciones.js)
    this.anims.create({ key: 'escudo-roto', frames: this.anims.generateFrameNumbers('escudo_roto', { start: 0, end: 3 }), frameRate: 8 });
    // Bomba de humo: 19 cuadros en dos filas de 16 (sistemas/BombaHumo.js)
    this.anims.create({ key: 'bomba-humo', frames: this.anims.generateFrameNumbers('bomba-humo', { start: 0, end: 18 }), frameRate: CONFIG.BOMBA_HUMO.fps });
    // La de sin base (en el aire): todos los cuadros que tenga. Mientras no exista la hoja, BombaHumo usa la de base
    if (this.textures.exists('bomba-humo-aire')) {
      this.anims.create({ key: 'bomba-humo-aire', frames: this.anims.generateFrameNumbers('bomba-humo-aire'), frameRate: CONFIG.BOMBA_HUMO.fps });
    }
  }
}
