// Control.js
// Una capa de entrada por jugador: traduce el teclado y el joystick en acciones. El ninja solo conoce las acciones,
// así que cambiar las teclas (TECLAS en config.js) o manejarlo de otra forma no toca su código.
import { PAD } from '../config.js';

const UMBRAL_STICK = 0.5;
const ZONA_MUERTA_APUNTE = 0.35;  // Por debajo, el stick no apunta (la katana usa las direcciones de siempre)

// Lectura segura de un botón del joystick (algunos mandos no reportan todos los botones)
const boton = (pad, indice) => !!(pad && pad.buttons[indice] && pad.buttons[indice].pressed);

export default class Control {
  constructor(scene, teclas) {
    this.scene = scene;
    this.teclas = scene.input.keyboard.addKeys(teclas);
    this.padIndice = null;
    this.padAnterior = {};
  }

  asignarPad(indice) {
    this.padIndice = indice;
  }

  obtenerPad() {
    const { gamepad } = this.scene.input;
    if (this.padIndice === null || !gamepad || gamepad.total === 0) return null;
    return gamepad.getPad(this.padIndice) || null;
  }

  leerPad() {
    const pad = this.obtenerPad();
    if (!pad) return {};
    const izqX = pad.leftStick ? pad.leftStick.x : 0;
    const izqY = pad.leftStick ? pad.leftStick.y : 0;
    const derX = pad.rightStick ? pad.rightStick.x : 0;
    const derY = pad.rightStick ? pad.rightStick.y : 0;
    return {
      izquierda: pad.left || izqX < -UMBRAL_STICK || derX < -UMBRAL_STICK,
      derecha: pad.right || izqX > UMBRAL_STICK || derX > UMBRAL_STICK,
      abajo: pad.down || izqY > UMBRAL_STICK || derY > UMBRAL_STICK,
      // Arriba solo si el stick va más para arriba que para el costado: corriendo en diagonal no apunta arriba
      arriba: pad.up || (izqY < -UMBRAL_STICK && -izqY > Math.abs(izqX)) || (derY < -UMBRAL_STICK && -derY > Math.abs(derX)),
      salto: boton(pad, PAD.A),
      dash: boton(pad, PAD.R1),
      ataque: boton(pad, PAD.X),
      especial: boton(pad, PAD.Y),
      // Para apuntar la katana: el stick que más se mueve, y la cruz
      stick: Math.hypot(izqX, izqY) >= Math.hypot(derX, derY) ? { x: izqX, y: izqY } : { x: derX, y: derY },
      cruz: { x: (pad.right ? 1 : 0) - (pad.left ? 1 : 0), y: (pad.down ? 1 : 0) - (pad.up ? 1 : 0) }
    };
  }

  // Hacia dónde apunta el jugador: el stick si se mueve (analógico), si no el teclado y la cruz (-1, 0 o 1)
  apunte(pad) {
    const { stick, cruz } = pad;
    if (stick && Math.hypot(stick.x, stick.y) > ZONA_MUERTA_APUNTE) return { x: stick.x, y: stick.y, analogico: true };
    const { left, right, down, up } = this.teclas;
    const x = Math.sign((right.isDown ? 1 : 0) - (left.isDown ? 1 : 0) + (cruz ? cruz.x : 0));
    const y = Math.sign((down.isDown ? 1 : 0) - (up.isDown ? 1 : 0) + (cruz ? cruz.y : 0));
    return { x, y, analogico: false };
  }

  // Devuelve qué botones están apretados y cuáles se apretaron recién. Hay que llamarlo una sola vez por cuadro.
  leer() {
    const pad = this.leerPad();
    const recien = (accion) => !!pad[accion] && !this.padAnterior[accion];
    const { JustDown } = Phaser.Input.Keyboard;
    const { left, right, down, up, salto, ataque, especial } = this.teclas;
    // JustDown da verdadero una sola vez por pulsación: se lee una vez y se usa en los dos lugares
    const toqueIzquierda = JustDown(left);
    const toqueDerecha = JustDown(right);

    const acciones = {
      izquierda: left.isDown || !!pad.izquierda,
      derecha: right.isDown || !!pad.derecha,
      abajo: down.isDown || !!pad.abajo,
      arriba: up.isDown || !!pad.arriba,
      salto: salto.isDown || !!pad.salto,
      especial: especial.isDown || !!pad.especial,  // Mantenido: carga la bomba

      recienIzquierda: toqueIzquierda || recien('izquierda'),
      recienDerecha: toqueDerecha || recien('derecha'),
      recienAbajo: JustDown(down) || recien('abajo'),
      // Solo teclado: el doble toque al costado es el dash del teclado. Con joystick el dash es R1, así no sale sin querer
      toqueIzquierda,
      toqueDerecha,
      recienSalto: JustDown(salto) || recien('salto'),
      recienDash: recien('dash'),
      recienAtaque: JustDown(ataque) || recien('ataque'),
      recienEspecial: JustDown(especial) || recien('especial'),
      apunte: this.apunte(pad)
    };
    this.padAnterior = pad;
    return acciones;
  }
}
