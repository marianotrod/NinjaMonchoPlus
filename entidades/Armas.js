// Armas.js
// Armas especiales: una sola por jugador. Tienen cooldown entre tiros y munición por nivel, que se recarga al empezar
// el siguiente. La misma arma suma munición; otra la reemplaza y vuelve a la munición base.
// Rebotan contra el escenario tantas veces como dice "rebotes" y el golpe siguiente las destruye (la bomba explota).
// Empujan las monedas y los talismanes que tocan, que salen como proyectiles de quien tiró (como con la katana).
//   shuriken: proyectil rápido que cae muy poco (FISICA.caidaShuriken).
//   bumeran:  va y vuelve y golpea varias veces. No se vence: dura hasta
//             que lo agarrás (tocándolo) o hasta que choca sin rebotes. Cada rebote arranca una ida nueva.
//   bomba:    rebota todo lo que quiera (también en los demonios, que aturde) y explota por tiempo; empuja todo lo cercano.
// Las reglas no preguntan qué arma es: miran el comportamiento de cada proyectil (COMPORTAMIENTO, más abajo).
import { BANDO, CONFIG, FISICA } from '../config.js';
import { proyectilVencido } from '../mundo/Mundo.js';
import { Sonido } from '../sistemas/Sonido.js';
import { efecto as anotarPergamino } from '../sistemas/Registro.js';
import { crearGolpe, itemLanzado, resolverGolpe } from '../reglas/Resolvedor.js';
import { activarAnillo } from './AnilloFuego.js';

export const ARMAS = {
  shuriken: { icono: 'icono-shuriken', municion: 7, rebotes: 0, cooldown: 250, velocidad: 300, duracion: 4000 },
  bumeran: {
    icono: 'icono-bumeran', municion: 5, rebotes: 1, cooldown: 300, velocidad: 240, velocidadVuelta: 280, duracionIda: 900,
    aceleracionVuelta: 700,  // Al volver frena, da la vuelta y acelera hacia Moncho (px/s²): si lo esquivás, te pasa de largo
    agarre: 12,              // A qué distancia de Moncho lo agarra (px)
    // Busca la altura de Moncho con retraso, y así hace una curva: sigue (por segundo: más alto, más pegado) y
    // subida (px/s como máximo hacia arriba o hacia abajo)
    sigue: 3, subida: 140
  },
  bomba: {
    icono: 'icono-bomba', municion: 3, rebotes: Infinity, cooldown: 600, velocidadX: 160, velocidadY: -200, rebote: 0.6,
    espera: 2400, radio: 48, impulso: 300, impulsoMinimo: -150,
    caja: 10,  // Lado de la caja de colisión (px): la bola mide 8 en un cuadro de 16; con 16 flotaba 4 px sobre el piso
    // Devuelta con el parry, la mecha arranca de nuevo con 'factor' de la anterior; si quedaría por debajo de 'minimo'
    // de la original, ya no se reinicia y explota cuando se le termina
    mecha: { factor: 0.75, minimo: 0.1 },
    // Toque corto: sale con 'minimo' de la velocidad de costado; manteniendo apretado carga en 'tiempo' ms hasta 'maximo'
    // (1 = la distancia de antes). Se tira al soltar. activa: false, siempre como antes
    carga: { activa: true, minimo: 0.5, maximo: 1.1, tiempo: 700 }
  },
  // Temporal: cae con el pergamino anilloFuego y al gastarse vuelve el arma de antes (entidades/AnilloFuego.js).
  // Munición y espera entre tiros en CONFIG.ANILLO_FUEGO
  anilloFuego: {
    temporal: true,
    icono: 'icono-FuegoAzul', rebotes: 0,  // El ícono del HUD, siempre azul (las llamas cambian con el fuego amigo)
    get municion() { return CONFIG.ANILLO_FUEGO.municion; },
    get cooldown() { return CONFIG.ANILLO_FUEGO.cooldown; }
  }
};

