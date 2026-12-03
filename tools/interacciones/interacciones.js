// interacciones.js
// Página del mapa de interacciones (tools/interacciones/): lee el catálogo del juego (datos/Pergaminos.js) y lo cruza con
// lo escrito a mano en datos.js. Con el juego servido: http://localhost:5501/tools/interacciones/
import { EFECTOS, POSITIVO } from '../../datos/Pergaminos.js';
import { i18n } from '../../i18n.js';
import { COMBOS, EFECTOS_MAPA, HUECOS, SISTEMAS } from './datos.js';
import { MAXIMO, numerosDe } from './numeros.js';

const elegidos = new Map();  // id → cuántas veces (los acumulables se toman varias)
const veces = (id) => elegidos.get(id) || 0;
let sistemaActivo = null;
let busqueda = '';

const $ = (id) => document.getElementById(id);
const escapar = (texto) => String(texto).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function nombre(id) {
  const texto = i18n.t(`perg_${id}`);
  return texto.startsWith('perg_') ? id : texto;
}
const esPositivo = (id) => (EFECTOS.find(e => e.id === id) || {}).tipo === POSITIVO;
const toca = (id) => (EFECTOS_MAPA[id] ? EFECTOS_MAPA[id].toca : []);

// --- Columna izquierda ---
function dibujarSistemas() {
  $('sistemas').innerHTML = Object.entries(SISTEMAS).map(([clave, texto]) =>
    `<button class="chip ${sistemaActivo === clave ? 'activo' : ''}" data-sistema="${clave}">${escapar(texto)}</button>`).join('');
}

function dibujarLista() {
  const coincide = (e) => (!busqueda || `${e.id} ${nombre(e.id)}`.toLowerCase().includes(busqueda))
    && (!sistemaActivo || toca(e.id).includes(sistemaActivo));
  const grupo = (tipo, titulo) => {
    const filas = EFECTOS.filter(e => (e.tipo === POSITIVO) === (tipo === POSITIVO)).filter(coincide).map(e => `
      <label class="${elegidos.has(e.id) ? 'elegido' : ''}" title="${escapar(e.id)}">
        <input type="checkbox" data-id="${e.id}" ${elegidos.has(e.id) ? 'checked' : ''}>
        <span class="punto" style="background: var(--${tipo === POSITIVO ? 'positivo' : 'negativo'})"></span>
        ${escapar(nombre(e.id))}
        ${elegidos.has(e.id) && MAXIMO[e.id] ? `<span class="contador"><button data-menos="${e.id}">−</button>${veces(e.id)}<button data-mas="${e.id}">+</button></span>` : ''}
      </label>`).join('');
    return `<h2>${titulo}</h2>${filas || '<div class="vacio">Ninguno</div>'}`;
  };
  $('lista').innerHTML = grupo(POSITIVO, 'Positivos') + grupo('negativo', 'Negativos');
}

// --- Detalle ---
const enlaceId = (id) => `<a href="#" data-alternar="${id}" style="color: var(--${esPositivo(id) ? 'positivo' : 'negativo'})">${escapar(nombre(id))}</a>`;

function tarjetaCombo(combo, tipo = combo.tipo) {
  return `<div class="tarjeta ${tipo}">
    <div class="ids">${combo.ids.map(enlaceId).join(' + ')} <span class="tipo ${tipo}">${tipo}</span></div>
    ${escapar(combo.texto)}</div>`;
}

function tarjetaEfecto(id) {
  const mapa = EFECTOS_MAPA[id];
  if (!mapa) return `<div class="tarjeta"><b>${escapar(nombre(id))}</b> <span class="vacio">(sin mapear en datos.js)</span></div>`;
  const chips = mapa.toca.map(s => `<span class="chip chico">${escapar(SISTEMAS[s] || s)}</span>`).join(' ');
  // Sus números, con lo que suman los elegidos (este cuenta al menos una vez)
  const numeros = numerosDe(id, (otro) => (otro === id ? Math.max(1, veces(otro)) : veces(otro)));
  const tabla = numeros.length ? `<table class="numeros">${numeros.map(([k, v]) => `<tr><td>${escapar(k)}</td><td>${escapar(v)}</td></tr>`).join('')}</table>` : '';
  return `<div class="tarjeta ${esPositivo(id) ? 'potencia' : 'peligro'}">
    <b>${escapar(nombre(id))}</b> <span class="registro">${escapar(id)}${mapa.cuenta ? ' · el registro lo cuenta' : ''}</span>
    <div>${escapar(mapa.como)}</div>${tabla}<div style="margin-top: 4px">${chips}</div></div>`;
}

