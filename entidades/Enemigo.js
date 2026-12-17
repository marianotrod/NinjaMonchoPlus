// Enemigo.js
import { BANDO, CONFIG, FISICA, MUNDO } from '../config.js';
import { PROTECCION } from '../reglas/Fases.js';
import { ANIMACIONES, claveAnimacion, duracionAnimacion, listaDeCuadros } from '../datos/Animaciones.js';
import { envolverX, fueraDeVista } from '../mundo/Mundo.js';
import { anunciarDisparo } from '../sistemas/AvisoDisparo.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';
import { seguirMalabar } from '../reglas/Malabar.js';

export default class Enemigo extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, configConfiguracion) {
        super(scene, x, y, configConfiguracion.textura);

        // Solo lo agregamos visualmente a la escena.
        // Las físicas se activan en NinjaMonchoScene al hacer this.enemigos.add(demonio)
        scene.add.existing(this);

        this.bando = BANDO.DEMONIOS;
        this.config = configConfiguracion;
        this.hp = configConfiguracion.hp;
        this.hpMax = this.hp;  // Con menos, ya lo dañaron: lleva el contorno de su vida (NinjaMonchoScene.contornoDe)
        this.rasgos = configConfiguracion.rasgos;

        // Estado Neutral (Recolección): inmune, solo se aturde. Estado Enfurecido (Cacería): más rápido y vulnerable.
        this.enfurecido = false;
        this.aturdido = false;
        this.muerto = false;
        this.inmuneStun = false;
        this.multVelocidad = 1;
        this.animaciones = ANIMACIONES[configConfiguracion.textura] || null;  // Si tiene hoja con animaciones
    }

    // Pone la animación si el enemigo la tiene (si ya está puesta, la deja seguir). Devuelve si la tiene.
    animar(nombre, { reiniciar = false } = {}) {
        if (!this.animaciones || !this.animaciones[nombre]) return false;
        const clave = claveAnimacion(this.texture.key, nombre);
        if (reiniciar || !this.anims.currentAnim || this.anims.currentAnim.key !== clave) this.play(clave);
        return true;
    }

    // Al soltar lo que tira se ve el último cuadro, aunque la animación venga atrasada (Phaser avanza de a un cuadro por
    // actualización: si el juego va lento, la animación queda detrás del reloj)
    quedarEnUltimoCuadro(nombre) {
        if (!this.tieneAnimacion(nombre)) return;
        const clave = claveAnimacion(this.texture.key, nombre);
        if (!this.anims.currentAnim || this.anims.currentAnim.key !== clave) this.play(clave);
        this.anims.stop();
        this.setFrame(listaDeCuadros(this.animaciones[nombre].cuadros).at(-1));
    }

    tieneAnimacion(nombre) {
        return !!(this.animaciones && this.animaciones[nombre]);
    }

    // Este método se llama desde la escena DESPUÉS de agregarlo al grupo de físicas
    // Su estado manda (entrando, intocable; el samurái sin aturdir, invulnerable); si no, la de los enemigos en esta
    // fase (reglas/Fases.js)
    get proteccion() {
        if (this.intocable) return PROTECCION.INTOCABLE;
        const deFase = this.scene.reglas.enemigos;
        if (deFase !== PROTECCION.NORMAL) return deFase;
        return this.config.necesitaStun && !this.aturdido ? PROTECCION.INVULNERABLE : PROTECCION.NORMAL;
    }

    // Mientras entra a la pantalla es intocable: no daña, no lo dañan y no lo mueven. Parpadea mientras dure.
    get intocable() {
        return this.entrando;
    }

    empezarEntrada() {
        this.entrando = true;
        this.finEntrada = null;
        const { duracion, alfaEnemigo, duro } = CONFIG.PARPADEO;
        this.parpadeo = this.scene.tweens.add({ targets: this, alpha: alfaEnemigo, duration: duracion, yoyo: true, repeat: -1,
            ease: duro ? 'Stepped' : 'Linear' });
    }

    terminarEntrada() {
        this.entrando = false;
        if (this.parpadeo) this.parpadeo.remove();
        this.parpadeo = null;
        this.setAlpha(1);
    }

    actualizarEntrada() {
        if (!this.entrando) return;
        const ahora = this.scene.time.now;
        if (this.finEntrada === null) {
            if (!fueraDeVista(this)) this.finEntrada = ahora + CONFIG.ENTRADA_ENEMIGO;
        } else if (ahora >= this.finEntrada) {
            this.terminarEntrada();
        }
    }

    arrancar() {
        this.empezarEntrada();
        // Variables internas para el rasgo [Saltarín]
        if (this.rasgos.saltarin.activo) {
            this.setBounce(1);
            this.ultimoReboteY = 0;
            this.contadorRebotes = 0;
            this.enModoAntiLoop = false;

            // Asignar velocidad inicial aleatoria X
            const direccion = Phaser.Math.RND.pick([-1, 1]);
            const velX = Phaser.Math.Between(this.rasgos.saltarin.velXMin, this.rasgos.saltarin.velXMax);
            this.setVelocityX(velX * direccion);
        }

        // Variables para el rasgo [Caminante]
        if (this.rasgos.caminante.activo) {
            const config = this.rasgos.caminante;
            const direccion = Phaser.Math.RND.pick([-1, 1]);
            this.setVelocityX(config.velocidadX * direccion);
            this.setFlipX(direccion < 0);
            if (config.gravedad) this.body.setGravityY(config.gravedad);
            this.accion = null;          // pausa | aviso | brinco | preparar | carga: mientras dura, manda sobre el caminar
            this.proximaDecision = this.scene.time.now + this.esperaDecision();
            this.proximoGiro = 0;
            this.proximaCarga = 0;
            if (config.arco) this.proximoArco = this.scene.time.now + Phaser.Math.Between(...config.arco.intervalo);
            this.atravesando = 0;        // Hasta cuándo atraviesa las pasarelas (para bajar de una)
        }

        // Variables para el rasgo [Volador]
        if (this.rasgos.volador.activo) {
            this.body.setAllowGravity(false);
            this.setBounce(1, 0);
            this.alturaBase = Phaser.Math.Between(60, 200);
            this.faseOnda = Math.random() * Math.PI * 2;
            this.setVelocityX(this.rasgos.volador.velocidadX * Phaser.Math.RND.pick([-1, 1]));
        }

        // Variables para el rasgo [Lanzador]
        if (this.rasgos.lanzador.activo) {
            this.proximoDisparo = this.scene.time.now + this.rasgos.lanzador.intervalo;
        }
    }

    // Este método se llamará desde el update() de la escena principal
    actualizarComportamiento() {
        if (this.muerto) return;
        this.actualizarEntrada();

        // Boulder nivel 2: disparado, golpea a los otros hasta que se le acaba el impulso
        if (this.lanzado && this.lanzado.comoMoneda) this.seguirComoMoneda();
        // Rematado hacia abajo (reglas/Malabar.js): al tocar el piso, la onda
        if (this.lanzado && this.lanzado.remate && !this.lanzado.remate.cayo && this.body.blocked.down) {
            this.lanzado.remate.cayo = true;
            this.scene.impactoRemate(this);
        }
        if (this.lanzado && this.scene.time.now >= this.lanzado.fin) {
            const { duenio, fisica } = this.lanzado;
            this.lanzado = null;
            this.devolverFisica(fisica);
            if (this.aturdido && !this.animar('aturdido')) this.setTint(0x88ccff);
            this.scene.terminarLanzamiento(this, duenio);
            if (this.muerto) return;
        }

        // Malabar: en el aire mientras le sigan pegando (reglas/Malabar.js)
        if (this.malabar) {
            seguirMalabar(this.scene, this);
            if (this.muerto) return;
        }

        if (this.estrellaStun) {
            this.estrellaStun.setPosition(this.x + Math.sin(this.scene.time.now / 80) * 6, this.y - 12);
        }

        // Empujado como proyectil: cae
        if (this.lanzado) this.animar('caer');

        if (this.aturdido) {
            // El que vuela frena en el aire; en el malabar no: cae como Moncho (reglas/Malabar.js)
            if (this.rasgos.volador.activo && !this.malabar) this.setVelocity(this.body.velocity.x * 0.95, this.body.velocity.y * 0.95);
            this.avisarDespertar();
            return;
        }

        // Empujado por un golpe que no lo aturde (el katanazo que no mata, reglas/Malabar.js): no se mueve por su cuenta
        // hasta que termina el empujón, pero sigue dañando
        if (this.retrocesoHasta && this.scene.time.now < this.retrocesoHasta) return;

        // --- LÓGICA: SALTARÍN ---
        if (this.rasgos.saltarin.activo) {
            this.logicaSaltarin();
        }

        // --- LÓGICA: CAMINANTE ---
        if (this.rasgos.caminante.activo) {
            this.logicaCaminante();
        }

        if (this.rasgos.volador.activo) {
            this.logicaVolador();
            this.animar('volar');
        }

        if (this.rasgos.lanzador.activo) {
            this.logicaLanzador();
        }

        // Animación visual genérica basada en velocidad Y (solo para texturas de 2 cuadros)
        if (this.config.framesVuelo) {
            if (this.body.velocity.y < 0) this.setFrame(0);
            else if (this.body.velocity.y > 0) this.setFrame(1);
        }
    }

    logicaSaltarin() {
        const config = this.rasgos.saltarin;

        if (this.body.touching.down) {
            // Fuerza aleatoria de rebote
            if (this.body.velocity.y > config.reboteYMin || this.body.velocity.y < config.reboteYMax) {
                const fuerzaAleatoria = Phaser.Math.Between(config.reboteYMax, config.reboteYMin);
                this.setVelocityY(fuerzaAleatoria);
            }

            let fuerzaActual = Math.round(this.body.velocity.y);

            // Sistema Anti-Loop
            if (Math.abs(fuerzaActual - this.ultimoReboteY) <= 5) {
                this.contadorRebotes++;
            } else {
                this.contadorRebotes = 1;
                this.ultimoReboteY = fuerzaActual;
                this.enModoAntiLoop = false;
            }

            if (this.contadorRebotes >= 3) {
                this.enModoAntiLoop = true;
            }

            if (this.enModoAntiLoop && Math.random() < 0.70) {
                let nuevaFuerza;
                if (fuerzaActual > config.reboteYMax + 5) {
                    nuevaFuerza = Phaser.Math.Between(config.reboteYMax, fuerzaActual - 5);
                } else {
                    nuevaFuerza = Phaser.Math.Between(fuerzaActual + 5, config.reboteYMin);
                }
                this.setVelocityY(nuevaFuerza);
                this.ultimoReboteY = Math.round(nuevaFuerza);
                this.enModoAntiLoop = false;
                this.contadorRebotes = 0;
            }
        }

        // Tras un aturdimiento puede quedar casi quieto en X: lo volvemos a lanzar
        if (Math.abs(this.body.velocity.x) < 20) {
            this.setVelocityX(config.velXMin * this.multVelocidad * Phaser.Math.RND.pick([-1, 1]));
        }

        // Flip visual
        if (this.body.velocity.x < 0) this.setFlipX(true);
        else if (this.body.velocity.x > 0) this.setFlipX(false);
    }

    logicaCaminante() {
        const config = this.rasgos.caminante;
        const ahora = this.scene.time.now;
        const enPiso = this.body.blocked.down || this.body.touching.down;
        this.estabaEnPiso = enPiso;  // Lo que vio en su último cuadro (durante el paso de la física todavía no se sabe)

        if (this.accion && this.seguirAccion(config, ahora, enPiso)) {
            this.animarCaminante(enPiso);
            return;
        }

        const velocidad = config.velocidadX * this.multVelocidad;
        // Sin lugar para caminar (un tile suelto, un escalón contra la pared): quieto, y se da vuelta de vez en cuando
        if (enPiso && this.sinLugarParaCaminar()) {
            this.setVelocityX(0);
            if (ahora >= this.proximoGiro) {
                if (this.proximoGiro > 0) this.setFlipX(!this.flipX);
                this.proximoGiro = ahora + Phaser.Math.Between(...CONFIG.GIRO_SIN_LUGAR);
            }
        // Invierte la dirección si choca contra una pared
        } else if (this.body.blocked.left || this.body.touching.left) {
            this.setVelocityX(velocidad);
        } else if (this.body.blocked.right || this.body.touching.right) {
            this.setVelocityX(-velocidad);
        } else if (enPiso) {
            this.proximoGiro = 0;
            // ...o si se acaba la plataforma: miramos si hay un bloque justo delante y debajo de los pies
            const direccion = this.direccion;
            if (this.hayPisoHacia(direccion)) this.setVelocityX(direccion * velocidad);
            else this.setVelocityX(-direccion * velocidad);
        }

        if (this.body.velocity.x < 0) this.setFlipX(true);
        else if (this.body.velocity.x > 0) this.setFlipX(false);

        if (enPiso && config.carga) this.buscarCarga(config.carga, ahora);
        if (enPiso && config.rayo) this.buscarRayo(config.rayo, ahora);
        if (enPiso && config.arco && !this.accion && ahora >= this.proximoArco && !this.intocable) this.apuntar(config.arco, ahora);
        if (enPiso && config.decision && !this.accion && ahora >= this.proximaDecision) this.decidir(config, ahora);
        this.animarCaminante(enPiso);
    }

    // Hacia dónde mira: la velocidad manda; quieto, lo que muestra el dibujo
    get direccion() {
        return Math.sign(this.body.velocity.x) || (this.flipX ? -1 : 1);
    }

    hayPisoHacia(direccion) {
        const xAdelante = direccion > 0 ? this.body.right + 1 : this.body.left - 3;
        const xPiso = this.scene.conWrap ? envolverX(xAdelante) : xAdelante;
        return this.scene.physics.overlapRect(xPiso, this.body.bottom + 1, 2, 4, false, true).length > 0;
    }

    // Sin lugar para caminar: ni hacia un lado ni hacia el otro, a un tile entero de su centro, hay piso libre (con piso
    // abajo y sin pared a la altura del cuerpo). Pasa en un tile suelto o en un escalón de un tile contra una pared.
    // Antes miraba solo justo pasando el borde del cuerpo: chocaba con la pared, se daba vuelta, no veía piso, se daba
    // vuelta otra vez... como una ametralladora
    sinLugarParaCaminar() {
        const bloques = (x, y, alto) => this.scene.physics.overlapRect(x - 1, y, 2, alto, false, true);
        const hayLugarA = (dx) => {
            const x = this.scene.conWrap ? envolverX(this.body.center.x + dx) : this.body.center.x + dx;
            const piso = bloques(x, this.body.bottom + 1, 4).length > 0;
            const pared = bloques(x, this.body.top + 2, this.body.height - 4).some(cuerpo => !(cuerpo.gameObject && cuerpo.gameObject.esOneWay));
            return piso && !pared;
        };
        return !hayLugarA(MUNDO.tile) && !hayLugarA(-MUNDO.tile);
    }

    // Un bloque sólido del mapa pegado al costado (sin contar las pasarelas ni el piso de los pies)
    hayParedHacia(direccion) {
        const xAlLado = direccion > 0 ? this.body.right : this.body.left - 2;
        const x = this.scene.conWrap ? envolverX(xAlLado) : xAlLado;
        const bloques = this.scene.physics.overlapRect(x, this.body.top + 2, 2, this.body.height - 4, false, true);
        return bloques.some(cuerpo => !(cuerpo.gameObject && cuerpo.gameObject.esOneWay));
    }

    sobrePasarela() {
        const bloques = this.scene.physics.overlapRect(this.body.left + 2, this.body.bottom + 1, this.body.width - 4, 4, false, true);
        return bloques.length > 0 && bloques.every(cuerpo => cuerpo.gameObject && cuerpo.gameObject.esOneWay);
    }

    esperaDecision() {
        const [minimo, maximo] = this.rasgos.caminante.decision || [1000, 1000];
        return Phaser.Math.Between(minimo, maximo);
    }

    // Elige al azar, según los pesos, qué hace un rato: seguir, frenar, saltar, bajar de la pasarela o tirar la cuchilla
    decidir(config, ahora) {
        this.proximaDecision = ahora + this.esperaDecision();
        // Sin lugar para caminar no salta en el lugar: se queda quieto (sí puede tirar o hacer una pausa)
        const sinLugar = this.sinLugarParaCaminar();
        const opciones = Object.entries(config.pesos).filter(([opcion]) => (opcion !== 'bajar' || this.sobrePasarela()) && (opcion !== 'salto' || !sinLugar));
        const total = opciones.reduce((suma, [, peso]) => suma + peso, 0);
        let tirada = Math.random() * total;
        const [opcion] = opciones.find(([, peso]) => (tirada -= peso) < 0) || ['seguir'];

        if (opcion === 'pausa') {
            this.accion = { tipo: 'pausa', fin: ahora + config.pausa };
        } else if (opcion === 'salto') {
            // Con su cuadro de preparación, primero se agacha
            if (this.tieneAnimacion('preparaSalto')) this.accion = { tipo: 'preparaSalto', fin: ahora + duracionAnimacion(this.animaciones.preparaSalto) };
            else this.setVelocityY(config.salto);
        } else if (opcion === 'bajar') {
            this.atravesando = ahora + 300;
        } else if (opcion === 'lanzar' && config.lanza) {
            if (config.lanza.apunta) {
                const objetivo = this.scene.jugadorMasCercano(this.x, this.y);
                if (objetivo) this.setFlipX(objetivo.x < this.x);
            }
            // Con animación, la cuchilla sale cuando llega a su último cuadro. Antes, el aviso (CONFIG.AVISO_DISPARO)
            const aviso = this.duracionDe('lanzar', config.lanza.aviso);
            this.anunciar(ahora, aviso, (cuando) => {
                this.accion = { tipo: 'aviso', fin: cuando + aviso };
                this.animar('lanzar', { reiniciar: true });
            });
        }
    }

    // Samurái: si un ninja pasa por delante, a su altura y cerca, se prepara para correr
    buscarCarga(carga, ahora) {
        if (this.accion || ahora < this.proximaCarga || this.intocable) return;
        const objetivo = this.scene.jugadorMasCercano(this.x, this.y);
        if (!objetivo) return;
        const dx = objetivo.x - this.x;
        const delante = Math.sign(dx) === this.direccion;
        if (!delante || Math.abs(dx) > carga.distancia || Math.abs(objetivo.y - this.y) >= 12) return;
        // Con saltos: brinca en el lugar (cada uno de esa altura, en px) y al caer del último se larga a rodar.
        // Sin saltos: espera 'aviso' ms. El aviso de disparo va durante esa preparación
        const saltos = carga.saltos || [];
        if (saltos.length) {
            this.accion = { tipo: 'brinco', fin: ahora + 3000, direccion: this.direccion, saltos, paso: 0, despego: false };
            anunciarDisparo(this, this.duracionSaltos(saltos));
        } else {
            this.accion = { tipo: 'preparar', fin: ahora + carga.aviso, direccion: this.direccion };
            anunciarDisparo(this, carga.aviso);
        }
    }

    // Pato azul: si un ninja está delante, a su altura y a tiro, avisa y toca el tambor tirando rayos seguidos
    buscarRayo(rayo, ahora) {
        if (this.accion || ahora < (this.proximoRayo || 0) || this.intocable) return;
        const objetivo = this.scene.jugadorMasCercano(this.x, this.y);
        if (!objetivo) return;
        const dx = objetivo.x - this.x;
        const direccion = this.direccion;
        if (Math.sign(dx) !== direccion || Math.abs(dx) > rayo.distancia || Math.abs(objetivo.y - this.y) >= rayo.altura) return;
        this.setVelocityX(0);
        this.setFlipX(direccion < 0);
        const duracion = rayo.cantidad * rayo.entre;
        this.anunciar(ahora, duracion, (cuando) => {
            this.accion = { tipo: 'tambor', direccion, tirados: 0, proximo: cuando, fin: cuando + duracion + 1000 };
        });
    }

    tirarRayo(rayo, direccion) {
        const proyectil = this.scene.dispararProyectilEnemigo(this.x + direccion * 8, this.y, direccion * rayo.velocidad, 0, { textura: 'Rayo', desde: this.x });
        if (!proyectil) return;
        proyectil.play('Rayo');
        proyectil.setFlipX(direccion < 0);
        proyectil.body.setSize(16, 16);  // Todas las armas chocan con un cuadrado de 16x16
        proyectil.autor = this;
        this.scene.acomodarEnPared(proyectil, this.x);
    }

    get gravedadTotal() {
        return this.scene.physics.world.gravity.y + this.body.gravity.y;
    }

    // Velocidad para subir 'altura' px (la física avanza de a pasos y pierde un poco: se compensa), y lo que tardan
    // los saltos en subir y bajar (ms)
    velocidadSalto(altura) {
        const g = this.gravedadTotal;
        const medioPaso = g / this.scene.physics.world.fps / 2;
        return medioPaso + Math.sqrt(medioPaso * medioPaso + 2 * g * altura);
    }

    duracionSaltos(saltos) {
        return saltos.reduce((total, altura) => total + 2 * this.velocidadSalto(altura) / this.gravedadTotal * 1000, 0);
    }

    // Brinca en el lugar las veces que diga 'saltos'; al caer del último empieza la carga
    seguirBrinco(config, accion, ahora, enPiso) {
        this.setVelocityX(0);
        if (!accion.despego) {
            if (enPiso) {
                this.setVelocityY(-this.velocidadSalto(accion.saltos[accion.paso]));
                accion.despego = true;
                accion.desde = ahora;
            }
        } else if (enPiso && ahora - accion.desde > 60) {
            accion.paso++;
            accion.despego = false;
            if (accion.paso >= accion.saltos.length) {
                this.empezarCarga(config, accion.direccion, ahora);
                return true;
            }
        }
        if (ahora < accion.fin) return true;
        this.accion = null;  // Por las dudas (no llegó a caer): no carga
        return false;
    }

    empezarCarga(config, direccion, ahora) {
        this.accion = { tipo: 'carga', fin: ahora + config.carga.duracion, direccion };
        this.setVelocityX(direccion * config.carga.velocidad * this.multVelocidad);
    }

    // Samurái: se da vuelta hacia el ninja más cercano y apunta; después dispara (ver seguirAccion)
    apuntar(arco, ahora) {
        this.proximoArco = ahora + Phaser.Math.Between(...arco.intervalo);
        const objetivo = this.scene.jugadorMasCercano(this.x, this.y);
        if (!objetivo) return;
        this.setFlipX(objetivo.x < this.x);
        const apuntar = this.duracionDe('preparaArco', 300);
        this.anunciar(ahora, apuntar, (cuando) => { this.accion = { tipo: 'apuntar', fin: cuando + apuntar }; });
    }

    // Aviso antes de tirar (CONFIG.AVISO_DISPARO): se queda quieto 'anticipo' ms avisando y después sigue (con el
    // momento en que sigue). El aviso dura también lo que viene después (la animación de tiro): 'despues' ms
    anunciar(ahora, despues, sigue) {
        const { activo, anticipo } = CONFIG.AVISO_DISPARO;
        if (!activo || anticipo <= 0) {
            anunciarDisparo(this, despues);
            sigue(ahora);
            return;
        }
        anunciarDisparo(this, anticipo + despues);
        this.accion = { tipo: 'anuncio', fin: ahora + anticipo, sigue };
    }

    // Lo que tarda una animación entera, o hasta su último cuadro si suelta algo ahí (sueltaEnElUltimo);
    // sin animación, 'porDefecto' ms
    duracionDe(nombre, porDefecto) {
        if (!this.tieneAnimacion(nombre)) return porDefecto;
        const animacion = this.animaciones[nombre];
        return duracionAnimacion(animacion) - (animacion.sueltaEnElUltimo ? 1000 / (animacion.fps ?? 10) : 0);
    }

    // Lo que dura un cuadro de una animación (el último queda un momento, con el brazo estirado)
    duracionCuadro(nombre) {
        return this.tieneAnimacion(nombre) ? 1000 / (this.animaciones[nombre].fps ?? 10) : 0;
    }

    lanzarFlecha(arco) {
        const direccion = this.flipX ? -1 : 1;
        const flecha = this.scene.dispararProyectilEnemigo(this.x + direccion * 6, this.y - 4, direccion * arco.vx, arco.vy,
            { gravedad: true, textura: 'flechasamurai', gravedadY: arco.gravedad, desde: this.x });
        if (!flecha) return;
        flecha.play('flechasamurai');
        flecha.body.setSize(16, 16);  // Todas las armas chocan con un cuadrado de 16x16
        flecha.orientar = true;   // Apunta hacia donde va (Armas.actualizarProyectiles)
        flecha.setRotation(Math.atan2(arco.vy, direccion * arco.vx));
        flecha.autor = this;
        this.scene.acomodarEnPared(flecha, this.x);  // Con su tamaño de 16x16
    }

    // Devuelve true mientras la acción sigue y manda sobre el caminar
    seguirAccion(config, ahora, enPiso) {
        const { accion } = this;
        if (accion.tipo === 'carga') {
            // Rodando no frena en los bordes: sigue y cae al piso de abajo. Contra una pared del mapa rebota y queda
            // aturdido (carga.choque): ahí se le puede pegar
            const tocaAdelante = accion.direccion < 0 ? (this.body.blocked.left || this.body.touching.left) : (this.body.blocked.right || this.body.touching.right);
            const contraPared = tocaAdelante && this.hayParedHacia(accion.direccion);
            const choco = this.body.touching.left || this.body.touching.right;
            if (contraPared && config.carga.choque) {
                const { aturde, vx, vy } = config.carga.choque;
                this.proximaCarga = ahora + config.carga.espera;
                this.aturdir(aturde, -accion.direccion * vx, vy);
                return true;
            }
            if (ahora < accion.fin && !contraPared && !choco) {
                this.setVelocityX(accion.direccion * config.carga.velocidad * this.multVelocidad);
                return true;
            }
            this.accion = null;
            this.proximaCarga = ahora + config.carga.espera;
            this.setVelocityX(-accion.direccion * config.velocidadX * this.multVelocidad);
            return false;
        }
        if (accion.tipo === 'brinco') return this.seguirBrinco(config, accion, ahora, enPiso);
        if (accion.tipo === 'tambor') {
            this.setVelocityX(0);
            if (accion.tirados < config.rayo.cantidad && ahora >= accion.proximo) {
                this.tirarRayo(config.rayo, accion.direccion);
                accion.tirados++;
                accion.proximo += config.rayo.entre;
            }
            if (accion.tirados < config.rayo.cantidad && ahora < accion.fin) return true;
            this.accion = null;
            this.proximoRayo = ahora + config.rayo.espera;
            return false;
        }

        this.setVelocityX(0);
        if (ahora < accion.fin) return true;
        this.accion = null;
        if (accion.tipo === 'anuncio') {
            accion.sigue(ahora);
            return true;
        }
        if (accion.tipo === 'aviso') {
            this.lanzarCuchilla(config.lanza);
            // Se queda un momento en el último cuadro, con el brazo estirado
            if (this.tieneAnimacion('lanzar')) {
                this.quedarEnUltimoCuadro('lanzar');
                this.accion = { tipo: 'tiro', animacion: 'lanzar', fin: ahora + this.duracionCuadro('lanzar') };
                return true;
            }
        }
        if (accion.tipo === 'apuntar') {
            this.accion = { tipo: 'disparo', fin: ahora + this.duracionDe('disparar', 200) };
            this.animar('disparar', { reiniciar: true });
            return true;
        }
        if (accion.tipo === 'disparo') {
            this.lanzarFlecha(config.arco);
            this.quedarEnUltimoCuadro('disparar');
            this.accion = { tipo: 'tiro', animacion: 'disparar', fin: ahora + this.duracionCuadro('disparar') };
            return true;
        }
        if (accion.tipo === 'preparaSalto') this.setVelocityY(config.salto);
        if (accion.tipo === 'preparar') {
            this.empezarCarga(config, accion.direccion, ahora);
            return true;
        }
        this.setVelocityX(this.direccion * config.velocidadX * this.multVelocidad);
        return false;
    }

    lanzarCuchilla(lanza) {
        const direccion = this.flipX ? -1 : 1;
        const cuchilla = this.scene.dispararProyectilEnemigo(this.x + direccion * 6, this.y - 4, direccion * lanza.vx, 0, { textura: 'cuchilla', desde: this.x });
        if (!cuchilla) return;
        cuchilla.body.setAccelerationY(lanza.caida);
        cuchilla.body.setSize(16, 16);  // Todas las armas chocan con un cuadrado de 16x16
        cuchilla.mira = 'izquierda';    // Va derecha, sin girar: el dibujo mira a la izquierda y se da vuelta
        cuchilla.setFlipX(direccion > 0);
        cuchilla.autor = this;  // Si mata a un ninja, el esqueleto se ríe
        this.scene.acomodarEnPared(cuchilla, this.x);  // Con su tamaño de 16x16
    }

    // Mató a un ninja: si está en el piso y tiene con qué, se ríe un rato
    festejar() {
        const config = this.rasgos.caminante;
        if (this.muerto || this.aturdido || !this.estabaEnPiso || !config.activo || !this.tieneAnimacion('risa')) return;
        this.accion = { tipo: 'risa', fin: this.scene.time.now + (config.risa ?? 1500) };
    }

    // Todo enemigo que camina tiene su hoja en datos/Animaciones.js
    animarCaminante(enPiso) {
        if (this.animaciones && !this.aturdido) this.animarConHoja(enPiso);  // Aturdido (el choque de la carga) ya tiene la suya
    }

    // Con las animaciones de datos/Animaciones.js
    animarConHoja(enPiso) {
        const tipo = this.accion && this.accion.tipo;
        // Qué animación va con cada acción
        const deAccion = { risa: 'risa', aviso: 'lanzar', apuntar: 'preparaArco', disparo: 'disparar', preparaSalto: 'preparaSalto',
            preparar: 'preparaCarga', brinco: 'brinco', carga: 'carga', tiro: this.accion && this.accion.animacion,
            tambor: 'tambor', anuncio: 'aviso' };
        const nombre = tipo && deAccion[tipo];
        // Una animación con 'alBajar': desde que empieza a bajar y hasta que termina la acción, se usa esa otra
        const alBajar = nombre && this.animaciones[nombre] && this.animaciones[nombre].alBajar;
        if (alBajar && (this.accion.bajando || (!enPiso && this.body.velocity.y >= 0))) {
            this.accion.bajando = true;
            if (this.animar(alBajar)) return;
        }
        if (nombre && this.animar(nombre)) return;
        if (!enPiso) {
            this.animar(this.body.velocity.y < 0 ? 'subir' : 'caer');
            return;
        }
        this.animar(this.body.velocity.x !== 0 ? 'caminar' : 'quieto');
    }

    logicaVolador() {
        const config = this.rasgos.volador;
        const objetivo = this.scene.jugadorMasCercano(this.x, this.y);

        // Busca de a poco la altura del jugador más cercano y ondula alrededor de ella
        if (objetivo) this.alturaBase += (objetivo.y - this.alturaBase) * config.seguimiento * this.multVelocidad;
        this.alturaBase = Phaser.Math.Clamp(this.alturaBase, 24, 260);
        this.faseOnda += 0.05 * this.multVelocidad;
        const yDeseada = this.alturaBase + Math.sin(this.faseOnda) * config.amplitud;
        this.setVelocityY((yDeseada - this.y) * 3);

        if (Math.abs(this.body.velocity.x) < config.velocidadX * 0.5) {
            this.setVelocityX(config.velocidadX * this.multVelocidad * Phaser.Math.RND.pick([-1, 1]));
        }
        this.setFlipX(this.body.velocity.x < 0);
    }

    logicaLanzador() {
        const config = this.rasgos.lanzador;
        if (this.body.blocked.down || this.body.touching.down) this.setVelocityX(0);

        const ahora = this.scene.time.now;
        // Avisando (CONFIG.AVISO_DISPARO): tira cuando termina el aviso; un golpe lo corta
        if (this.tiroLanzador) {
            if (ahora >= this.tiroLanzador) {
                this.tiroLanzador = null;
                this.tirarLanzador();
            }
            return;
        }
        if (ahora < this.proximoDisparo) return;
        this.proximoDisparo = ahora + (this.enfurecido ? config.intervaloEnfurecido : config.intervalo);
        if (!this.scene.jugadorMasCercano(this.x, this.y)) return;
        const { activo, anticipo } = CONFIG.AVISO_DISPARO;
        if (activo && anticipo > 0) {
            anunciarDisparo(this, anticipo);
            this.tiroLanzador = ahora + anticipo;
            return;
        }
        this.tirarLanzador();
    }

    tirarLanzador() {
        const objetivo = this.scene.jugadorMasCercano(this.x, this.y);
        if (!objetivo) return;
        this.setFlipX(objetivo.x < this.x);

        // Tiro parabólico que cae sobre la posición actual del jugador
        const multVelocidad = this.scene.modsGlobal ? this.scene.modsGlobal.velProyectiles : 1;
        const tiempoVuelo = 1.1 / multVelocidad;
        const gravedad = this.scene.physics.world.gravity.y + 200;
        const vx = Phaser.Math.Clamp((objetivo.x - this.x) / tiempoVuelo, -220, 220);
        const vy = ((objetivo.y - this.y) - 0.5 * gravedad * tiempoVuelo * tiempoVuelo) / tiempoVuelo;

        this.scene.dispararProyectilEnemigo(this.x, this.y - 6, vx, vy, { gravedad: true });
        this.scene.tweens.add({ targets: this, scaleY: 0.8, duration: 80, yoyo: true });
    }

    // Pisado sin morir: cae de golpe y un saltarín vuelve a tomar impulso
    alSerPisado() {
        this.setVelocityY(250);
        if (this.rasgos.saltarin.activo) {
            this.ultimoReboteY = 0;
            this.contadorRebotes = 0;
        }
    }

    // Pergamino: el primer demonio del nivel aguanta un golpe
    ponerEscudo() {
        this.escudo = true;
        this.setTint(0x93c5fd);
    }

    romperEscudo() {
        this.escudo = false;
        if (this.enfurecido) this.setTint(0xff9999); else this.clearTint();
    }

    // Pergamino: la furia se pasa con el tiempo
    calmar() {
        if (!this.enfurecido || this.muerto) return;
        this.enfurecido = false;
        this.setVelocityX(this.body.velocity.x / this.multVelocidad);
        this.multVelocidad = 1;
        if (!this.aturdido && !this.escudo) this.clearTint();
    }

    enfurecer(multiplicador = 1.5) {
        if (this.enfurecido || this.muerto) return;
        if (this.scene.modsGlobal.furiaTemporal) {
            if (this.timerFuria) this.timerFuria.remove();
            this.timerFuria = this.scene.time.delayedCall(CONFIG.DURACION_FURIA, () => {
                if (this.enfurecido && !this.muerto) anotarPergamino(this.scene, 'furiaTemporal');
                this.calmar();
            });
        }
        this.enfurecido = true;
        this.multVelocidad = multiplicador;
        this.setVelocityX(this.body.velocity.x * multiplicador);
        this.setTint(0xff9999);

        // El escudo con calavera se rompe sobre su cabeza: ya no es inmune. Solo si lo es por la fase, no por una trampa.
        // Se mueve con él mientras se rompe (después de la física, para no ir un cuadro atrás): así se entiende de quién era
        if (this.scene.reglas.enemigos !== PROTECCION.NORMAL) return;
        const escena = this.scene;
        const escudo = escena.add.sprite(this.x, this.y - 16, 'escudo_roto').setDepth(60);
        const seguir = () => { if (this.active) escudo.setPosition(this.x, this.y - 16); };
        escena.events.on('postupdate', seguir);
        escudo.play('escudo-roto');
        escudo.once('destroy', () => escena.events.off('postupdate', seguir));
        escudo.once('animationcomplete', () => escudo.destroy());
    }

    aturdir(duracion, vx = 0, vy = -120) {
        if (this.muerto) return;
        this.setVelocity(vx, vy);
        if (this.inmuneStun) return;
        // Aturdido no se vuelve a aturdir ni se le alarga hasta que se despierta: así no se lo puede tener aturdido
        // para siempre encadenando golpes (el empujón sí lo recibe; lo que lo mata, también)
        if (this.aturdido) return;

        this.accion = null;  // Un golpe corta lo que estaba haciendo (el aviso, la carga)
        this.tiroLanzador = null;  // También el tiro que el lanzador estaba avisando
        this.aturdido = true;
        this.finAturdido = this.scene.time.now + duracion;
        // Con su dibujo de aturdido no hace falta el tinte celeste
        if (!this.animar('aturdido', { reiniciar: true })) this.setTint(0x88ccff);
        if (!this.estrellaStun) this.estrellaStun = this.scene.add.image(this.x, this.y - 12, 'estrella').setDepth(61);

        // Con animación para despertarse, la pone al final del aturdimiento (sin alargarlo)
        const despertar = this.tieneAnimacion('despertar') ? Math.min(duracion, duracionAnimacion(this.animaciones.despertar)) : 0;
        if (this.timerStun) this.timerStun.remove();
        this.timerStun = this.scene.time.delayedCall(duracion - despertar, () => {
            if (!this.active) return;
            if (despertar > 0) {
                this.animar('despertar', { reiniciar: true });
                this.timerStun = this.scene.time.delayedCall(despertar, () => this.active && this.terminarAturdimiento());
            } else {
                this.terminarAturdimiento();
            }
        });
    }

    // Mientras lo lleva un golpe (el malabar, el lanzado) todos caen igual que Moncho y ninguno rebota: el saltarín (poca
    // gravedad, rebote 1) y el que vuela (sin gravedad) salían para cualquier lado. Devuelve lo suyo, para devolvérselo
    // gravedad: la de más sobre la del mundo (sin pasarla, la de Moncho)
    tomarFisicaDeGolpe(gravedad = FISICA.gravedadJugador) {
        const b = this.body;
        const suya = { cae: b.allowGravity, extra: b.gravity.y, rebote: { x: b.bounce.x, y: b.bounce.y } };
        b.setAllowGravity(true);
        b.setGravityY(gravedad);
        this.setBounce(0);
        return suya;
    }

    devolverFisica(suya) {
        if (!this.body || !suya) return;
        this.body.setAllowGravity(suya.cae);
        this.body.setGravityY(suya.extra);
        this.setBounce(suya.rebote.x, suya.rebote.y);
    }

    // Disparado como una moneda empujada (el malabar): rebota, roza el piso y golpea mientras va rápido, hasta unos
    // rebotes (FISICA.itemLetal, como las monedas); el rato lo lleva 'fin'. Al dejar de ir rápido termina
    seguirComoMoneda() {
        const lanzado = this.lanzado;
        const b = this.body.blocked;
        const toca = b.down || b.up || b.left || b.right;
        if (toca && !lanzado.tocaba) lanzado.rebotes--;
        lanzado.tocaba = toca;
        if (b.down) this.setVelocityX(this.body.velocity.x * FISICA.roceItem);
        const rapido = Math.hypot(this.body.velocity.x, this.body.velocity.y) >= FISICA.velocidadItemLanzado;
        if (lanzado.rebotes < 0 || !rapido) lanzado.fin = Math.min(lanzado.fin, this.scene.time.now);
    }

    // Un golpe que lo empuja sin aturdirlo: durante 'duracion' ms no se mueve por su cuenta (sigue dañando)
    retroceder(duracion, vx, vy) {
        if (this.muerto) return;
        this.setVelocity(vx, vy);
        this.accion = null;  // Corta lo que estaba haciendo (el aviso, la carga)
        this.tiroLanzador = null;
        this.retrocesoHasta = this.scene.time.now + duracion;
    }

    // Lo aturde otra vez desde cero, aunque ya esté aturdido: el malabar y el lanzado lo tienen aturdido hasta que terminan
    reaturdir(duracion, vx, vy) {
        if (this.muerto) return;
        this.aturdido = false;
        this.aturdir(duracion, vx, vy);
    }

    // Los últimos ms del aturdimiento parpadea: está por despertarse (CONFIG.DESPERTAR)
    avisarDespertar() {
        if (this.parpadeo) return;  // El de la entrada manda
        const { aviso, cada, alfa, saltitos } = CONFIG.DESPERTAR;
        const ahora = this.scene.time.now;
        const porDespertar = this.finAturdido - ahora < aviso;
        this.setAlpha(porDespertar && Math.floor(ahora / cada) % 2 ? alfa : 1);
        // Los que caminan se están reponiendo: saltitos rápidos en el lugar cada vez que tocan el piso
        const apoyado = this.body.blocked.down || this.body.touching.down;
        if (porDespertar && saltitos.alto > 0 && this.rasgos.caminante.activo && apoyado && !this.lanzado) {
            this.setVelocity(0, -this.velocidadSalto(saltitos.alto));
        }
    }

    // Al despertarse pegado a Moncho no lo daña: lo empuja hacia afuera
    empujarAlDespertar() {
        const { empuje, inmune } = CONFIG.DESPERTAR;
        const ahora = this.scene.time.now;
        (this.scene.jugadores || []).forEach(jugador => {
            if (!jugador.active || jugador.muerto || jugador.eliminado || !jugador.body || !jugador.body.enable) return;
            if (!Phaser.Geom.Intersects.RectangleToRectangle(this.body, jugador.body)) return;
            const afuera = Math.sign(jugador.x - this.x) || 1;
            jugador.empujar(afuera * empuje.x, empuje.y);
            jugador.impulsar('retroceso', afuera * empuje.x, empuje.duracion);
            jugador.inmuneContacto = { objetivo: this, hasta: ahora + inmune };
        });
    }

    terminarAturdimiento() {
        this.aturdido = false;
        if (!this.parpadeo) this.setAlpha(1);
        this.empujarAlDespertar();
        if (this.enfurecido) this.setTint(0xff9999); else this.clearTint();
        if (this.estrellaStun) { this.estrellaStun.destroy(); this.estrellaStun = null; }
        if (this.rasgos.caminante.activo) {
            this.setVelocityX(this.rasgos.caminante.velocidadX * this.multVelocidad * Phaser.Math.RND.pick([-1, 1]));
        }
    }

    // fuenteX: de dónde vino el golpe (el cuerpo sale despedido para el otro lado)
    // caida: { vx, vy, gravedad } para que el cuerpo salga así (la curva de muerte del katanazo, reglas/Malabar.js)
    morir(fuenteX = null, caida = null) {
        if (this.muerto) return;
        this.muerto = true;
        this.dejarCuerpo(fuenteX, caida);
        this.destroy();
    }

    // Como Moncho: sale despedido y cae fuera de la pantalla atravesando el escenario. Es solo un dibujo: el enemigo
    // ya no está en juego (no cuenta, no choca, no daña). Todos mueren así (ya no explota ninguno), por ahora con el
    // primer cuadro de quieto (Mariano: hasta que dibuje las animaciones de muerte; las 'muerto' de hoy no se usan).
    // Se mueve solo, sin la física del mundo: no choca, no hace wrap y no se congela cuando la física para (al
    // completar el nivel, el último en morir quedaba quieto en el aire). Se borra al salir de la pantalla por abajo.
    // caida: { vx, vy, gravedad } (la curva de muerte del katanazo); sin ella, despedido como Moncho
    dejarCuerpo(fuenteX, caida = null) {
        if (caida && caida.desintegrar) {
            this.desintegrar();
            return;
        }
        const escena = this.scene;
        const lado = fuenteX === null ? (this.flipX ? 1 : -1) : (this.x < fuenteX ? -1 : 1);
        const cuerpo = escena.add.sprite(this.x, this.y, this.texture.key, this.primerCuadroQuieto()).setFlipX(this.flipX).setDepth(60);
        if (this.enfurecido) cuerpo.setTint(0xff9999);
        const gravedad = escena.physics.world.gravity.y + (caida ? caida.gravedad : FISICA.gravedadJugador);
        cuerpo.velocidad = caida ? { x: caida.vx, y: caida.vy } : { x: lado * FISICA.knockbackX, y: FISICA.knockbackY };
        cuerpo.esCuerpo = true;
        const nacio = escena.time.now;
        const mover = (tiempo, delta) => {
            const dt = Math.min(delta, 50) / 1000;
            cuerpo.velocidad.y += gravedad * dt;
            cuerpo.x += cuerpo.velocidad.x * dt;
            cuerpo.y += cuerpo.velocidad.y * dt;
            if (cuerpo.y > escena.cameras.main.worldView.bottom + 32 || escena.time.now - nacio > 5000) cuerpo.destroy();
        };
        escena.events.on('update', mover);
        cuerpo.once('destroy', () => escena.events.off('update', mover));
    }

    // Sin cuerpo: no cruza nada. Con su animación 'desintegrar' (datos/Animaciones.js), la muestra una vez; mientras no
    // la tenga, se deshace en pedacitos de su propio dibujo (CONFIG.DESINTEGRAR: lado de cada pedazo en px, cuánto se
    // alejan y en cuánto tiempo) que se dispersan desde el centro y se desvanecen
    desintegrar() {
        const escena = this.scene;
        if (this.tieneAnimacion('desintegrar')) {
            const efecto = escena.add.sprite(this.x, this.y, this.texture.key).setFlipX(this.flipX).setDepth(60);
            efecto.play(claveAnimacion(this.texture.key, 'desintegrar'));
            efecto.once('animationcomplete', () => efecto.destroy());
            return;
        }
        const { lado, distancia, duracion } = CONFIG.DESINTEGRAR;
        const { width: ancho, height: alto } = this.frame;
        for (let cy = 0; cy < alto; cy += lado) {
            for (let cx = 0; cx < ancho; cx += lado) {
                const pedazo = escena.add.image(this.x, this.y, this.texture.key, this.frame.name)
                    .setFlipX(this.flipX).setDepth(60).setCrop(cx, cy, lado, lado);
                if (this.enfurecido) pedazo.setTint(0xff9999);
                // Hacia afuera desde el centro del dibujo (dado vuelta, del otro lado)
                const dx = (cx + lado / 2 - ancho / 2) * (this.flipX ? -1 : 1), dy = cy + lado / 2 - alto / 2;
                const angulo = Math.atan2(dy, dx) + Phaser.Math.FloatBetween(-0.4, 0.4);
                const lejos = distancia * Phaser.Math.FloatBetween(0.5, 1);
                escena.tweens.add({
                    targets: pedazo, x: this.x + Math.cos(angulo) * lejos, y: this.y + Math.sin(angulo) * lejos, alpha: 0,
                    duration: duracion * Phaser.Math.FloatBetween(0.7, 1), ease: 'Quad.easeOut', onComplete: () => pedazo.destroy()
                });
            }
        }
    }

    // El primer cuadro de quieto (o de la primera animación que tenga, como el que vuela); sin animaciones, el 0
    primerCuadroQuieto() {
        if (!this.animaciones) return 0;
        const animacion = this.animaciones.quieto ?? this.animaciones.caminar ?? this.animaciones.volar ?? Object.values(this.animaciones)[0];
        return animacion ? listaDeCuadros(animacion.cuadros)[0] : 0;
    }

    destroy(fromScene) {
        if (this.timerStun) this.timerStun.remove();
        if (this.timerFuria) this.timerFuria.remove();
        if (this.estrellaStun) this.estrellaStun.destroy();
        if (this.textoDebug) this.textoDebug.destroy();
        this.estrellaStun = null;
        this.textoDebug = null;
        super.destroy(fromScene);
    }
}