export const TIPOS_ARMA = Object.keys(ARMAS);

// La misma arma suma munición; otra la reemplaza con la munición base. Devuelve si era la misma.
export function equiparEnPartida(partida, j, tipo) {
  const actual = partida.armas[j];
  const misma = !!actual && actual.tipo === tipo;
  partida.armas[j] = { tipo, municion: ARMAS[tipo].municion + (misma ? actual.municion : 0) };
  return misma;
}

// Cómo se comporta un proyectil, de un jugador o de un demonio. Las reglas miran esto y no qué arma es: un arma o
// un tiro nuevo es una combinación de estos valores.
const COMPORTAMIENTO = {
  alTocar: 'golpea',        // A quien toca: 'golpea' o 'rebota' (rebota en él y lo aturde, sin romperse)
  seRompeAlGolpear: false,  // Se rompe al golpear a alguien o al detonar una mina
  pisaPasarelas: false,     // Se apoya en las pasarelas (si no, las atraviesa)
  alChocarPared: 'choca',   // Contra los bloques: 'choca' (gasta un rebote o se rompe), 'rebota' (siempre) o 'atraviesa'
  dejaLlama: false,         // Al quedar quieto sobre algo se apaga en una llama del color de a quién daña
  empujaItems: true,        // Empuja las monedas y los talismanes que toca, y lo empujable
  empujable: false,         // Los tiros de los jugadores que empujan ítems también lo empujan a él (las bombas, de quien sean)
  vuelve: false,            // Vuelve a su dueño, que lo agarra (el bumerán); nunca lo daña a la vuelta
  vida: Infinity,           // ms hasta que se termina (corre con el tiempo del juego: se frena en las pausas)
  alTerminar: 'desaparece', // Al terminarse la vida o los rebotes: 'desaparece' o 'explota'
  mecha: null               // { factor, minimo }: devuelto con el parry, la vida arranca de nuevo más corta
};
// La bomba, la de los jugadores y la de los demonios (NinjaMonchoScene.soltarBombaEnemiga)
export const COMPORTAMIENTO_BOMBA = { alTocar: 'rebota', pisaPasarelas: true, alChocarPared: 'rebota', empujaItems: false, empujable: true, alTerminar: 'explota' };
const COMPORTAMIENTO_ARMAS = {
  shuriken: { seRompeAlGolpear: true },
  bumeran: { vuelve: true },
  bomba: COMPORTAMIENTO_BOMBA
};
export const comportamiento = (p, clave) => (p.comportamiento && p.comportamiento[clave] !== undefined ? p.comportamiento[clave] : COMPORTAMIENTO[clave]);

// Le da a un proyectil recién creado su comportamiento (lo que no diga, el de COMPORTAMIENTO)
export function prepararProyectil(p, datos = {}) {
  p.comportamiento = datos;
  p.vidaRestante = comportamiento(p, 'vida');
  p.ultimaMecha = undefined;
  if (!p.golpeados) p.golpeados = new Set();
  return p;
}

// Devuelto con el parry es un tiro nuevo: la vida arranca de nuevo. Con mecha, cada vez más corta, hasta un mínimo
export function relanzarProyectil(p) {
  const vida = comportamiento(p, 'vida');
  const mecha = comportamiento(p, 'mecha');
  if (vida === Infinity) return;
  if (!mecha) { p.vidaRestante = vida; return; }
  const nueva = (p.ultimaMecha ?? vida) * mecha.factor;
  if (nueva < vida * mecha.minimo) return;
  p.ultimaMecha = nueva;
  p.vidaRestante = nueva;
}

// Se le terminó la vida (o los rebotes): explota o desaparece
function terminarProyectil(scene, p, romper) {
  if (comportamiento(p, 'alTerminar') === 'explota') scene.explotarBomba(p);
  else if (romper) romperProyectil(scene, p);
  else p.destroy();
}

