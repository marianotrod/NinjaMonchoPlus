// Registro.js
// Registro de la partida, para revisar algo raro después (CONFIG.REGISTRO). Guarda siempre los últimos segundos:
//   cuadros: cada cuadro, por jugador, dónde está, a qué velocidad, en qué estado y animación, y qué botones aprieta
//   eventos: saltos, rebotes (y por qué), pisotones, aterrizajes, daño, cambios de fase...
//   pergaminos: cada vez que uno actúa queda un evento 'pergamino' (efecto); al cerrar cada nivel, un 'resumen de
//   pergaminos' con cuántas veces actuó cada uno y qué pergaminos tenía cada jugador
// Los eventos se guardan desde que se abre el juego; los cuadros, solo los últimos segundos (pesan más).
// Con F8 (o "Guardar registro" en la pausa) se descarga un .json con todo eso, más los números de config del momento;
// también solo al perder una vida o en el game over (descargaAutomatica). Vive fuera de la escena: sobrevive a los cambios de nivel.
// Un error de JavaScript (lo que congela el juego) queda como evento 'error de javascript', con el mensaje, dónde y la pila,
// y el primero baja el registro solo (alFallar). F8 sigue andando con el juego congelado: Phaser atiende las teclas al llegar.
import { CONFIG, FISICA } from '../config.js';

const memoria = { cuadros: [], eventos: [], efectos: {} };
const ahoraReal = () => Math.round(performance.now());
let escenaDelRegistro = null;  // La última escena del juego, para descargar al fallar

let yaBajoPorError = false;
function anotarError(mensaje, donde, pila) {
  if (!CONFIG.REGISTRO.activo) return;
  memoria.eventos.push({ t: ahoraReal(), tipo: 'error de javascript', mensaje: String(mensaje), donde, pila: pila ? String(pila).split('\n').slice(0, 12) : null });
  if (!CONFIG.REGISTRO.alFallar || yaBajoPorError || window.probando || !escenaDelRegistro) return;
  yaBajoPorError = true;
  try { descargarRegistro(escenaDelRegistro); } catch (e) { /* Que el registro no tape el error original */ }
}
window.addEventListener('error', ev => anotarError(ev.message, ev.filename ? `${ev.filename.split('/').slice(-2).join('/')}:${ev.lineno}:${ev.colno}` : null, ev.error && ev.error.stack));
window.addEventListener('unhandledrejection', ev => anotarError(ev.reason && ev.reason.message ? ev.reason.message : ev.reason, 'promesa', ev.reason && ev.reason.stack));

// Teclas de la escena del juego (se llama en create)
export function prepararRegistro(escena) {
  if (!CONFIG.REGISTRO.activo) return;
  escenaDelRegistro = escena;
  const tecla = escena.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[CONFIG.REGISTRO.tecla]);
  tecla.on('down', () => descargarRegistro(escena));
  escena.events.once('shutdown', () => tecla.removeAllListeners());
  anotar(escena, 'nivel', { nivel: escena.nivelActual, mapa: escena.partida && escena.partida.datosNivel && escena.partida.datosNivel.id, sala: !!escena.esSala });
  memoria.efectos = {};
  escena.events.once('shutdown', () => {
    if (Object.keys(memoria.efectos).length || pergaminosTomados(escena)) anotar(escena, 'resumen de pergaminos', resumenPergaminos(escena));
  });
}

// Un pergamino actuó: id del efecto (el de datos/Pergaminos.js) y lo que ayude a entenderlo. quien: el ninja (o null)
export function efecto(escena, id, datos = {}, quien = null) {
  if (!CONFIG.REGISTRO.activo || !escena) return;
  memoria.efectos[id] = (memoria.efectos[id] || 0) + 1;
  anotar(escena, 'pergamino', { efecto: id, ...datos }, quien);
}

// Qué pergaminos tomó cada jugador en la partida: { id: [J1, J2] }
function pergaminosTomados(escena) {
  const tomados = escena.partida && escena.partida.tomados;
  return tomados && Object.keys(tomados).length ? tomados : null;
}

export function resumenPergaminos(escena) {
  return { nivelDe: escena.nivelActual, vecesQueActuo: { ...memoria.efectos }, tomados: pergaminosTomados(escena) };
}

