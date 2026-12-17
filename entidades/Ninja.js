// Ninja.js
// El jugador. Cada momento está en un solo estado (ESTADO): update() atiende el estado y, si el ninja está libre, actuar()
// aplica los controles en un orden fijo que importa para la sensación del movimiento.
// La protección también vive en un solo lugar: el estado y finProteccion, que lee el getter proteccion.
import { BANDO, CONFIG, DEBUG, FISICA, MUNDO, PROFUNDIDAD } from '../config.js';
import Control from '../entrada/Control.js';
import { fueraDeVista } from '../mundo/Mundo.js';
import { anotar } from '../sistemas/Registro.js';
import { PROTECCION } from '../reglas/Resolvedor.js';
import { ARMAS, dispararArma, equiparEnPartida, puedeDisparar } from './Armas.js';
import { Sonido } from '../sistemas/Sonido.js';
import { EVENTOS } from '../datos/Eventos.js';
import { arrojarLlave } from '../mundo/Rescate.js';
import { ANIMACIONES, claveAnimacion, duracionAnimacion } from '../datos/Animaciones.js';
import { aparecerConHumo } from '../sistemas/BombaHumo.js';
import { ARMA_ANILLO, soltarArmaTemporal } from './AnilloFuego.js';
import { juegoQuieto } from '../sistemas/PausaDeFase.js';
import { hayParedEntre, puntoMasCercano } from '../mundo/CargadorNivel.js';
import { soltarUnidad } from '../reglas/Malabar.js';

export const ESTADO = {
  APARECIENDO: 'apareciendo',   // Cae hasta tocar el piso, sin control
  LIBRE: 'libre',
  DASH: 'dash',
  SALTO_PARED: 'saltoPared',    // Un instante sin control horizontal después de saltar de la pared
  ATURDIDO: 'aturdido',
  ATERRIZANDO: 'aterrizando',   // Cayó de muy alto: un momento sin control
  RODANDO: 'rodando',           // Boulder: rueda dañando a lo que toca, intocable
  MUERTO: 'muerto',             // Golpe que costó una vida: cae fuera de la pantalla atravesando el escenario
  ELIMINADO: 'eliminado'        // Sin vidas: queda fuera de la partida
};

export default class Ninja extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, textura, teclas, animPrefix, indice) {
    super(scene, x, y, textura);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.sceneRef = scene;
    this.bando = BANDO.JUGADORES;
    this.animPrefix = animPrefix;
    this.indice = indice; // 0 = Jugador 1, 1 = Jugador 2

    // El build de este jugador: lo que le dieron los pergaminos. Es el mismo objeto que guarda la partida.
    this.mods = scene.partida.mods.jugadores[indice];
    this.factorSalto = Math.sqrt(this.mods.salto); // +25 % de altura = velocidad * raíz(1,25)

    this.setGravityY(FISICA.gravedadJugador);
    this.setCollideWorldBounds(true);
    this.body.setSize(10, 16);
    this.body.setOffset(3, 0);
    this.setDepth(PROFUNDIDAD.NINJA);

    this.estado = ESTADO.APARECIENDO;
    this.finAturdido = 0;
    this.finProteccion = 0;
    this.parpadeo = null;
    this.alfaParpadeo = 0.2;
    this.reaparece = false;   // Aparece después de morir: al tocar el piso sigue protegido un rato

    // --- VARIABLES DE HABILIDADES Y CONTROL ---
    this.tieneControlAereo = true;
    this.bufferSaltoTimer = 0;
    this.coyoteTimer = 0;
    this.dropThroughTimer = 0;
    this.tiempoUltimoTap = { left: 0, right: 0 };
    this.saltoCortable = false;
    this.alturaCaida = 0;      // Lo que lleva cayendo desde que empezó a bajar (px)
    this.enAire = false;
    this.ultimoSalto = -9999;  // Cuándo apretó saltar por última vez: para el boulder
    this.miraPared = false;    // Después del salto de pared vuela mirando la pared (está dado vuelta: flipX al revés)
    this.finLanzar = 0;        // Hasta cuándo se ve que tira el arma
    this.finAterrizajeJusto = 0;
    this.aterrizajeCorregible = 0;
    this.reboteHasta = 0;        // Hasta cuándo apretar saltar es el rebote alto (recién cayó sobre algo)
    this.reboteBase = FISICA.pisoton;
    this.quietoDesde = null;   // Desde cuándo está quieto en el piso: al rato hace las poses

    // El dash pide dos cosas: que haya pasado el cooldown y que se haya recargado tocando piso, pared o un enemigo
    this.dashDisponible = true;
    this.ultimoDashTimer = 0;

    // --- COMBATE ---
    this.katana = null;
    this.katanaGolpeados = new Set();
    this.ultimoAtaque = -9999;
    this.arma = null;
    this.municion = 0;
    this.bumeranActivo = null;

    // Banderas para interactuar con plataformas
    this.quiereAtravesarOneWay = false;
    this.ultimoToqueAbajo = -Infinity;

    this.control = new Control(scene, teclas);

    // Movimientos especiales: el nivel de cada uno (0 = no lo tiene). Es el mismo objeto que guarda la partida.
    this.habilidades = scene.partida.habilidades[indice];
    this.proximoDisparo = 0;
    // El arma sigue de un nivel al otro, con la munición completa
    const arma = scene.partida.armas[indice];
    if (arma) {
      this.arma = arma.tipo;
      this.municion = arma.municion;
    }