// fuerza: lo que cargó (ARMAS[arma].carga); cada arma decide qué hace con ella (la bomba: cuánto de la velocidad de costado)
// Se puede tirar ahora (sin mirar el cooldown de la carga)
export function puedeDisparar(scene, ninja) {
  if (ninja.arma === 'bumeran' && ninja.bumeranActivo && ninja.bumeranActivo.active) return false;
  return scene.time.now >= ninja.proximoDisparo;
}

export function dispararArma(scene, ninja, fuerza = 1) {
  if (ninja.arma === 'bumeran' && ninja.bumeranActivo && ninja.bumeranActivo.active) return false;
  if (scene.time.now < ninja.proximoDisparo) return false;
  ninja.proximoDisparo = scene.time.now + ARMAS[ninja.arma].cooldown;

  // Anillo de fuego: no es un proyectil. Sin tiros gratis ni infinitos de los pergaminos (solo el gimnasio)
  if (ninja.arma === 'anilloFuego') {
    activarAnillo(scene, ninja);
    if (!scene.municionInfinitaGimnasio) ninja.municion--;
    return true;
  }

  const direccion = ninja.flipX ? -1 : 1;
  const datos = ARMAS[ninja.arma];
  const proyectil = crearProyectil(scene, ninja.arma, ninja.x + direccion * 8, ninja.y - 2, ninja);
  scene.acomodarEnPared(proyectil, ninja.x);  // Pegado a una pared nace contra su cara, no metido en ella

  if (ninja.arma === 'shuriken') {
    proyectil.body.setAllowGravity(false);
    proyectil.body.setAccelerationY(FISICA.caidaShuriken);
    const angulo = Phaser.Math.DegToRad(FISICA.anguloShuriken);
    proyectil.setVelocity(direccion * datos.velocidad * Math.cos(angulo), -datos.velocidad * Math.sin(angulo));
    proyectil.play('shuriken');  // Gira en el dibujo; según hacia dónde va, se da vuelta
    proyectil.mira = 'derecha';
    Sonido.efecto(scene, 'snd-shuriken', 0.4);
  } else if (ninja.arma === 'bumeran') {
    proyectil.body.setAllowGravity(false);
    proyectil.setVelocityX(direccion * datos.velocidad);
    proyectil.play('bumeran');  // Gira en el dibujo; según hacia dónde va, se da vuelta
    proyectil.mira = 'derecha';
    proyectil.vuelta = false;
    ninja.bumeranActivo = proyectil;
    Sonido.efecto(scene, 'snd-shuriken', 0.3, { rate: 0.7 });
  } else {
    armarBomba(scene, proyectil, direccion * datos.velocidadX * fuerza, datos.velocidadY);
    Sonido.beep(scene, 330, 0.1, 0.08, 'triangle');
  }

  const gratis = ninja.mods.municionGratis && Math.random() < CONFIG.PROB_MUNICION_GRATIS;
  if (gratis && !ninja.municionInfinita()) anotarPergamino(scene, 'municionGratis', { arma: ninja.arma }, ninja);
  if (!ninja.municionInfinita() && !gratis) ninja.municion--;
  return true;
}

function crearProyectil(scene, tipo, x, y, duenio) {
  const proyectil = scene.proyectiles.create(x, y, tipo);
  proyectil.bando = BANDO.JUGADORES;
  const caja = ARMAS[tipo].caja ?? 16;
  proyectil.body.setSize(caja, caja);  // Las armas chocan con un cuadrado de 16x16 (la bomba, del tamaño de la bola)
  proyectil.tipo = tipo;
  proyectil.duenio = duenio;
  proyectil.golpeados = new Set();
  proyectil.nacimiento = scene.time.now;
  proyectil.rebotesRestantes = ARMAS[tipo].rebotes + duenio.mods.rebotesExtra;
  proyectil.rebotesExtra = duenio.mods.rebotesExtra;  // Los últimos rebotes son los del pergamino (para el registro)
  proyectil.setBounce(1);  // No se tiñe: lleva aura y estela del color de a quién daña (mundo/Peligros.js)
  const datos = ARMAS[tipo];
  prepararProyectil(proyectil, { ...COMPORTAMIENTO_ARMAS[tipo], vida: datos.duracion ?? datos.espera ?? Infinity, mecha: datos.mecha });
  return proyectil;
}