// Un evento: tipo y lo que haga falta para entenderlo. quien: el ninja (o null)
export function anotar(escena, tipo, datos = {}, quien = null) {
  if (!CONFIG.REGISTRO.activo || !escena) return;
  memoria.eventos.push({ t: ahoraReal(), juego: Math.round(escena.time ? escena.time.now : 0), tipo, jugador: quien ? quien.indice + 1 : undefined, ...datos, ...(quien ? posicion(quien) : {}) });
  recortar();
}

// Cada cuadro, después de que los jugadores actuaron
export function registrarCuadro(escena) {
  if (!CONFIG.REGISTRO.activo || !escena.jugadores) return;
  const t = ahoraReal();
  escena.jugadores.forEach(j => {
    if (!j.active || j.eliminado) return;
    const b = j.body;
    memoria.cuadros.push([
      t, j.indice + 1, escena.fase, Math.round(j.x * 10) / 10, Math.round(j.y * 10) / 10, Math.round(b.velocity.x), Math.round(b.velocity.y),
      j.estado, j.anims && j.anims.currentAnim ? j.anims.currentAnim.key.replace(/^[a-z_]+-/, '') : '', b.blocked.down ? 'P' : (b.touching.down ? 'p' : ''),
      botones(j.ultimoInput), Math.round(j.alturaCaida || 0), Math.round((escena.velocidadJuego ?? 1) * 100)
    ]);
  });
  recortar();
}

// Lo que se descarga (también lo usan las pruebas)
export function armarRegistro(escena) {
  return {
    fecha: new Date().toISOString(),
    nivel: escena.nivelActual,
    mapa: escena.partida && escena.partida.datosNivel ? escena.partida.datosNivel.id : null,
    fase: escena.fase,
    columnasCuadros: ['t (ms reales)', 'jugador', 'fase', 'x', 'y', 'vx', 'vy', 'estado', 'animacion', 'piso (P tile, p otra cosa)', 'botones', 'alturaCaida', 'velocidad del juego %'],
    botones: 'I izquierda, D derecha, A arriba, B abajo, S salto, K katana, E especial, H dash; en minúscula, recién apretado',
    cuadros: memoria.cuadros,
    eventos: memoria.eventos,
    pergaminos: resumenPergaminos(escena),
    config: { FISICA, CONFIG }
  };
}

// Al perder una vida o en el game over (si CONFIG.REGISTRO lo pide). No en las pruebas del navegador, y una sola
// descarga si las dos cosas pasan juntas (la última vida es también el game over).
let ultimaAutomatica = -Infinity;
export function descargaAutomatica(escena, motivo) {
  const { activo } = CONFIG.REGISTRO;
  if (!activo) return;
  anotar(escena, motivo === 'alGameOver' ? 'game over' : 'vida perdida', { vidas: escena.partida ? escena.partida.vidas.slice() : null });
  if (!CONFIG.REGISTRO[motivo] || window.probando || ahoraReal() - ultimaAutomatica < 3000) return;
  ultimaAutomatica = ahoraReal();
  descargarRegistro(escena);
}

export function descargarRegistro(escena) {
  const datos = armarRegistro(escena);
  const blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
  const enlace = document.createElement('a');
  const fecha = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  enlace.download = `registro_${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(fecha.getDate())}_${dos(fecha.getHours())}${dos(fecha.getMinutes())}${dos(fecha.getSeconds())}.json`;
  enlace.href = URL.createObjectURL(blob);
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  if (escena.mostrarTextoFlotante && escena.jugador) escena.mostrarTextoFlotante(escena.jugador.x, escena.jugador.y - 16, 'REGISTRO GUARDADO', '#7DD3FC');
}

function posicion(j) {
  return { x: Math.round(j.x), y: Math.round(j.y), vy: Math.round(j.body ? j.body.velocity.y : 0) };
}

function botones(input) {
  if (!input) return '';
  return [
    ['izquierda', 'I'], ['derecha', 'D'], ['arriba', 'A'], ['abajo', 'B'], ['salto', 'S']
  ].map(([k, l]) => (input[k] ? l : '')).join('')
    + (input.recienSalto ? 's' : '') + (input.recienAtaque ? 'k' : '') + (input.recienEspecial ? 'e' : '') + (input.recienDash ? 'h' : '');
}

function recortar() {
  const limite = ahoraReal() - CONFIG.REGISTRO.segundos * 1000;
  while (memoria.cuadros.length && memoria.cuadros[0][0] < limite) memoria.cuadros.shift();
}