    this.estadoDebugHabilidades = 0;
    this.saltoExtraDisponible = false;
    if (DEBUG) {
      this.teclaDebug = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.BACKSPACE);
      this.teclaAvPag = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.PAGE_DOWN);
    }
  }

  get muerto() { return this.estado === ESTADO.MUERTO; }
  get eliminado() { return this.estado === ESTADO.ELIMINADO; }
  get apareciendo() { return this.estado === ESTADO.APARECIENDO; }
  get aturdido() { return this.estado === ESTADO.ATURDIDO; }
  get rodando() { return this.estado === ESTADO.RODANDO; }

  // Animaciones de datos/Animaciones.js (las mismas para las dos hojas). reiniciar: la empieza aunque ya esté andando.
  // Sin reiniciar, si ya es la animación de ahora no la toca: una sin loop que terminó queda en su último cuadro
  // (play con ignoreIfPlaying la volvería a arrancar, porque terminada ya no cuenta como "sonando")
  reproducir(nombre, reiniciar = false) {
    const clave = claveAnimacion(this.texture.key, nombre);
    if (!reiniciar && this.anims.currentAnim && this.anims.currentAnim.key === clave) return;
    this.anims.play(clave);
  }

  // Quieto: primero el cuadro de siempre; si sigue quieto un rato, las poses
  animacionQuieto() {
    const ahora = this.sceneRef.time.now;
    if (this.quietoDesde === null) this.quietoDesde = ahora;
    return ahora - this.quietoDesde >= ANIMACIONES[this.texture.key].poses.espera ? 'poses' : 'idle';
  }

  duracionDe(nombre) {
    return duracionAnimacion(ANIMACIONES[this.texture.key][nombre]);
  }

  // Después del salto de pared mira la pared de la que salió (el dibujo es así). Al volver a mirar adelante se da vuelta.
  mirarPared() {
    this.miraPared = true;
    this.setFlipX(!this.flipX);
    this.reproducir('saltoPared', true);
  }

  dejarDeMirarPared() {
    if (!this.miraPared) return;
    this.miraPared = false;
    this.setFlipX(!this.flipX);
  }

  // Intocable por su estado: apareciendo, aturdido, muerto, rodando, en el salto de pared protegido o en la protección
  // después de un golpe (finProteccion). Parpadea mientras dura
  get intocablePorEstado() {
    const sinControl = this.apareciendo || this.aturdido || this.muerto || this.rodando;
    const saltoProtegido = this.enSaltoPared && this.habilidades.wallJump >= 2; // Salto de pared nivel 2
    return sinControl || saltoProtegido || this.sceneRef.time.now < this.finProteccion;
  }

  // Su estado manda; si no, la de los ninjas en esta fase (reglas/Fases.js)
  get proteccion() {
    if (this.intocablePorEstado) return PROTECCION.INTOCABLE;
    return (this.sceneRef.reglas && this.sceneRef.reglas.ninjas) || PROTECCION.NORMAL;
  }

  // Lo que dura está en finProteccion. El parpadeo solo lo muestra, y lo maneja actualizarParpadeo.
  proteger(ms, alfa = 0.2) {
    this.finProteccion = this.sceneRef.time.now + ms;
    this.alfaParpadeo = alfa;
  }

  // Todo lo intocable parpadea mientras lo es
  actualizarParpadeo() {
    const intocable = !this.muerto && this.intocablePorEstado;
    if (intocable && !this.parpadeo) this.parpadear(this.alfaParpadeo);
    else if (!intocable) {
      this.dejarDeParpadear();
      this.alfaParpadeo = 0.2;
    }
  }

  parpadear(alfa) {
    this.dejarDeParpadear();
    const { duracion, duro } = CONFIG.PARPADEO;
    this.parpadeo = this.sceneRef.tweens.add({ targets: this, alpha: alfa, duration: duracion, yoyo: true, repeat: -1, ease: duro ? 'Stepped' : 'Linear' });
  }

  dejarDeParpadear() {
    if (!this.parpadeo) return;
    this.parpadeo.remove();
    this.parpadeo = null;
    this.setAlpha(1);
  }

  tieneHabilidad(nombre) {
    if (this.estadoDebugHabilidades === 1) return true;
    if (this.estadoDebugHabilidades === 2 || this.sceneRef.reglas.soloBasico) return false;
    return this.habilidades[nombre] > 0;
  }

  actualizarDebug() {
    if (Phaser.Input.Keyboard.JustDown(this.teclaDebug)) {
      this.estadoDebugHabilidades = (this.estadoDebugHabilidades + 1) % 3;
      let colorVisual;
      if (this.estadoDebugHabilidades === 0) {
          colorVisual = 0xffffff;
          console.log(`${this.animPrefix}: ESTADO NORMAL`);
      } else if (this.estadoDebugHabilidades === 1) {
          colorVisual = 0xFBBF24;
          console.log(`${this.animPrefix}: TODO DESBLOQUEADO`);
      } else {
          colorVisual = 0xEF4444;
          console.log(`${this.animPrefix}: TODO BLOQUEADO`);
      }
      this.setTint(colorVisual);
      this.sceneRef.time.delayedCall(300, () => this.clearTint());
    }

    if (Phaser.Input.Keyboard.JustDown(this.teclaAvPag)) {
      this.sceneRef.modoDiosActivo = !this.sceneRef.modoDiosActivo;
      console.log("Modo Test Win/Lose:", this.sceneRef.modoDiosActivo ? "ACTIVADO (Inmune a derrota/victoria)" : "DESACTIVADO (Normal)");
      this.setTint(this.sceneRef.modoDiosActivo ? 0x00FFFF : 0xFFFFFF);
      this.sceneRef.time.delayedCall(400, () => this.clearTint());
    }
  }

  update() {
    if (this.eliminado) return;
    if (DEBUG) this.actualizarDebug();
    this.actualizarParpadeo();
    if (this.miraPared && this.estado !== ESTADO.LIBRE && !this.enSaltoPared) this.dejarDeMirarPared();

    if (this.muerto) {
      this.reproducir('stun');
      if (!this.caidaAvisada && this.body.top > this.sceneRef.scale.height + 8) {
        this.caidaAvisada = true;
        this.sceneRef.jugadorCayoFuera(this);
      }
      return;
    }

    const input = this.entradaConPausa(this.control.leer());
    this.ultimoInput = input;  // Para el registro de la partida
    this.aplicarGravedad();
    // Si pasa a un estado sin control (golpe, muerte, aparecer), se suelta de la pared. El dash maneja su gravedad.
    if (this.agarre && this.estado !== ESTADO.LIBRE && this.estado !== ESTADO.DASH) this.soltarPared();
    if (this.rayaPared && this.estado !== ESTADO.LIBRE) this.rayaPared.setVisible(false);

    if (this.katana) {
      this.posicionarKatana();
      this.sceneRef.procesarKatana(this);
    }
    // Pausa de fase con el juego quieto (el cartel): no actúa (lo que apriete queda guardado en entradaConPausa)
    if (juegoQuieto(this.sceneRef)) return;

    // Cada estado sin control decide si ya terminó; si terminó, en este mismo cuadro el ninja actúa
    if (this.apareciendo && !this.terminoDeAparecer()) return;
    if (this.aturdido && !this.terminoAturdimiento()) return;
    if (this.estado === ESTADO.ATERRIZANDO && !this.terminoAterrizaje(input)) return;
    if (this.rodando) {
      this.seguirRodando();
      return;
    }
    if (this.estado === ESTADO.DASH) return;
    // Ya eligió su pergamino: espera quieto a que termine la sala
    if (this.congelado) {
      this.setVelocityX(0);
      this.reproducir(this.animacionQuieto());
      return;
    }
    // Malabar: unido a un enemigo (reglas/Malabar.js) solo pega. Si el combo ya no está (el enemigo murió por otra
    // cosa), vuelve a su cuerpo
    if (this.combo) {
      const { enemigo } = this.combo;
      if (enemigo.active && !enemigo.muerto && enemigo.malabar && (enemigo.malabar.unido || enemigo.malabar.modo === 'piso')) {
        this.actuarEnCombo(input);
        return;
      }
      soltarUnidad(this);
    }

    this.actuar(input);
  }

  // Unido a un enemigo en el malabar: sin poderes (ni salto, dash, armas o pergaminos); pega, camina más despacio
  // (FISICA.malabar.velocidadUnido, sin el pergamino de velocidad) sin darse vuelta, y cada golpe le da su saltito (cae
  // despacito, como en el malabar suelto). Pegar mirando al otro lado lo da vuelta y suelta al que llevaba (se corta
  // su combo; ver Malabar.seguirMalabar)
  actuarEnCombo(input) {
    const ahora = this.sceneRef.time.now;
    const direccion = this.flipX ? -1 : 1;
    if (input.recienAtaque && ((input.izquierda && direccion > 0) || (input.derecha && direccion < 0))) {
      this.combo.suelta = true;
      this.setFlipX(direccion > 0);
    }
    // Unido, el tajo sale siempre derecho (al que lleva delante); arriba o abajo deciden el lanzador y el remate
    if (input.recienAtaque) this.atacar();
    else if (this.ataquePendiente) this.atacarPendiente();
    if (this.combo.acercar && this.acercarseAlCombo(ahora)) return;
    const enElPiso = this.body.touching.down || this.body.blocked.down;
    const tope = FISICA.velocidadCarrera * FISICA.malabar.velocidadUnido;
    const objetivo = input.izquierda ? -tope : (input.derecha ? tope : 0);
    const vx = Phaser.Math.Linear(this.body.velocity.x, objetivo, enElPiso ? FISICA.suavizado : FISICA.suavizadoAire);
    this.setVelocityX(Math.abs(vx) < 5 && objetivo === 0 ? 0 : vx);
    if (enElPiso) this.flotarHasta = 0;
    else if (ahora < (this.flotarHasta ?? 0) && this.body.velocity.y > FISICA.malabar.caidaFlotando) this.setVelocityY(FISICA.malabar.caidaFlotando);
    this.enAire = !enElPiso;
    this.animar(enElPiso);
  }

  // Al empezar la unidad, Moncho va hasta el enemigo (FISICA.malabar.acercarse): la velocidad justa para llegar a tiempo.
  // Llegó (o se acabó el tiempo, o algo lo frenó): queda quieto y el enemigo pasa a ir pegado. Devuelve si sigue yendo
  acercarseAlCombo(ahora) {
    const { acercar, cuerpo, dir } = this.combo;
    const nb = this.body;
    const centro = nb.x + (dir > 0 ? cuerpo.w / 2 : nb.width - cuerpo.w / 2);
    const dx = acercar.x - centro, dy = acercar.abajo - nb.bottom;
    const quedan = (acercar.hasta - ahora) / 1000;
    if (quedan <= 0 || Math.hypot(dx, dy) < 1) {
      this.combo.acercar = null;
      this.setVelocity(0, 0);
      return false;
    }
    const t = Math.max(quedan, 1 / 60);
    this.setVelocity(dx / t, dy / t);
    this.enAire = true;
    this.animar(false);
    return true;
  }

  // Mientras el juego está quieto en la pausa de fase el ninja no actúa: lo que se aprieta (recien..., toque...) se
  // guarda y sale en el primer cuadro en que el mundo vuelve a moverse. Lo mantenido (dirección, salto) se lee normal.
  entradaConPausa(input) {
    if (juegoQuieto(this.sceneRef)) {
      this.entradaGuardada ??= {};
      Object.keys(input).forEach(clave => {
        if ((clave.startsWith('recien') || clave.startsWith('toque')) && input[clave]) this.entradaGuardada[clave] = true;
      });
      return input;
    }
    if (!this.entradaGuardada) return input;
    const guardada = this.entradaGuardada;
    this.entradaGuardada = null;
    return { ...input, ...guardada };
  }

  terminoDeAparecer() {
    this.setVelocityX(0);
    this.reproducir('caer');
    if (!this.body.touching.down && !this.body.blocked.down) return false;
    this.estado = ESTADO.LIBRE;
    this.finProteccion = this.sceneRef.time.now + (this.reaparece ? CONFIG.INVUL_RESPAWN : CONFIG.INVUL_INICIO);
    this.reaparece = false;
    return true;
  }

  terminoAturdimiento() {
    if (this.sceneRef.time.now < this.finAturdido) {
      this.reproducir('stun');
      return false;
    }
    this.estado = ESTADO.LIBRE;
    this.proteger(FISICA.parpadeoGolpe);
    return true;
  }

  get enSaltoPared() {
    return this.estado === ESTADO.SALTO_PARED;
  }

  get quiereSaltar() {
    return this.sceneRef.time.now < this.bufferSaltoTimer;
  }

  // Los controles en orden. Cada salto o dash que se usa corta lo que sigue, así que este orden no se puede cambiar sin probar.
  actuar(input) {
    // Mirando la pared: atacar, disparar o el dash lo dan vuelta antes, así van hacia adelante
    if (input.recienAtaque || input.recienEspecial || input.recienDash) this.dejarDeMirarPared();
    if (input.recienAtaque) this.atacar({ arriba: input.arriba, apunte: input.apunte });
    else if (this.ataquePendiente) this.atacarPendiente();
    if (input.recienEspecial) {
      if (this.puedeCargar()) this.empezarCarga();
      else this.usarEspecial();
    }
    if (this.cargaArma) this.seguirCarga(input.especial);

    const ahora = this.sceneRef.time.now;
    // Parado en el piso no hay rebote alto: cayendo sobre una moneda (que no lo hace rebotar) la ventana quedaba
    // abierta, y el salto normal de al tocar el piso salía como un súper salto
    if (this.body.blocked.down) this.reboteHasta = 0;
    if (input.recienSalto) {
      this.bufferSaltoTimer = ahora + FISICA.bufferSalto;
      this.ultimoSalto = ahora;
      // Recién cayó sobre algo: apretar enseguida es el rebote alto (o el perfecto, si fue casi en el momento)
      if (ahora < this.reboteHasta) this.rebotar(this.reboteBase, ahora - this.reboteContacto <= FISICA.rebote.perfecto.ventana, ahora - this.reboteContacto);
    }
    this.cortarSaltoSiSuelta(input);

    let enElPiso = this.body.touching.down || this.body.blocked.down;
    // Cayendo y empujando contra una pared, la física puede tomar la esquina del bloque de la pared como piso (resuelve
    // primero lo vertical): eso no es estar en el piso. Si no, el ninja queda parado en el costado de la pared.
    if (enElPiso && (this.body.blocked.left || this.body.blocked.right) && !this.hayPisoDebajo()) enElPiso = false;
    // Fuera de la pantalla no hay agarre: si no, el ninja podría colgarse de una pared que no se ve.
    // Solo cuentan las paredes (blocked): el compañero o un enemigo al costado no son pared.
    const hayAgarre = !fueraDeVista(this);
    const paredIzquierda = hayAgarre && this.body.blocked.left;
    const paredDerecha = hayAgarre && this.body.blocked.right;
    const tocandoPared = paredIzquierda || paredDerecha;
    this.registrarPared(enElPiso, paredIzquierda, paredDerecha, ahora);
    this.mostrarAyudaPared(ahora);

    this.medirCaida(enElPiso, tocandoPared);
    if (enElPiso && this.enAire && this.aterrizar(ahora)) return;
    this.enAire = !enElPiso;

    if (enElPiso || tocandoPared) this.dashDisponible = true;
    if (this.intentarDash(input, ahora)) return;

    this.prepararCaida(input, enElPiso, ahora);

    // Primero el salto de pared (si saltó a tiempo), después el agarre (trepar con el salto)
    if (!enElPiso) this.intentarSaltoPared(input, ahora);
    const agarrado = !enElPiso && hayAgarre && this.agarrarPared(input, paredIzquierda, paredDerecha, ahora);
    if (!agarrado && (enElPiso || !hayAgarre)) this.soltarPared();

    const puedeUsarCoyote = ahora < this.coyoteTimer;
    if ((enElPiso || puedeUsarCoyote) && this.quiereSaltar) {
      this.setVelocityY(FISICA.salto * this.factorSalto);
      anotar(this.sceneRef, 'salto', { coyote: !(this.body.blocked.down || this.body.touching.down) }, this);
      enElPiso = false;
      this.bufferSaltoTimer = 0;
      this.coyoteTimer = 0;
      this.saltoCortable = true;
      Sonido.efecto(this.sceneRef, 'snd-salto', 1);
    }

    // Caída pesada: doble toque abajo en el aire. Sigue hasta tocar el piso o agarrarse de una pared.
    if (input.recienAbajo) {
      const dobleToque = ahora - this.ultimoToqueAbajo < FISICA.dobleToque;
      this.ultimoToqueAbajo = dobleToque ? -Infinity : ahora;
      if (dobleToque && !enElPiso && !agarrado && this.tieneHabilidad('caidaPesada')) {
        this.enCaidaPesada = true;
        this.inicioCaidaPesada = this.y;  // La fuerza de la onda sale de lo que cae desde acá
      }
    }
    if (agarrado) this.enCaidaPesada = false;
    if (!enElPiso && this.enCaidaPesada) this.setVelocityY(FISICA.caidaRapida);
    // Malabar: un rato después de cada golpe en el aire cae despacito (air time). Abajo o el piso lo cortan
    if (enElPiso || input.abajo || this.enCaidaPesada) this.flotarHasta = 0;
    else if (ahora < (this.flotarHasta ?? 0) && this.body.velocity.y > FISICA.malabar.caidaFlotando) this.setVelocityY(FISICA.malabar.caidaFlotando);
    // Caída pesada: al golpear el piso, la onda; nivel 2: además salen dos bolas celestes
    if (enElPiso && this.enCaidaPesada) {
      this.enCaidaPesada = false;
      this.sceneRef.ondaCaidaPesada(this, this.y - (this.inicioCaidaPesada ?? this.y));
      if (this.habilidades.caidaPesada >= 2 && !this.sceneRef.reglas.soloBasico) this.sceneRef.soltarBolasCelestes(this);
    }

    if (!enElPiso && !this.tieneControlAereo && !input.izquierda && !input.derecha) {
      this.tieneControlAereo = true;
    }
    // Deja de mirar la pared al tocar el piso o una pared, o apenas recupera el control del salto (termina el bloqueo)
    if (enElPiso || agarrado || !this.enSaltoPared) this.dejarDeMirarPared();
    // Agarrado no empuja contra la pared (alcanza con que esté al lado): empujar hace que la física tome la esquina del
    // bloque de abajo como piso o como techo y lo trabe
    if (this.impulso && this.impulso.hastaPiso !== null && enElPiso && this.sceneRef.time.now >= this.impulso.hastaPiso) this.impulso = null;
    const impulso = this.impulsoActivo;  // La atracción del golpe, el retroceso o la salida de la trepada mandan un instante
    if (impulso) {
      this.setVelocityX(impulso.vx);
      if (impulso.vy !== null && impulso.vy !== undefined) this.setVelocityY(impulso.vy);
    } else if (!this.enSaltoPared && !this.agarre && (enElPiso || this.tieneControlAereo)) this.moverHorizontal(input, enElPiso);

    if (!enElPiso && !this.enSaltoPared && !agarrado) this.intentarDobleSalto();

    this.animar(enElPiso);
  }

  // Salto variable: soltar el botón en plena subida corta el salto
  cortarSaltoSiSuelta(input) {
    if (this.body.velocity.y >= 0) this.saltoCortable = false;
    if (this.saltoCortable && !input.salto) {
      this.setVelocityY(this.body.velocity.y * FISICA.corteSalto);
      this.saltoCortable = false;
    }
  }

  intentarDash(input, ahora) {
    const puedeDashear = this.tieneHabilidad('dash') && this.dashDisponible && ahora >= this.ultimoDashTimer;
    const dobleToque = (lado, recien, direccion) => {
      if (!recien) return false;
      if (ahora - this.tiempoUltimoTap[lado] < FISICA.dobleToque && puedeDashear) {
        this.ejecutarDash(direccion);
        return true;
      }
      this.tiempoUltimoTap[lado] = ahora;
      return false;
    };
    if (dobleToque('left', input.toqueIzquierda, -1) || dobleToque('right', input.toqueDerecha, 1)) return true;

    if (input.recienDash && puedeDashear) {
      const mirando = this.flipX ? -1 : 1;
      this.ejecutarDash(input.izquierda ? -1 : (input.derecha ? 1 : mirando));
      return true;
    }
    return false;
  }

  // Lo que recarga el piso y las dos formas de usar abajo: caída pesada en el aire y atravesar pasarelas
  prepararCaida(input, enElPiso, ahora) {

    if (enElPiso) {
      this.tieneControlAereo = true;
      this.body.allowGravity = true;
      this.coyoteTimer = ahora + FISICA.coyote;
      if (this.tieneHabilidad('dobleSalto')) this.saltoExtraDisponible = true;
      if (input.abajo) this.dropThroughTimer = ahora + 200;
    }
    this.quiereAtravesarOneWay = ahora < this.dropThroughTimer;
  }

  // Llegada a una pared: el salto de pared vale solo un instante desde que llega (FISICA.ventanaSaltoPared), aunque
  // ya se haya despegado (por ejemplo, al apretar hacia afuera justo antes del salto).
  // También hay un "coyote" de pared: si se despegó dentro de la ventana, tiene FISICA.coyotePared más desde que se despegó.
  registrarPared(enElPiso, paredIzquierda, paredDerecha, ahora) {
    const lado = paredIzquierda ? -1 : (paredDerecha ? 1 : 0);
    if (enElPiso) this.llegadaPared = null;
    // Agarrado o trepando, volver a tocar la pared (después de cada saltito) no es una llegada nueva
    else if (lado !== 0 && lado !== this.ladoPared && !this.agarre) this.llegadaPared = { lado, desde: ahora, hasta: null };
    else if (lado === 0 && this.llegadaPared && this.llegadaPared.hasta === null) this.llegadaPared.hasta = ahora;
    this.ladoPared = enElPiso ? 0 : lado;
  }

  // Si todavía vale el salto de pared desde la última llegada
  saltoParedATiempo(llegada, ahora) {
    return this.tiempoSaltoPared(llegada, ahora) > 0;
  }

  // Lo que le queda para hacer el salto de pared (ms), y de cuánto era la ventana
  tiempoSaltoPared(llegada, ahora) {
    const { ventanaSaltoPared, coyotePared } = FISICA;
    const enVentana = ventanaSaltoPared - (ahora - llegada.desde);
    // Se despegó dentro de la ventana: le queda el coyote desde que se despegó
    const despegado = llegada.hasta !== null && llegada.hasta - llegada.desde <= ventanaSaltoPared;
    const enCoyote = despegado ? coyotePared - (ahora - llegada.hasta) : 0;
    return Math.max(0, enVentana, enCoyote);
  }

  // Ayuda visual (FISICA.ayudaSaltoPared): una rayita en la pared que se apaga mientras se acaba la ventana del salto
  mostrarAyudaPared(ahora) {
    const llegada = this.llegadaPared;
    const queda = FISICA.ayudaSaltoPared && llegada && this.tieneHabilidad('wallJump') ? this.tiempoSaltoPared(llegada, ahora) : 0;
    if (queda <= 0) {
      if (this.rayaPared) this.rayaPared.setVisible(false);
      return;
    }
    if (!this.rayaPared) this.rayaPared = this.sceneRef.add.rectangle(0, 0, 2, 14, 0x7dd3fc).setDepth(16);
    const x = llegada.lado < 0 ? this.body.left - 1 : this.body.right + 1;
    this.rayaPared.setPosition(x, this.y).setVisible(true).setAlpha(Math.min(1, queda / FISICA.ventanaSaltoPared));
  }

  // En la fila de arriba que no se ve (offscreen): ahí no hay doble salto ni salto de pared
  get enFilaOculta() {
    return this.y < 0;
  }

  // Salto de pared (pergamino): es cuestión de timing y de dirección. Hay que saltar apretando hacia el lado contrario
  // a la pared, al llegar o un instante después de despegarse. Saltar apretando contra la pared es trepar.
  intentarSaltoPared(input, ahora) {
    const llegada = this.llegadaPared;
    if (!this.quiereSaltar || !llegada || !this.tieneHabilidad('wallJump') || this.enFilaOculta) return false;
    const haciaAfuera = llegada.lado < 0 ? input.derecha : input.izquierda;
    if (!haciaAfuera) return false;
    if (!this.saltoParedATiempo(llegada, ahora)) return false;
    const paredIzquierda = llegada.lado < 0;
    this.llegadaPared = null;
    this.enCaidaPesada = false;
    this.soltarPared();
    if (this.rayaPared) this.rayaPared.setVisible(false);
    if (!this.enSaltoPared) {
      this.sceneRef.time.delayedCall(FISICA.bloqueoSaltoPared, () => {
        if (this.enSaltoPared) this.estado = ESTADO.LIBRE;
      });
    }
    this.estado = ESTADO.SALTO_PARED;
    this.tieneControlAereo = false;
    this.bufferSaltoTimer = 0;
    this.saltoCortable = true;
    this.setVelocityY(FISICA.saltoPared * this.factorSalto);
    anotar(this.sceneRef, 'salto de pared', {}, this);
    this.flotandoPared = true;   // Sube con menos gravedad hasta que empieza a bajar (aplicarGravedad)
    this.setVelocityX(paredIzquierda ? FISICA.empujePared : -FISICA.empujePared);
    this.setFlipX(!paredIzquierda);
    this.mirarPared();
    Sonido.efecto(this.sceneRef, 'snd-salto', 1.2);
    return true;
  }

  // Agarre de pared, sin pergamino: en el aire y empujando contra la pared se queda colgado; después de un rato se
  // desliza. Con el salto trepa un poquito y el agarre empieza de nuevo. Soltando la dirección, cae.
  // Devuelve si está agarrado (entonces el salto no es doble salto).
  agarrarPared(input, paredIzquierda, paredDerecha, ahora) {
    // Para agarrarse hay que chocar la pared; para seguir agarrado alcanza con que esté al lado y se apriete hacia ella
    // (trepando no se empuja contra la pared: si no, la física toma el bloque de arriba como un techo y frena el saltito)
    const lado = this.agarre ? this.agarre.lado : (paredIzquierda ? -1 : (paredDerecha ? 1 : 0));
    const hacia = lado < 0 ? input.izquierda : (lado > 0 ? input.derecha : false);
    const empujando = hacia && (this.agarre ? this.hayParedAl(lado) : true);
    if (!empujando || this.enSaltoPared) {
      // Trepando pasó el borde de arriba: la salida lo lleva hacia arriba de la pared, suave
      const salida = FISICA.agarrePared.salida;
      const coronando = this.agarre && this.agarre.trepando && hacia && !this.enSaltoPared;
      this.soltarPared();
      if (coronando && salida.activa) this.impulsar('salida', lado * salida.velocidad, salida.duracion, { hastaPiso: salida.minimo });
      return false;
    }
    const config = FISICA.agarrePared;
    const vy = this.body.velocity.y;
    if (!this.agarre) {
      if (vy < 0) return false;  // Subiendo pasa de largo: se agarra cuando empieza a bajar
      this.agarre = { lado, desde: ahora, trepando: false, proximoTrepe: 0 };
    }
    const agarre = this.agarre;
    if (agarre.trepando) {
      if (vy < 0) return true;
      agarre.trepando = false;   // Terminó el saltito: se vuelve a agarrar y el deslizamiento empieza de nuevo
      agarre.desde = ahora;
    }
    if (this.quiereSaltar && ahora >= agarre.proximoTrepe) {
      agarre.trepando = true;
      agarre.proximoTrepe = ahora + config.esperaTrepar;
      this.bufferSaltoTimer = 0;
      this.saltoCortable = false;
      this.body.allowGravity = true;
      this.setVelocity(0, config.trepar);
      this.reproducir('trepar', true);
      Sonido.efecto(this.sceneRef, 'snd-salto', 0.4, { rate: 1.4 });
      return true;
    }
    const colgado = ahora - agarre.desde < config.duracion;
    this.setVelocityX(0);
    this.body.allowGravity = !colgado;
    if (colgado) this.setVelocityY(0);
    else if (vy > config.deslizar) this.setVelocityY(config.deslizar);
    return true;
  }

  // Hay algo debajo del cuerpo (bloque, pasarela, el compañero...), sin contar los bordes: ahí puede estar la pared
  hayPisoDebajo() {
    const { body } = this;
    return this.sceneRef.physics.overlapRect(body.left + 2, body.bottom, body.width - 4, 2, true, true).some(cuerpo => cuerpo !== body);
  }

  // Hay una pared (no una pasarela) pegada al costado
  hayParedAl(lado) {
    const { body } = this;
    const x = lado < 0 ? body.left - 2 : body.right;
    return this.sceneRef.physics.overlapRect(x, body.top + 2, 2, body.height - 4, false, true)
      .some(cuerpo => !(cuerpo.gameObject && cuerpo.gameObject.esOneWay));
  }

  // Después de un salto de pared sube más flotón, hasta que empieza a bajar o pasa a otra cosa
  aplicarGravedad() {
    const libre = this.estado === ESTADO.LIBRE || this.enSaltoPared;
    if (this.flotandoPared && (!libre || this.body.velocity.y >= 0 || this.agarre)) this.flotandoPared = false;
    const gravedad = FISICA.gravedadJugador;
    const total = FISICA.gravedadMundo + gravedad;
    const buscada = this.flotandoPared ? total * FISICA.gravedadSaltoPared - FISICA.gravedadMundo : gravedad;
    if (this.body.gravity.y !== buscada) this.body.setGravityY(buscada);
  }

  soltarPared() {
    if (!this.agarre) return;
    this.agarre = null;
    this.body.allowGravity = true;
  }

  // Para las pruebas y los cuadros nuevos: agarrado, deslizando, trepando o null
  get estadoPared() {
    const agarre = this.agarre;
    if (!agarre) return null;
    if (agarre.trepando) return 'trepando';
    return this.sceneRef.time.now - agarre.desde < FISICA.agarrePared.duracion ? 'agarrado' : 'deslizando';
  }

  moverHorizontal(input, enElPiso) {
    const { velocity } = this.body;
    const tope = FISICA.velocidadCarrera * this.mods.velocidad;
    if (input.izquierda || input.derecha) {
      this.setFlipX(input.izquierda);
      const suavizado = enElPiso ? FISICA.suavizado : FISICA.suavizadoAire;
      this.setVelocityX(Phaser.Math.Linear(velocity.x, input.izquierda ? -tope : tope, suavizado));
    } else {
      // En el aire también frena al soltar, pero menos que en el piso
      const frenando = Phaser.Math.Linear(velocity.x, 0, enElPiso ? FISICA.suavizado : FISICA.frenadoAire);
      this.setVelocityX(Math.abs(frenando) < 5 ? 0 : frenando);
    }
  }

  intentarDobleSalto() {
    if (!this.quiereSaltar || !this.saltoExtraDisponible || !this.tieneHabilidad('dobleSalto') || this.enFilaOculta) return;
    // En la caída peligrosa con el piso o algo cerca, saltar es para el aterrizaje (o el rebote), no para el doble salto
    if (this.esperandoAterrizaje()) return;
    // Doble salto nivel 2: deja una plataforma fantasma bajo los pies
    if (this.habilidades.dobleSalto >= 2 && !this.sceneRef.reglas.soloBasico) this.sceneRef.dejarPlataforma(this);
    this.setVelocityY(FISICA.dobleSalto * this.factorSalto);
    anotar(this.sceneRef, 'doble salto', {}, this);
    this.enCaidaPesada = false;
    this.saltoExtraDisponible = false;
    this.bufferSaltoTimer = 0;
    this.saltoCortable = true;
    Sonido.efecto(this.sceneRef, 'snd-salto', 1.2);
    this.setAlpha(0.5);
    this.sceneRef.time.delayedCall(150, () => this.setAlpha(1));
  }

  // --- CAER DE MUY ALTO Y BOULDER (CONFIG.CAIDA_ALTA y CONFIG.BOULDER) ---
  // Suma lo que baja. Subir o agarrarse de una pared lo reinicia. El salto del wrap (de abajo a arriba) no resta.
  // Lo que bajó desde el cuadro anterior, medido acá: deltaY() de Phaser es el último paso de la física, y con el juego
  // frenado (la pausa de fase) hay cuadros sin paso en los que se volvería a sumar, hasta llegar al pataleo.
  medirCaida(enElPiso, tocandoPared) {
    const y = this.body.y;
    const dy = this.yMedida === undefined ? 0 : y - this.yMedida;
    this.yMedida = y;
    this.alturaAlAterrizar = enElPiso ? this.alturaCaida : 0;
    if (enElPiso || tocandoPared || this.body.velocity.y <= 0) this.alturaCaida = 0;
    else if (dy > 0 && dy < MUNDO.tile * 2) this.alturaCaida += dy;
    // Aviso con sonido al pasar a ser una caída peligrosa
    const peligrosa = this.cayendoAlto;
    const { sonido } = CONFIG.CAIDA_ALTA;
    if (peligrosa && !this.caidaPeligrosa && sonido.activo) {
      Sonido.silbido(this.sceneRef, sonido.desde, sonido.hasta, sonido.duracion, sonido.volumen);
    }
    this.caidaPeligrosa = peligrosa;
  }

  get cayendoAlto() {
    return CONFIG.CAIDA_ALTA.activa && this.alturaCaida >= CONFIG.CAIDA_ALTA.altura;
  }

  // Hay algo debajo (piso, o con conCosas también enemigos, ítems, el compañero) a menos de "ms" de caída
  pisoCerca(ms, conCosas = false) {
    const alto = Math.max(4, this.body.velocity.y * ms / 1000);
    return this.sceneRef.physics.overlapRect(this.body.left, this.body.bottom, this.body.width, alto, conCosas, true)
      .some(cuerpo => cuerpo !== this.body);
  }

  esperandoAterrizaje() {
    return this.cayendoAlto && this.pisoCerca(CONFIG.CAIDA_ALTA.bufferMaximo, true);
  }

  // Al tocar el piso desde muy alto (CONFIG.CAIDA_ALTA): con el salto justo aterriza bien (o rueda, con el boulder);
  // sin apretar, aterrizaje rápido (y apretar enseguida lo corrige); si guardó el salto demasiado temprano, castigo.
  // Devuelve true si el ninja deja de estar libre.
  aterrizar(ahora) {
    const c = CONFIG.CAIDA_ALTA;
    if (!c.activa || this.alturaAlAterrizar < c.altura) return false;
    const antes = ahora - this.ultimoSalto;
    this.bufferSaltoTimer = 0;  // Desde muy alto no sale un salto guardado: se aterriza
    if (antes <= c.ventanaAntes) return this.aterrizarBien(ahora, antes);
    if (antes <= c.bufferMaximo) {
      const tarde = (antes - c.ventanaAntes) / (c.bufferMaximo - c.ventanaAntes);
      this.aterrizarPesado(c.castigoMin + tarde * (c.castigoMax - c.castigoMin));
      this.anotarAterrizaje('castigo', -antes);
      return true;
    }
    this.aterrizarPesado(c.aterrizajeRapido);
    this.anotarAterrizaje('rapido', null);
    this.aterrizajeCorregible = ahora + c.ventanaDespues;
    return true;
  }

  // Polvo en los pies al aterrizar bien: unas motas que salen hacia los costados y se desvanecen
  levantarPolvo() {
    const escena = this.sceneRef, pie = this.body.bottom - 2;
    for (let i = 0; i < 6; i++) {
      const lado = i % 2 === 0 ? -1 : 1;
      const mota = escena.add.circle(this.x + lado * Phaser.Math.Between(1, 4), pie, Phaser.Math.Between(1, 2), 0xd6d3c4, 0.9)
        .setDepth(PROFUNDIDAD.NINJA - 1);
      escena.tweens.add({
        targets: mota, x: mota.x + lado * Phaser.Math.Between(8, 16), y: pie - Phaser.Math.Between(2, 6),
        alpha: 0, scale: 1.8, duration: Phaser.Math.Between(220, 320), ease: 'Quad.easeOut', onComplete: () => mota.destroy()
      });
    }
  }

  // Para el gimnasio: cómo salió el último aterrizaje desde altura. ms: cuándo se apretó saltar respecto del contacto
  // (negativo, antes; positivo, después; null, no se apretó)
  anotarAterrizaje(resultado, ms) {
    this.ultimoAterrizaje = { resultado, ms: ms === null ? null : Math.round(ms), cuando: this.sceneRef.time.now };
    anotar(this.sceneRef, 'aterrizaje desde alto', { resultado, ms: this.ultimoAterrizaje.ms }, this);
  }

  // desfase: ms entre el salto y el contacto con el piso (antes o después). Devuelve true si deja de estar libre (rueda).
  aterrizarBien(ahora, desfase) {
    if (this.tieneHabilidad('boulder') && Math.abs(desfase) <= CONFIG.CAIDA_ALTA.ventanaBoulder) {
      this.anotarAterrizaje('boulder', -desfase);
      this.estado = ESTADO.LIBRE;
      this.rodar();
      return true;
    }
    this.anotarAterrizaje('bien', -desfase);
    Sonido.efecto(this.sceneRef, 'snd-aterrizaje-bien', 0.6);
    if (CONFIG.CAIDA_ALTA.polvo) this.levantarPolvo();
    this.finAterrizajeJusto = ahora + this.duracionDe('aterrizajeJusto');
    return false;
  }

  aterrizarPesado(ms) {
    this.estado = ESTADO.ATERRIZANDO;
    this.inicioAterrizaje = this.sceneRef.time.now;
    this.finAterrizaje = this.inicioAterrizaje + ms;
    this.saltoCortable = false;
    this.setVelocityX(0);
    this.sceneRef.cameras.main.shake(120, 0.006);
    Sonido.ruido(this.sceneRef, 0.12, 0.15);
  }

  terminoAterrizaje(input) {
    const ahora = this.sceneRef.time.now;
    // Aterrizaje rápido: apretar saltar enseguida de tocar el piso lo corrige (aterriza bien; ese salto no salta)
    if (input && input.recienSalto && ahora <= this.aterrizajeCorregible) {
      this.aterrizajeCorregible = 0;
      input.recienSalto = false;
      this.estado = ESTADO.LIBRE;
      const despues = ahora - this.inicioAterrizaje;
      const rodo = this.aterrizarBien(ahora, despues);
      this.anotarAterrizaje(rodo ? 'boulder' : 'corregido', despues);
      return !rodo;
    }
    if (ahora < this.finAterrizaje) {
      this.setVelocityX(0);
      // El golpe contra el piso y después aturdido en el piso
      this.reproducir(ahora - this.inicioAterrizaje < this.duracionDe('golpePiso') ? 'golpePiso' : 'aturdidoPiso');
      return false;
    }
    this.estado = ESTADO.LIBRE;
    return true;
  }

  rodar() {
    this.estado = ESTADO.RODANDO;
    this.direccionRodar = this.flipX ? -1 : 1;
    this.rodarGolpeados = new Set();
    this.saltoCortable = false;
    this.setVelocityX(this.direccionRodar * CONFIG.BOULDER.velocidad * this.mods.velocidad);
    this.reproducir('rodar', true);
    Sonido.ruido(this.sceneRef, 0.3, 0.2);
    this.sceneRef.cameras.main.shake(100, 0.005);
    // Con un temporizador, como el dash
    this.sceneRef.time.delayedCall(CONFIG.BOULDER.duracion, () => this.dejarDeRodar());
  }

  seguirRodando() {
    if (this.body.blocked.left || this.body.blocked.right) {
      this.dejarDeRodar();
      return;
    }
    this.setVelocityX(this.direccionRodar * CONFIG.BOULDER.velocidad * this.mods.velocidad);
    this.reproducir('rodar');  // El giro está en el dibujo
  }

  dejarDeRodar() {
    if (!this.rodando) return;
    this.estado = ESTADO.LIBRE;
    this.setAngle(0);
    this.setVelocityX(this.body.velocity.x * 0.4);
  }

  animar(enElPiso) {
    const { velocity } = this.body;
    const ahora = this.sceneRef.time.now;
    let animacion;
    if (this.agarre) {
      this.setFlipX(this.agarre.lado < 0);  // Dibujado con la pared a la derecha
      animacion = this.agarre.trepando ? 'trepar' : 'colgado';
    } else if (ahora < this.finLanzar) animacion = 'lanzar';
    else if (ahora < this.finCombo) animacion = `combo${this.pasoCombo}`;  // El tajo del combo (FISICA.comboKatana)
    else if (this.miraPared) animacion = 'saltoPared';
    else if (!enElPiso) animacion = velocity.y < 0 ? 'saltar' : (this.cayendoAlto ? 'caidaAlta' : 'caer');
    else if (ahora < this.finAterrizajeJusto) animacion = 'aterrizajeJusto';
    else animacion = velocity.x !== 0 ? 'caminar' : this.animacionQuieto();
    if (animacion !== 'idle' && animacion !== 'poses') this.quietoDesde = null;
    this.reproducir(animacion);
  }

  ejecutarDash(direccion) {
    this.soltarPared();
    this.enCaidaPesada = false;
    this.estado = ESTADO.DASH;
    this.alturaCaida = 0;
    this.dashDisponible = false;
    this.ultimoDashTimer = this.sceneRef.time.now + FISICA.dashCooldown;
    this.saltoCortable = false;
    this.miraPared = false;  // La dirección ya la da el dash

    this.body.allowGravity = false;
    this.setVelocityY(0);
    this.setVelocityX(direccion * FISICA.dash * this.mods.velocidad);
    this.setFlipX(direccion === -1);
    this.setAlpha(0.6);
    // Dash nivel 2: sale con un katanazo que dura todo el dash
    if (this.habilidades.dash >= 2 && !this.sceneRef.reglas.soloBasico) this.atacar({ forzar: true, duracion: FISICA.dashDuracion });

    // Con un temporizador y no comparando la hora: un cuadro de diferencia cambia unos 6 px el largo del dash
    this.sceneRef.time.delayedCall(FISICA.dashDuracion, () => {
      if (this.estado !== ESTADO.DASH) return;
      this.estado = ESTADO.LIBRE;
      this.body.allowGravity = true;
      this.setAlpha(1);
      this.setVelocityX(this.body.velocity.x * 0.4);
    });
  }

  // --- KATANA: tajo corto delante del ninja, arriba de la cabeza con arriba apretado, o en diagonal con el stick
  // (FISICA.katanaDirigida). Lo que toca lo resuelve la escena en procesarKatana() ---
  // Cuándo puede salir el próximo tajo. Con el combo (FISICA.comboKatana): poco después del anterior mientras siga el
  // combo y más después del último; sin el combo, el cooldown de siempre más el castigo por fallar
  proximoAtaqueLibre() {
    const combo = FISICA.comboKatana;
    if (!combo.activo) return this.ultimoAtaque + FISICA.katanaCooldown + (this.castigoKatana || 0);
    if (this.comboBloqueado) return this.ultimoAtaque + this.duracionTajo + combo.alFinal;
    return this.ultimoAtaque + Math.max(combo.entreGolpes, combo.tajoEntero ? this.duracionTajo : 0);
  }

  // Qué tajo del combo toca ahora (1 si se cortó o se terminó). pasoCombo es el de la animación (1 a golpes)
  siguienteGolpeCombo(ahora) {
    const golpe = this.golpeCombo || 0;
    const sigue = golpe > 0 && !this.comboBloqueado
      && ahora <= this.ultimoAtaque + this.duracionTajo + FISICA.comboKatana.ventana;
    if (sigue) return golpe + 1;
    // Combo nuevo: sin fallos ni bloqueo
    this.comboId = (this.comboId || 0) + 1;
    this.fallosCombo = 0;
    this.comboBloqueado = false;
    return 1;
  }

  atacar({ forzar = false, duracion = FISICA.katanaDuracion, arriba = false, apunte = null } = {}) {
    if (!forzar && arrojarLlave(this.sceneRef, this)) return;  // Rescate: con la llave en la mano, la arroja
    const ahora = this.sceneRef.time.now;
    const libre = this.proximoAtaqueLibre();
    if (!forzar && ahora < libre) {
      // Apretó un poco antes de poder: se guarda y sale apenas se pueda (FISICA.katanaGenerosa.buffer)
      if (libre - ahora <= FISICA.katanaGenerosa.buffer) this.ataquePendiente = { hasta: libre + 1, arriba, apunte };
      return;
    }
    this.ataquePendiente = null;
    const combo = FISICA.comboKatana;
    if (combo.activo && !forzar) {
      this.golpeCombo = this.siguienteGolpeCombo(ahora);
      this.pasoCombo = (this.golpeCombo - 1) % combo.golpes + 1;
      duracion = combo.duraciones[this.pasoCombo - 1] ?? duracion;
      this.finCombo = ahora + duracion;
      this.reproducir(`combo${this.pasoCombo}`, true);
      // Los gritos: "ei!" en cada tajo de la vuelta y "ataa!" en el último
      if (combo.voces > 0) {
        const rate = (combo.tonosVoces || [])[this.pasoCombo - 1] ?? 1;  // Cada tajo de la vuelta con su tono
        Sonido.efecto(this.sceneRef, this.pasoCombo === combo.golpes ? 'snd-kiai-final' : 'snd-kiai', combo.voces, { rate });
      }
    }
    this.duracionTajo = duracion;
    this.ultimoAtaque = ahora;
    // Hacia dónde apuntaba con el stick o las flechas (el malabar: arriba lanza, abajo remata; reglas/Malabar.js)
    const entrada = this.ultimoInput || {};
    const apunteY = (apunte || entrada.apunte || {}).y ?? 0;
    this.tajoIntencion = { arriba: arriba || !!entrada.arriba || apunteY < -0.5, abajo: !!entrada.abajo || apunteY > 0.5 };
    this.castigoKatana = 0;

    if (this.katana) this.katana.destroy();
    this.katanaGolpeados = new Set();
    this.katanaAngulo = forzar ? 0 : this.anguloDeKatana(arriba, apunte);  // 0: adelante; 90: arriba; negativo: abajo
    this.katanaApunte = this.katanaAngulo;  // Adonde apuntó (el snap puede girar el tajo)
    this.katanaAsistida = null;
    if (!forzar) this.asistirKatana();
    this.katanaArriba = this.katanaAngulo === 90;
    arriba = this.katanaArriba;
    // Pergaminos: la katana llega un tile más adelante o un tile más arriba. La zona del golpe es el dibujo estirado.
    const { katanaExtra } = FISICA;
    this.katana = this.sceneRef.add.image(this.x, this.y, 'katana-corte').setDepth(15);
    if (this.mods.katanaLarga) this.katana.scaleX = (this.katana.width + katanaExtra) / this.katana.width;
    if (this.mods.katanaAlta) this.katana.scaleY = (this.katana.height + katanaExtra) / this.katana.height;
    if (combo.activo && !forzar && this.pasoCombo === 2) this.katana.setFlipY(true);  // El segundo tajo, de abajo para arriba
    this.posicionarKatana();
    if (!forzar) this.atraerHaciaObjetivo();
    Sonido.ruido(this.sceneRef, 0.06, 0.12);
    // Pergamino: el parry alcanza alrededor del ninja. Se ve un aro.
    if (this.mods.parry360) {
      const aro = this.sceneRef.add.image(this.x, this.y, 'parry-circular').setDepth(14).setAlpha(0.8);
      this.sceneRef.tweens.add({ targets: aro, alpha: 0, scale: 1.2, duration: duracion, onUpdate: () => aro.setPosition(this.x, this.y), onComplete: () => aro.destroy() });
    }

    const katana = this.katana;
    const golpeados = this.katanaGolpeados;
    const enCombo = FISICA.comboKatana.activo && !forzar ? this.comboId : null;
    const enganchado = this.katanaAsistida;
    const atrajo = this.vxAntesDeAtraccion !== null && this.vxAntesDeAtraccion !== undefined;
    const angulo = this.katanaAngulo || 0;
    this.sceneRef.time.delayedCall(duracion, () => {
      this.anotarTajo(golpeados, enganchado, atrajo, angulo);
      if (enCombo !== null && enCombo === this.comboId) this.contarFalloCombo(golpeados.size === 0);
      // Falló (no tocó nada): el próximo ataque tarda más (FISICA.katanaFallo)
      const { activa, pausa, sonido } = FISICA.katanaFallo;
      if (activa && !FISICA.comboKatana.activo && !forzar && golpeados.size === 0 && this.ultimoAtaque === ahora) {
        this.castigoKatana = pausa;
        if (sonido) Sonido.silbido(this.sceneRef, 420, 160, 0.09, 0.07, 'triangle');
      }
      if (this.katana !== katana) return;
      katana.destroy();
      this.katana = null;
    });
  }

  // Registro: cada tajo, con lo que pasó y dónde estaba el demonio más cercano (dx adelante, dy abajo), para entender por
  // qué uno no pegó (el snap, el malabar)
  anotarTajo(golpeados, enganchado, atrajo, angulo) {
    if (!this.body) return;
    const direccion = this.flipX ? -1 : 1;
    let cerca = null;
    this.objetivosKatana().forEach(e => {
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d <= 80 && (!cerca || d < cerca.d)) cerca = { e, d };
    });
    const datos = { pego: golpeados.size > 0, angulo, enganchado: enganchado ? enganchado.texture.key : null, atrajo };
    if (cerca) {
      const { e } = cerca;
      Object.assign(datos, { cerca: e.texture.key, dx: Math.round((e.x - this.x) * direccion), dy: Math.round(e.y - this.y), malabar: e.malabar ? e.malabar.golpes : 0, aturdido: !!e.aturdido });
    }
    anotar(this.sceneRef, 'tajo', datos, this);
  }

  // Al terminar un tajo del combo: acertar pone los fallos en cero; 'fallos' fallos seguidos cortan el combo
  // (FISICA.comboKatana): Moncho se queja ("uh!"), empieza la espera de 'alFinal' y se oye (tools/sonidos: combo_fin)
  contarFalloCombo(fallo) {
    const combo = FISICA.comboKatana;
    if (!fallo) {
      this.fallosCombo = 0;
      return;
    }
    this.fallosCombo = (this.fallosCombo || 0) + 1;
    if (this.fallosCombo < combo.fallos) return;
    this.comboBloqueado = true;
    if (combo.queja > 0) Sonido.efecto(this.sceneRef, 'snd-queja', combo.queja, { rate: combo.velocidadQueja });
    anotar(this.sceneRef, 'combo cortado por fallos', { fallos: this.fallosCombo }, this);
    if (combo.sonidoFin > 0) Sonido.silbido(this.sceneRef, 900, 200, 0.28, combo.sonidoFin, 'sawtooth');
  }

  // El katanazo guardado sale cuando termina la espera (con la dirección de cuando se apretó)
  atacarPendiente() {
    const pendiente = this.ataquePendiente;
    const ahora = this.sceneRef.time.now;
    if (this.estado !== ESTADO.LIBRE || ahora > pendiente.hasta + FISICA.katanaGenerosa.buffer) {
      this.ataquePendiente = null;
      return;
    }
    if (ahora < this.proximoAtaqueLibre()) return;
    this.atacar({ arriba: pendiente.arriba, apunte: pendiente.apunte });
  }

  // Ángulo del tajo (grados, 0 adelante, 90 arriba). Con el stick, el que apunta; con teclado o cruz, arriba + costado es 45.
  anguloDeKatana(arriba, apunte) {
    const { activa, minimo, maximo, teclado } = FISICA.katanaDirigida;
    if (!activa || !apunte || apunte.y >= 0) return arriba ? 90 : 0;
    if (!apunte.analogico) return apunte.x !== 0 && teclado ? 45 : (arriba ? 90 : 0);
    const angulo = Phaser.Math.RadToDeg(Math.atan2(-apunte.y, Math.abs(apunte.x)));
    if (angulo < minimo) return 0;
    if (angulo > maximo) return 90;
    return Math.round(angulo);
  }

  // Enemigos y jefe que la katana puede enganchar
  objetivosKatana() {
    const escena = this.sceneRef;
    const objetivos = escena.enemigos.getChildren().filter(e => e.active && !e.muerto && !e.intocable);
    if (escena.jefe && escena.jefe.active && !escena.jefe.muerto) objetivos.push(escena.jefe);
    return objetivos;
  }

  // Del centro de Moncho a la punta de la katana (px), con el pergamino de katana larga
  alcanceKatana() {
    const extra = this.mods.katanaLarga ? FISICA.katanaExtra : 0;
    return 12 + extra / 2 + (this.sceneRef.textures.get('katana-corte').getSourceImage().width + extra) / 2;
  }

  // Cuánto más allá del alcance de la katana llega la atracción (con el pergamino "katana que atrae", más)
  distanciaAtraccion() {
    const config = FISICA.atraccionKatana;
    if (!config.activa) return 0;
    return this.mods.katanaAtrae ? config.pergamino.distancia : config.distancia;
  }

  // Dónde está un objetivo visto desde Moncho: el punto de su cuerpo más cercano, la distancia hasta él y el ángulo
  // hasta su centro (grados: 0 adelante, 90 arriba, negativo abajo). null si está detrás.
  mirarObjetivo(objetivo) {
    const direccion = this.flipX ? -1 : 1;
    const b = objetivo.getBounds();
    const punto = { x: Phaser.Math.Clamp(this.x, b.left, b.right), y: Phaser.Math.Clamp(this.y, b.top, b.bottom) };
    if ((punto.x - this.x) * direccion < 0) return null;
    // Detrás de una pared no se engancha (ni atrae)
    const cerca = puntoMasCercano(objetivo, this.x, this.y);
    if (hayParedEntre(this.sceneRef, this.x, this.y, cerca.x, cerca.y)) return null;
    let angulo = Phaser.Math.RadToDeg(Math.atan2(this.y - objetivo.y, (objetivo.x - this.x) * direccion));
    angulo = Phaser.Math.Clamp(angulo, -90, 90);  // Justo arriba o abajo, aunque el centro quede un poco atrás
    return { punto, distancia: Math.hypot(punto.x - this.x, punto.y - this.y), angulo };
  }

  // Puntería asistida (FISICA.katanaAsistida): engancha al enemigo o jefe más alineado con el apunte dentro del cono y
  // del alcance, y gira el tajo hacia él (si está casi donde apuntó, el tajo sale como apuntó)
  asistirKatana() {
    const { activa, cono, abajo, recto } = FISICA.katanaAsistida;
    if (!activa) return;
    const apunte = this.katanaApunte;
    const alcance = this.alcanceKatana() + this.distanciaAtraccion();
    let mejor = null;
    this.objetivosKatana().forEach(objetivo => {
      const visto = this.mirarObjetivo(objetivo);
      if (!visto || visto.distancia > alcance || visto.angulo < -abajo) return;
      const desvio = Math.abs(visto.angulo - apunte);
      if (desvio > cono) return;
      const puntaje = desvio + visto.distancia / 4;  // Primero lo alineado; entre parecidos, el más cerca
      if (!mejor || puntaje < mejor.puntaje) mejor = { objetivo, angulo: visto.angulo, puntaje };
    });
    this.ultimoSnap = { x: this.x, y: this.y, direccion: this.flipX ? -1 : 1, apunte, alcance, objetivo: mejor && mejor.objetivo, cuando: this.sceneRef.time.now };
    if (!mejor) return;
    this.katanaAsistida = mejor.objetivo;
    if (Math.abs(mejor.angulo - apunte) >= recto) this.katanaAngulo = Math.round(mejor.angulo);
  }

  // Mientras dura el tajo, la katana sigue al enganchado (FISICA.katanaAsistida.seguir) hasta pegarle
  seguirEnganchado() {
    const objetivo = this.katanaAsistida;
    const { seguir, abajo, recto } = FISICA.katanaAsistida;
    if (!seguir || !objetivo || !objetivo.active || objetivo.muerto || this.katanaGolpeados.has(objetivo)) return;
    const visto = this.mirarObjetivo(objetivo);
    if (!visto || visto.angulo < -abajo) return;
    this.katanaAngulo = Math.abs(visto.angulo - this.katanaApunte) < recto ? this.katanaApunte : Math.round(visto.angulo);
    this.katanaArriba = this.katanaAngulo === 90;
  }

  // La katana sigue al ninja: delante, y más arriba si es más alta (crece hacia arriba desde la altura del ninja).
  // Hacia arriba o en diagonal es el mismo tajo girado: el largo va en la dirección del golpe y el alto, de costado.
  posicionarKatana() {
    this.seguirEnganchado();
    const direccion = this.flipX ? -1 : 1;
    const { katanaExtra } = FISICA;
    const adelante = 12 + (this.mods.katanaLarga ? katanaExtra / 2 : 0);
    const arriba = this.mods.katanaAlta ? katanaExtra / 2 : 0;
    const angulo = Phaser.Math.DegToRad(this.katanaAngulo || 0);
    const cos = Math.cos(angulo), sen = Math.sin(angulo);
    this.katana.setAngle(-(this.katanaAngulo || 0) * direccion).setFlipX(direccion < 0)
      .setPosition(this.x + direccion * (adelante * cos + arriba * sen), this.y - (adelante * sen + arriba * cos));
  }

  // Un arma con carga (ARMAS[arma].carga, hoy la bomba): al apretar empieza a cargar y se tira al soltar, con más
  // fuerza cuanto más se mantuvo. Qué hace la fuerza lo decide cada arma al disparar (la bomba: la velocidad de costado)
  puedeCargar() {
    const carga = this.arma && ARMAS[this.arma] && ARMAS[this.arma].carga;
    return !!(carga && carga.activa) && this.municion > 0 && !this.sceneRef.reglas.soloBasico
      && puedeDisparar(this.sceneRef, this)
      && !(this.sceneRef.rescate && this.sceneRef.rescate.portador === this);  // Con la llave, el botón la arroja
  }

  empezarCarga() {
    this.cargaArma = { arma: this.arma, desde: this.sceneRef.time.now };
    if (!this.barraCarga) this.barraCarga = this.sceneRef.add.graphics().setDepth(70);
  }

  // Cuánto va cargado (0 a 1)
  get nivelCarga() {
    if (!this.cargaArma) return 0;
    return Math.min(1, (this.sceneRef.time.now - this.cargaArma.desde) / ARMAS[this.cargaArma.arma].carga.tiempo);
  }

  seguirCarga(apretado) {
    // Un golpe, cualquier cosa que le saque el control o cambiar de arma corta la carga sin tirar
    if (this.estado !== ESTADO.LIBRE || this.arma !== this.cargaArma.arma) {
      this.cortarCarga();
      return;
    }
    const nivel = this.nivelCarga;
    if (apretado) {
      // Barrita sobre la cabeza que se llena; llena, parpadea
      const lleno = nivel >= 1 && Math.floor(this.sceneRef.time.now / 80) % 2 === 0;
      this.barraCarga.clear().fillStyle(0x000000, 0.6).fillRect(this.x - 7, this.y - 15, 14, 3)
        .fillStyle(lleno ? 0xffffff : 0xfde047, 1).fillRect(this.x - 6, this.y - 14, Math.round(12 * nivel), 1);
      return;
    }
    const { minimo, maximo } = ARMAS[this.cargaArma.arma].carga;
    this.cortarCarga();
    this.usarEspecial(minimo + (maximo - minimo) * nivel);
  }

  cortarCarga() {
    this.cargaArma = null;
    if (this.barraCarga) this.barraCarga.clear();
  }

  usarEspecial(fuerza = 1) {
    if (arrojarLlave(this.sceneRef, this)) return;
    if (!this.arma || this.municion <= 0 || this.sceneRef.reglas.soloBasico) {
      Sonido.beep(this.sceneRef, 140, 0.08, 0.08);
      return;
    }
    if (dispararArma(this.sceneRef, this, fuerza)) {
      this.finLanzar = this.sceneRef.time.now + this.duracionDe('lanzar');
      this.reproducir('lanzar', true);
      this.sceneRef.events.emit(EVENTOS.ARMA, this.indice, this.arma, this.municion);
      // El arma temporal sin tiros: vuelve la de antes
      if (this.arma === ARMA_ANILLO && this.municion <= 0) soltarArmaTemporal(this.sceneRef, this);
    }
  }

  // La misma arma suma munición, por este nivel y los siguientes. Otra la reemplaza con la munición base.
  equiparArma(tipo) {
    const misma = equiparEnPartida(this.sceneRef.partida, this.indice, tipo) && this.arma === tipo;
    this.municion = misma ? this.municion + ARMAS[tipo].municion : this.sceneRef.partida.armas[this.indice].municion;
    this.arma = tipo;
    this.sceneRef.events.emit(EVENTOS.ARMA, this.indice, this.arma, this.municion);
  }

  municionInfinita() {
    return (this.sceneRef.fase === 'caceria' && this.mods.municionInfinitaCaceria) || !!this.sceneRef.municionInfinitaGimnasio;
  }

  aplicarDaño(demonioX) {
    anotar(this.sceneRef, 'golpe recibido', { desdeX: Math.round(demonioX ?? 0), modoDios: !!this.sceneRef.modoDiosActivo, proteccion: this.proteccion }, this);
    if (this.sceneRef.modoDiosActivo || this.proteccion === PROTECCION.INTOCABLE) return false;

    this.estado = ESTADO.ATURDIDO;
    this.alturaCaida = 0;
    this.setAngle(0);
    this.finAturdido = this.sceneRef.time.now + FISICA.duracionStun;
    this.body.allowGravity = true;
    this.saltoCortable = false;
    const knockback = this.mods.knockback;
    this.setVelocity((this.x < demonioX ? -FISICA.knockbackX : FISICA.knockbackX) * knockback, FISICA.knockbackY * knockback);
    Sonido.efecto(this.sceneRef, 'snd-stun', 0.5);
    return true;
  }

  // Golpe que cuesta una vida: mismo empujón que un golpe común, pero sin chocar con el escenario ni con los
  // bordes del mundo, así cae fuera de la pantalla. La escena descuenta la vida cuando termina de caer.
  morir(fuenteX) {
    anotar(this.sceneRef, 'muere', { desdeX: Math.round(fuenteX ?? 0) }, this);
    soltarArmaTemporal(this.sceneRef, this);  // Al morir se pierde el arma temporal y vuelve la de antes
    this.estado = ESTADO.MUERTO;
    if (this.rayaPared) this.rayaPared.setVisible(false);
    this.setAngle(0);
    this.caidaAvisada = false;
    this.saltoCortable = false;
    if (this.katana) {
      this.katana.destroy();
      this.katana = null;
    }
    this.dejarDeParpadear();
    this.sceneRef.tweens.killTweensOf(this);
    this.setAlpha(1).setDepth(60);
    this.setCollideWorldBounds(false);
    this.body.allowGravity = true;
    const knockback = this.mods.knockback;
    this.setVelocity((this.x < fuenteX ? -FISICA.knockbackX : FISICA.knockbackX) * knockback, FISICA.knockbackY * knockback);
    Sonido.efecto(this.sceneRef, 'snd-stun', 0.5);
  }

  // Vuelve a caer desde arriba como al empezar el nivel, y titila protegido un rato después de tocar el piso
  respawnear({ x, y }) {
    this.estado = ESTADO.APARECIENDO;
    this.alturaCaida = 0;
    this.enAire = false;
    this.setAngle(0);
    this.reaparece = true;
    this.setDepth(PROFUNDIDAD.NINJA).setAlpha(1);
    this.setCollideWorldBounds(true);
    this.body.reset(x, y);
    this.dashDisponible = true;
    aparecerConHumo(this.sceneRef, this);  // Con el punto a la vista, aparece con humo (si no, cae desde arriba)
  }

  // Rescatado: vuelve a la partida desde donde estaba la jaula, como al reaparecer
  revivir(punto) {
    this.body.enable = true;
    this.setActive(true).setVisible(true);
    this.respawnear(punto);
  }

  // Sin vidas: deja de jugar y de ocupar lugar en la física
  retirar() {
    this.estado = ESTADO.ELIMINADO;
    this.parpadeo = null;
    if (this.katana) {
      this.katana.destroy();
      this.katana = null;
    }
    this.sceneRef.tweens.killTweensOf(this);
    this.body.enable = false;
    this.setActive(false).setVisible(false);
  }

  // Empujón sin daño (explosiones y katanazos del compañero: "fuego amigo cinético")
  // Un impulso horizontal por un rato, sin control: la atracción del golpe, el retroceso y la salida de la trepada
  // hastaPiso: ms después de los cuales termina al apoyar los pies (la salida de la trepada); null: no mira el piso
  // vy: también manda la velocidad vertical (la atracción hacia arriba o abajo); al terminar conserva una parte
  impulsar(tipo, vx, duracion, { hastaPiso = null, vy = null } = {}) {
    const ahora = this.sceneRef.time.now;
    this.terminarImpulso();
    this.impulso = { tipo, vx, vy, fin: ahora + duracion, hastaPiso: hastaPiso === null ? null : ahora + hastaPiso };
  }

  get impulsoActivo() {
    const impulso = this.impulso;
    if (impulso && this.sceneRef.time.now < impulso.fin) return impulso;
    this.terminarImpulso();
    return null;
  }

  // Corta el impulso (si se pasa un tipo, solo ese). Si mandaba la vertical, queda una parte (FISICA.atraccionKatana.conserva)
  terminarImpulso(tipo = null) {
    const impulso = this.impulso;
    if (!impulso || (tipo && impulso.tipo !== tipo)) return;
    if (impulso.vy !== null && impulso.vy !== undefined && this.body) this.setVelocityY(impulso.vy * FISICA.atraccionKatana.conserva);
    this.impulso = null;
  }

  // Atracción del golpe (FISICA.atraccionKatana): hacia el enganchado por la puntería asistida, en cualquier dirección,
  // si la katana no lo alcanza todavía. El tiempo sale de la distancia que falta
  atraerHaciaObjetivo() {
    this.vxAntesDeAtraccion = null;
    const { activa, velocidad, maxDuracion } = FISICA.atraccionKatana;
    const objetivo = this.katanaAsistida;
    if (!activa || !this.katana || !objetivo) return;
    if (Phaser.Geom.Intersects.RectangleToRectangle(this.katana.getBounds(), objetivo.getBounds())) return;
    const visto = this.mirarObjetivo(objetivo);
    if (!visto) return;
    const falta = visto.distancia - this.alcanceKatana() + 2;  // 2 px de más para que se toquen
    if (falta <= 0 || falta > this.distanciaAtraccion() + 2) return;
    const dx = visto.punto.x - this.x, dy = visto.punto.y - this.y;
    const largo = Math.hypot(dx, dy) || 1;
    let vx = dx / largo * velocidad;
    if (Math.sign(this.body.velocity.x) === Math.sign(vx) && Math.abs(this.body.velocity.x) > Math.abs(vx)) vx = this.body.velocity.x;
    const vy = Math.abs(dy) > 2 ? dy / largo * velocidad : null;  // A la misma altura no toca la caída
    this.vxAntesDeAtraccion = this.body.velocity.x;
    this.impulsar('atraccion', vx, Math.min(maxDuracion, falta / velocidad * 1000), { vy });
  }

  // El tajo que atrajo a Moncho pegó: corta la atracción y le devuelve la velocidad de costado que traía. Si no, en el
  // aire seguía de largo con la de la atracción y pasaba al enemigo (en el malabar, el siguiente tajo no le pegaba).
  // La atracción está calculada para llegar justo, así que suele terminar por tiempo un cuadro antes de pegar: por eso
  // se recuerda por tajo y no en el impulso
  llegarConAtraccion() {
    this.terminarImpulso('atraccion');
    if (this.vxAntesDeAtraccion === null || this.vxAntesDeAtraccion === undefined || !this.body) return;
    this.setVelocityX(this.vxAntesDeAtraccion);
    this.vxAntesDeAtraccion = null;
  }

  // Retroceso (FISICA.retrocesoGolpe) al pegarle a algo que aguantó el golpe. direccion: hacia donde fue el golpe
  retroceder(direccion, objetivo) {
    const { activo, velocidad, duracion, inmunidadContacto, msInmunidad } = FISICA.retrocesoGolpe;
    if (!activo) return;
    const atras = -direccion;
    const yendo = Math.sign(this.body.velocity.x) === atras ? Math.abs(this.body.velocity.x) : 0;  // Si ya iba para atrás (samurái)
    this.impulsar('retroceso', atras * Math.max(velocidad, yendo), duracion);
    if (inmunidadContacto) this.inmuneContacto = { objetivo, hasta: this.sceneRef.time.now + msInmunidad };
  }

  // Después del retroceso, el objetivo que aguantó el golpe no lo daña al tocarlo por un momento
  inmuneA(objetivo) {
    const inmune = this.inmuneContacto;
    return !!inmune && inmune.objetivo === objetivo && this.sceneRef.time.now < inmune.hasta;
  }

  empujar(vx, vy) {
    if (this.apareciendo || this.muerto || this.eliminado) return;
    this.setVelocity(vx, vy);
    this.saltoCortable = false;
  }

  // Cae sobre una entidad (FISICA.rebote). base: la velocidad del rebote normal sobre eso. Si el salto estaba apretado
  // hace poco, rebota alto ya; si no, deja abierta la ventana para apretarlo enseguida. Devuelve si rebotó alto.
  caerSobreEntidad(base, origen = '?') {
    const ahora = this.sceneRef.time.now;
    this.reboteOrigen = origen;
    if (ahora - this.ultimoSalto <= FISICA.rebote.ventanaAntes) {
      this.rebotar(base, ahora - this.ultimoSalto <= FISICA.rebote.perfecto.ventana, -(ahora - this.ultimoSalto));
      return true;
    }
    anotar(this.sceneRef, 'cae sobre algo (ventana de rebote)', { origen }, this);
    // El gimnasio lo muestra (si después aprieta a tiempo, lo reemplaza el rebote alto)
    this.ultimoRebote = { tipo: 'normal', perfecto: false, v: base, ms: null, cuando: ahora };
    this.reboteContacto = ahora;
    this.reboteHasta = ahora + FISICA.rebote.ventanaDespues;
    this.reboteBase = base;
    return false;
  }

  // El rebote alto: más que el normal; perfecto (FISICA.rebote.perfecto), más todavía. Con el pergamino "salto de
  // pisotón", al menos FISICA.pisotonSaltado. ms: cuándo se apretó el salto respecto del contacto (negativo, antes)
  rebotar(base = FISICA.pisoton, perfecto = false, ms = null) {
    anotar(this.sceneRef, perfecto ? 'rebote perfecto' : 'rebote alto', { origen: this.reboteOrigen || '?', base }, this);
    let v = base * (perfecto ? FISICA.rebote.perfecto.factor : FISICA.rebote.factor);
    if (perfecto && this.sceneRef.efectoChispas) this.sceneRef.efectoChispas(this.x, this.body.bottom, 0xfde047);
    if (this.mods.saltoPisoton) v = Math.min(v, FISICA.pisotonSaltado);
    this.ultimoRebote = { tipo: perfecto ? 'perfecto' : 'alto', perfecto, v, ms, cuando: this.sceneRef.time.now };
    this.setVelocityY(v * this.factorSalto);
    this.bufferSaltoTimer = 0;
    this.ultimoSalto = -9999;  // El salto se usó en el rebote: no cuenta para el aterrizaje
    this.reboteHasta = 0;
    this.saltoCortable = false;
    this.alturaCaida = 0;
  }

  hacerPisoton(origen = 'enemigo') {
    anotar(this.sceneRef, 'pisotón', { origen }, this);
    this.enCaidaPesada = false;  // Sobre un enemigo (o el compañero) la caída pesada termina en un pisotón, sin onda
    this.dashDisponible = true; // El combate aéreo recarga el dash
    this.ultimoDashTimer = 0; // Premia al jugador reseteando también el cooldown
    this.saltoExtraDisponible = this.tieneHabilidad('dobleSalto');
    this.saltoCortable = false;

    // Con el salto apretado justo antes, el rebote alto; si no, el normal (y queda la ventana para apretar enseguida)
    if (!this.caerSobreEntidad(FISICA.pisoton, origen)) this.setVelocityY(FISICA.pisoton * this.factorSalto);
    Sonido.efecto(this.sceneRef, 'snd-salto', 1);

    this.proteger(FISICA.parpadeoPisoton, 0.5);
  }

  destroy(fromScene) {
    if (this.rayaPared) this.rayaPared.destroy();
    if (this.katana) this.katana.destroy();
    this.katana = null;
    super.destroy(fromScene);
  }
}