function armarBomba(scene, bomba, vx, vy) {
  bomba.body.setAllowGravity(true);
  bomba.setVelocity(vx, vy);
  bomba.setBounce(ARMAS.bomba.rebote);
  ponerChispas(scene, bomba);  // Explota cuando se le termina la vida (ARMAS.bomba.espera): actualizarProyectiles
}

// La bomba es la bola sola (con el brillo de peligro); las chispas de la mecha van aparte, sin brillo, siguiéndola
// después de la física de cada cuadro (escenas/BootScene.js separarBomba). Sin esos dibujos, la animación de siempre
function ponerChispas(scene, bomba) {
  if (!scene.textures.exists('bomba-bola')) { bomba.play('bomba'); return; }
  bomba.setTexture('bomba-bola');
  const chispas = scene.add.sprite(bomba.x, bomba.y, 'bomba-chispas').play('bomba-chispas');
  const seguir = () => {
    if (!bomba.active) return;
    chispas.setPosition(bomba.x, bomba.y).setVisible(bomba.visible).setAlpha(bomba.alpha).setDepth(bomba.depth + 0.01);
  };
  seguir();
  scene.events.on('postupdate', seguir);
  bomba.once('destroy', () => { scene.events.off('postupdate', seguir); chispas.destroy(); });
  bomba.chispas = chispas;
}

// Pergamino: al morir el ninja suelta una bomba donde estaba
export function soltarBomba(scene, ninja) {
  armarBomba(scene, crearProyectil(scene, 'bomba', ninja.x, ninja.y, ninja), 0, -150);
}

// Un choque contra el escenario: gasta un rebote o, si no quedan, destruye el proyectil. Un mismo choque no cuenta
// dos veces aunque siga apoyado varios cuadros.
export function chocarProyectil(scene, proyectil) {
  const ahora = scene.time.now;
  if (ahora - (proyectil.ultimoChoque ?? -Infinity) < 120) return;
  proyectil.ultimoChoque = ahora;
  if (proyectil.rebotesRestantes > 0) {
    // Los rebotes del pergamino van al final: los de las armas de los jugadores y los de los tiros enemigos (todos)
    if (proyectil.bando === BANDO.DEMONIOS) anotarPergamino(scene, 'rebotesEnemigos');
    else if (proyectil.rebotesRestantes <= (proyectil.rebotesExtra || 0)) anotarPergamino(scene, 'rebotes', { de: proyectil.tipo }, proyectil.duenio);
    proyectil.rebotesRestantes--;
    if (comportamiento(proyectil, 'vuelve')) nuevaIda(scene, proyectil);
    return;
  }
  terminarProyectil(scene, proyectil, true);
}

// El bumerán que rebota arranca una ida nueva, hacia donde lo mandó el rebote
function nuevaIda(scene, bumeran) {
  const { blocked, velocity } = bumeran.body;
  const direccion = blocked.left ? 1 : blocked.right ? -1 : (Math.sign(velocity.x) || 1);
  bumeran.vuelta = false;
  bumeran.nacimiento = scene.time.now;
  bumeran.golpeados.clear();
  bumeran.setVelocityX(direccion * ARMAS.bumeran.velocidad);
}