function avisos() {
  const sinMapa = EFECTOS.filter(e => !EFECTOS_MAPA[e.id]).map(e => e.id);
  const sobran = Object.keys(EFECTOS_MAPA).filter(id => !EFECTOS.some(e => e.id === id));
  const ids = [...COMBOS, ...HUECOS].flatMap(c => c.ids).filter(id => !EFECTOS.some(e => e.id === id));
  const lineas = [];
  if (sinMapa.length) lineas.push(`Pergaminos del juego sin mapear: ${sinMapa.join(', ')}`);
  if (sobran.length) lineas.push(`En datos.js pero no en el juego: ${sobran.join(', ')}`);
  if (ids.length) lineas.push(`Combos con ids que no existen: ${[...new Set(ids)].join(', ')}`);
  return lineas.length ? `<div class="aviso">${lineas.map(escapar).join('<br>')}</div>` : '';
}

function seccion(titulo, contenido) {
  return `<h2>${titulo}</h2>${contenido || '<div class="vacio">Nada</div>'}`;
}

function dibujarDetalle() {
  let html = avisos();
  const lista = [...elegidos.keys()];

  if (!lista.length && !sistemaActivo) {
    for (const tipo of ['cadena', 'peligro', 'potencia', 'contrarresta']) {
      html += seccion(`Combos: ${tipo}`, COMBOS.filter(c => c.tipo === tipo).map(c => tarjetaCombo(c)).join(''));
    }
    html += seccion('Huecos: efectos que podrían combinarse y hoy no', HUECOS.map(h => tarjetaCombo(h, 'hueco')).join(''));
    $('detalle').innerHTML = html;
    return;
  }

  if (sistemaActivo && !lista.length) {
    const ids = EFECTOS.filter(e => toca(e.id).includes(sistemaActivo)).map(e => e.id);
    html += seccion(`Tocan: ${escapar(SISTEMAS[sistemaActivo])} (${ids.length})`, ids.map(tarjetaEfecto).join(''));
    html += seccion('Combos que pasan por acá', COMBOS.filter(c => c.ids.some(id => ids.includes(id))).map(c => tarjetaCombo(c)).join(''));
    $('detalle').innerHTML = html;
    return;
  }

  html += seccion('Elegidos', lista.map(tarjetaEfecto).join(''));

  // Combos con al menos dos de los elegidos: lo que va a pasar si los tenés juntos
  const juntos = COMBOS.filter(c => c.ids.filter(id => elegidos.has(id)).length >= 2);
  html += seccion('Entre los elegidos', juntos.map(c => tarjetaCombo(c)).join(''));

  // Sin combo escrito, pero tocan lo mismo: ahí pueden aparecer cosas que nadie pensó
  const compartidos = Object.keys(SISTEMAS).map(s => [s, lista.filter(id => toca(id).includes(s))]).filter(([, ids]) => ids.length >= 2);
  html += seccion('¿Qué pasaría si...? Tocan el mismo sistema', compartidos.map(([s, ids]) =>
    `<div class="tarjeta"><div class="ids">${escapar(SISTEMAS[s])}</div>${ids.map(enlaceId).join(', ')}</div>`).join(''));

  // Combos donde falta uno: qué agregar (o evitar)
  const conUno = COMBOS.filter(c => !juntos.includes(c) && c.ids.some(id => elegidos.has(id)));
  html += seccion('Si además sale...', conUno.map(c => tarjetaCombo(c)).join(''));

  html += seccion('Huecos', HUECOS.filter(h => h.ids.some(id => elegidos.has(id))).map(h => tarjetaCombo(h, 'hueco')).join(''));
  $('detalle').innerHTML = html;
}

function dibujar() {
  dibujarSistemas();
  dibujarLista();
  dibujarDetalle();
}

function alternar(id) {
  if (elegidos.has(id)) elegidos.delete(id);
  else elegidos.set(id, 1);
  dibujar();
}

function sumar(id, cuanto) {
  const n = Math.max(0, Math.min(MAXIMO[id] || 1, veces(id) + cuanto));
  if (n) elegidos.set(id, n);
  else elegidos.delete(id);
  dibujar();
}

document.addEventListener('change', (ev) => { if (ev.target.dataset.id) alternar(ev.target.dataset.id); });
document.addEventListener('click', (ev) => {
  const objetivo = ev.target.closest('[data-alternar], [data-sistema], [data-mas], [data-menos]');
  if (!objetivo) return;
  ev.preventDefault();
  if (objetivo.dataset.mas || objetivo.dataset.menos) sumar(objetivo.dataset.mas || objetivo.dataset.menos, objetivo.dataset.mas ? 1 : -1);
  else if (objetivo.dataset.alternar) alternar(objetivo.dataset.alternar);
  else {
    sistemaActivo = sistemaActivo === objetivo.dataset.sistema ? null : objetivo.dataset.sistema;
    dibujar();
  }
});
$('buscar').addEventListener('input', (ev) => { busqueda = ev.target.value.trim().toLowerCase(); dibujarLista(); });
$('limpiar').addEventListener('click', () => { elegidos.clear(); sistemaActivo = null; dibujar(); });

dibujar();
