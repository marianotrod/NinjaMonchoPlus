import { i18n } from '../i18n.js';
import MenuInputManager, { barraVolumen } from '../entrada/MenuInputManager.js';
import { Sonido } from '../sistemas/Sonido.js';
import { estilo } from '../sistemas/Estilo.js';
import { descargarRegistro } from '../sistemas/Registro.js';

// Menú de pausa encima del juego (ESC / START): continuar, volúmenes y salir al título.
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super("PauseScene");
  }

  create() {
    this.add.rectangle(0, 0, 512, 288, 0x000000, 0.7).setOrigin(0, 0);
    this.add.text(256, 70, i18n.t('pausa'), estilo(16, '#FBBF24')).setOrigin(0.5);

    this.opciones = [
      { getTexto: () => i18n.t('continuar_juego'), accion: () => this.continuar(), modificar: () => {} },
      { getTexto: () => barraVolumen(i18n.t('opcion_musica'), this.registry.get('volMusica')), accion: () => {}, modificar: (dir) => Sonido.cambiarVolumen(this, 'volMusica', dir) },
      { getTexto: () => barraVolumen(i18n.t('opcion_sonido'), this.registry.get('volSonido')), accion: () => {}, modificar: (dir) => Sonido.cambiarVolumen(this, 'volSonido', dir) },
      // Registro de la partida: descarga los últimos segundos para revisar algo raro (sistemas/Registro.js)
      { getTexto: () => i18n.t('guardar_registro'), accion: () => this.guardarRegistro(), modificar: () => {} },
      { getTexto: () => i18n.t('salir_menu'), accion: () => this.salir(), modificar: () => {} }
    ];

    this.textos = this.opciones.map((opcion, i) => this.add.text(150, 120 + i * 26, opcion.getTexto(), estilo(8)).setOrigin(0, 0.5));
    this.cursor = this.add.text(134, 120, '>', estilo(8, '#FBBF24')).setOrigin(0.5);
    this.indice = 0;

    this.menuInput = new MenuInputManager(this);
  }

  update() {
    const input = this.menuInput.obtenerInput();
    if (input.up || input.down) {
      this.indice = (this.indice + (input.up ? -1 : 1) + this.opciones.length) % this.opciones.length;
      this.cursor.y = 120 + this.indice * 26;
    }
    if (input.left || input.right) {
      this.opciones[this.indice].modificar(input.left ? -1 : 1);
      this.textos.forEach((txt, i) => txt.setText(this.opciones[i].getTexto()));
    }
    if (input.confirm) this.opciones[this.indice].accion();
    if (input.cancel) this.continuar();
  }

  continuar() {
    this.scene.stop();
    this.scene.resume('UIScene');
    this.scene.resume('NinjaMonchoScene');
  }

  // Descarga el registro de la partida (lo que pasó en los últimos segundos) y avisa en el menú
  guardarRegistro() {
    descargarRegistro(this.scene.get('NinjaMonchoScene'));
    Sonido.beep(this, 880, 0.06, 0.08);
  }

  salir() {
    Sonido.detenerMusica();
    this.scene.stop('UIScene');
    this.scene.stop('NinjaMonchoScene');
    this.scene.start('TitleScene');
  }
}