// Las armas que no explotan (shuriken, bumerán, cuchilla, flecha) se rompen con su efecto (arma_destruccion.png);
// lo demás desaparece sin más
const ARMAS_QUE_SE_ROMPEN = ['shuriken', 'bumeran', 'cuchilla', 'flechasamurai'];
export function romperProyectil(scene, proyectil) {
  if (!proyectil.active) return;
  if (ARMAS_QUE_SE_ROMPEN.includes(proyectil.texture.key) && scene.anims.exists('arma_destruccion')) {
    const efecto = scene.add.sprite(proyectil.x, proyectil.y, 'arma_destruccion').setDepth(proyectil.depth);
    efecto.setFlipX(proyectil.flipX);
    efecto.play('arma_destruccion');
    efecto.once('animationcomplete', () => efecto.destroy());
  }
  proyectil.destroy();
}

export function actualizarProyectiles(scene) {
  const ahora = scene.time.now;
  const paso = scene.game.loop.delta * scene.time.timeScale;  // El tiempo del juego: en la pausa de fase casi no corre
  // Pergamino: también buscan lo demás que es tuyo mientras vuela: ítems empujados y demonios lanzados por el boulder
  scene.items.getChildren().forEach(item => { if (item.body && itemLanzado(item) && buscan(item.lanzador)) buscarDemonio(scene, item); });
  scene.enemigos.getChildren().forEach(enemigo => { if (enemigo.lanzado && buscan(enemigo.lanzado.duenio)) buscarDemonio(scene, enemigo); });
  scene.proyectiles.getChildren().slice().forEach(p => {
    if (p.orientar && p.body) p.setRotation(Math.atan2(p.body.velocity.y, p.body.velocity.x));  // La flecha apunta hacia donde va
    // Los que no giran se dan vuelta según hacia dónde van. mira: hacia dónde está dibujado
    if (p.mira && p.body && p.body.velocity.x !== 0) p.setFlipX((p.body.velocity.x < 0) === (p.mira === 'derecha'));
    if (p.vidaRestante !== undefined && p.vidaRestante !== Infinity) {
      p.vidaRestante -= paso;
      if (p.vidaRestante <= 0) { terminarProyectil(scene, p, false); return; }
    }
    if (p.bando === BANDO.DEMONIOS) {
      // Con wrap se vencen, salvo lo que tiene su propia vida (la bomba)
      const termino = scene.conWrap ? comportamiento(p, 'vida') === Infinity && proyectilVencido(p, ahora) : (p.x < -24 || p.x > 536 || p.y > 310 || p.y < -60);
      if (termino) p.destroy();
      return;
    }

    const fuera = !scene.conWrap && (p.x < -24 || p.x > 536 || p.y > 310 || p.y < -80);
    // Pergamino: todos tus proyectiles buscan al demonio más cercano (el bumerán, solo a la ida)
    if (buscan(p.duenio) && !p.vuelta) buscarDemonio(scene, p);

    if (comportamiento(p, 'vuelve')) {
      const duenio = p.duenio;
      if (!duenio || !duenio.active) { p.destroy(); return; }
      if (!p.vuelta && (ahora - p.nacimiento > ARMAS.bumeran.duracionIda || fuera)) {
        p.vuelta = true;
        p.golpeados.clear(); // En la vuelta puede volver a golpear a los mismos objetivos
      }
      // Busca la altura de Moncho, a la ida y a la vuelta, sin llegar de golpe: dibuja una curva
      const { sigue, subida } = ARMAS.bumeran;
      p.setVelocityY(Phaser.Math.Clamp((duenio.y - 2 - p.y) * sigue, -subida, subida));
      if (p.vuelta) {
        const { aceleracionVuelta, velocidadVuelta, agarre } = ARMAS.bumeran;
        const vx = p.body.velocity.x + Math.sign(duenio.x - p.x) * aceleracionVuelta * scene.game.loop.delta / 1000;
        p.setVelocityX(Phaser.Math.Clamp(vx, -velocidadVuelta, velocidadVuelta));
        if (Phaser.Math.Distance.Between(p.x, p.y, duenio.x, duenio.y) < agarre) {
          if (duenio.bumeranActivo === p) duenio.bumeranActivo = null;
          p.destroy();
          return;
        }
      }
      return;
    }

    const vencido = scene.conWrap && proyectilVencido(p, ahora);
    if (fuera || vencido) p.destroy();
  });
}

const buscan = (duenio) => !!(duenio && duenio.mods && duenio.mods.proyectilesBuscan);

// Tuerce un poco la velocidad de lo que vuela hacia el demonio (o el jefe) más cercano que tenga adelante, sin cambiar
// su rapidez (CONFIG.PROYECTILES_BUSCAN)
function buscarDemonio(scene, p) {
  if (!p.body) return;
  const { radio, giro, cono } = CONFIG.PROYECTILES_BUSCAN;
  const { x: vx, y: vy } = p.body.velocity;
  const rapidez = Math.hypot(vx, vy);
  if (rapidez < 1) return;
  const rumbo = Math.atan2(vy, vx);
  const candidatos = scene.enemigos.getChildren().filter(e => e !== p && e.active && !e.muerto && !e.intocable);
  if (scene.jefe && scene.jefe.active) candidatos.push(scene.jefe);
  let objetivo = null;
  let mejor = radio;
  candidatos.forEach(e => {
    const distancia = Phaser.Math.Distance.Between(p.x, p.y, e.x, e.y);
    const desvio = Phaser.Math.Angle.Wrap(Math.atan2(e.y - p.y, e.x - p.x) - rumbo);
    if (distancia < mejor && Math.abs(desvio) <= Phaser.Math.DegToRad(cono)) {
      mejor = distancia;
      objetivo = e;
    }
  });
  if (!objetivo) return;
  const deseado = Math.atan2(objetivo.y - p.y, objetivo.x - p.x);
  const paso = Phaser.Math.DegToRad(giro) * scene.game.loop.delta / 1000;
  const nuevo = Phaser.Math.Angle.RotateTo(rumbo, deseado, paso);
  p.setVelocity(Math.cos(nuevo) * rapidez, Math.sin(nuevo) * rapidez);
}

// Un tiro de un jugador que empuja ítems empuja también lo empujable (las bombas, de quien sean) hacia donde va, con la
// misma fuerza que a una moneda. No le cambia el dueño. Una vez por pasada.
export const puedeEmpujar = (tiro, objetivo) => tiro !== objetivo && tiro.bando === BANDO.JUGADORES
  && comportamiento(tiro, 'empujaItems') && comportamiento(objetivo, 'empujable');

export function empujarProyectil(scene, a, b) {
  const [tiro, objetivo] = puedeEmpujar(a, b) ? [a, b] : [b, a];
  if (!puedeEmpujar(tiro, objetivo) || tiro.golpeados.has(objetivo)) return;
  tiro.golpeados.add(objetivo);
  const { fuerza, subidaMinima } = FISICA.empujeItem;
  const angulo = Math.atan2(tiro.body.velocity.y, tiro.body.velocity.x);
  objetivo.setVelocity(Math.cos(angulo) * fuerza, Math.min(subidaMinima, Math.sin(angulo) * fuerza));
}

// Un arma que toca una moneda o un talismán lo empuja hacia donde va (con la fuerza de la katana, FISICA.empujeItem) y
// lo vuelve un proyectil de quien tiró. Una vez por pasada: el bumerán lo puede volver a empujar a la vuelta.
export function empujarItem(scene, proyectil, item) {
  if (proyectil.golpeados.has(item)) return;
  proyectil.golpeados.add(item);
  const { fuerza, subidaMinima } = FISICA.empujeItem;
  const angulo = Math.atan2(proyectil.body.velocity.y, proyectil.body.velocity.x);
  const empuje = { vx: Math.cos(angulo) * fuerza, vy: Math.min(subidaMinima, Math.sin(angulo) * fuerza) };
  resolverGolpe(scene, item, crearGolpe('proyectil', { duenio: proyectil.duenio, empuje }));
}
