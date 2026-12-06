// numeros.js
// Los números de cada pergamino, leídos del juego (config.js y las armas), con lo que suman los elegidos.
// veces(id) dice cuántas veces está elegido un pergamino (los acumulables se pueden tomar varias).
import { CONFIG, FISICA } from '../../config.js';
import { ARMAS } from '../../entidades/Armas.js';
import { SEGUNDOS_PERGAMINO, TOPE_TIEMPO_EXTRA } from '../../datos/Pergaminos.js';

// Cuántas veces se puede elegir cada uno en la página (los que no están: una)
export const MAXIMO = {
  iman: CONFIG.IMAN.length, rebotes: 5, escudo: 5, vidaExtra: 5, rebotesEnemigos: 5, trampasAlAzar: 5,
  masTiempo: TOPE_TIEMPO_EXTRA / SEGUNDOS_PERGAMINO, menosTiempo: TOPE_TIEMPO_EXTRA / SEGUNDOS_PERGAMINO,
  dobleSalto: 2, dash: 2, caidaPesada: 2, wallJump: 2, boulder: 2
};

const pct = (p) => `${Math.round(p * 100)} %`;
const ms = (t) => (t >= 1000 ? `${t / 1000} s` : `${t} ms`);
const conPergamino = (base, extra, unidad = '') => (extra ? `${base}${unidad} + ${extra} = ${base + extra}${unidad}` : `${base}${unidad}`);

// La probabilidad de los pergaminos de fuego se multiplica con "el fuego se propaga mejor"
const fuego = (veces) => (veces('fuegoPropaga') ? CONFIG.FUEGO_PROPAGA.frecuencia : 1);

function arma(id, veces) {
  const a = ARMAS[id];
  const extra = veces('rebotes');
  const filas = [
    ['Munición', a.municion],
    ['Rebotes', a.rebotes === Infinity ? 'sin límite (el pergamino no le suma)' : conPergamino(a.rebotes, extra)],
    ['Entre tiros', ms(a.cooldown)]
  ];
  if (a.velocidad) filas.push(['Velocidad', `${a.velocidad} px/s`]);
  if (a.duracion) filas.push(['Dura', ms(a.duracion)]);
  if (a.velocidadVuelta) filas.push(['Ida / vuelta', `${ms(a.duracionIda)} / ${a.velocidadVuelta} px/s`]);
  if (a.espera) filas.push(['Explota a los', ms(a.espera)], ['Radio', `${a.radio} px`]);
  if (a.carga && a.carga.activa) filas.push(['Distancia', `toque ${pct(a.carga.minimo)}, cargada ${pct(a.carga.maximo)} (en ${ms(a.carga.tiempo)})`]);
  if (veces('municionGratis')) filas.push(['Tiro gratis', pct(CONFIG.PROB_MUNICION_GRATIS)]);
  return filas;
}

function itemsLetales(veces) {
  const { rebotes, duracion, activo } = FISICA.itemLetal;
  if (!activo) return [['Ítems empujados', 'letales siempre (FISICA.itemLetal apagado)']];
  const extra = veces('rebotes');
  const { rompeEn } = FISICA.itemLetal;
  return [['Ítems empujados letales', `${conPergamino(rebotes, extra)} rebotes o ${ms(duracion * (1 + extra / Math.max(1, rebotes)))}`],
    ['Ítem empujado se rompe', rompeEn ? `a los ${rompeEn} choques` : 'nunca']];
}

const HABILIDAD = {
  dobleSalto: (n) => [['Nivel', n], ...(n >= 2 ? [['Pasarela', `${CONFIG.PLATAFORMA_ANCHO} tiles, ${ms(CONFIG.PLATAFORMA_DURACION)}`]] : [])],
  dash: (n) => [['Nivel', n], ...(n >= 2 ? [['Nivel 2', 'katanazo y parry durante el dash']] : [])],
  caidaPesada: (n) => [['Nivel', n], ['Onda al caer', `radio ${FISICA.caidaPesada.radio.join('–')} px según la caída (${FISICA.caidaPesada.altura.join('–')} px)`], ...(n >= 2 ? [['Bolas celestes', `3 rebotes, ${ms(CONFIG.BOLA_CELESTE_DURACION)}`]] : [])],
  wallJump: (n) => [['Nivel', n], ...(n >= 2 ? [['Nivel 2', 'intocable mientras salta de la pared']] : [])],
  boulder: (n) => [['Nivel', n], ...(n >= 2 ? [['Nivel 2', 'los demonios salen disparados']] : [])]
};

const NUMEROS = {
  rebotes: (v) => [['Tus armas', `+${v('rebotes')} rebote(s)`], ...itemsLetales(v)],
  shuriken: (v) => arma('shuriken', v),
  bumeran: (v) => arma('bumeran', v),
  bomba: (v) => [...arma('bomba', v), ...itemsLetales(v)],
  katanaLarga: (v) => [['Alcance extra', `+${FISICA.katanaExtra} px adelante`], ...itemsLetales(v)],
  katanaAlta: (v) => [['Alto extra', `+${FISICA.katanaExtra} px arriba`], ...itemsLetales(v)],
  katanaAtrae: () => {
    const { distancia, velocidad, pergamino } = FISICA.atraccionKatana;
    return [['Se acerca desde', `${distancia} → ${pergamino.distancia} px`], ['A', `${velocidad} px/s, en cualquier dirección`]];
  },
  parry360: () => [['Radio del parry', `${FISICA.radioParry360} px alrededor`]],
  parryDevuelve: (v) => [['Vuelve', CONFIG.PARRY_DEVUELVE.velocidad === 1 ? 'a la misma velocidad' : `${CONFIG.PARRY_DEVUELVE.velocidad}× la velocidad`],
    ['Rebotes del tiro devuelto', v('rebotes') || 0]],
  parryRecarga: () => [['Chance de munición', pct(CONFIG.PROB_PARRY_RECARGA)]],
  municionGratis: () => [['Chance de tiro gratis', pct(CONFIG.PROB_MUNICION_GRATIS)]],
  proyectilesBuscan: () => {
    const { radio, giro, cono } = CONFIG.PROYECTILES_BUSCAN;
    return [['Busca a', `${radio} px, ±${cono}° adelante`], ['Gira', `${giro}°/s como máximo`]];
  },
  iman: (v) => {
    const nivel = CONFIG.IMAN[Math.min(v('iman'), CONFIG.IMAN.length) - 1];
    return [['Nivel', `${v('iman')} de ${CONFIG.IMAN.length}`], ['Radio', `${nivel.radio} px`], ['Fuerza', `${nivel.fuerza} px/s²`]];
  },
  anilloFuego: () => {
    const { prob, municion, radio, duracion, cooldown } = CONFIG.ANILLO_FUEGO;
    return [['Chance por moneda', `${pct(prob)} (una vez por nivel)`], ['Tiros', municion], ['Radio', `${radio} px`],
      ['Dura', ms(duracion)], ['Entre tiros', ms(cooldown)]];
  },
  fuegoAzul: (v) => [['Llama dura', ms(CONFIG.DURACION_LLAMA * (v('fuegoPropaga') ? CONFIG.FUEGO_PROPAGA.vida : 1))],
    ['A los demonios', 'golpe: aturde en la Recolección, mata en la Cacería'],
    ...(v('llamaBola') ? [['Al apagarse escupe bola azul', pct(Math.min(1, CONFIG.PROB_LLAMA_BOLA * fuego(v)))]] : [])],
  proyectilDejaBola: (v) => [['Llama dura', ms(CONFIG.DURACION_LLAMA * (v('fuegoPropaga') ? CONFIG.FUEGO_PROPAGA.vida : 1))], ['Cuándo', 'primer toque con el piso']],
  saltoPisoton: () => [['Rebote alto', `${Math.round(-FISICA.pisoton * FISICA.rebote.factor)} → al menos ${-FISICA.pisotonSaltado} px/s`]],
  escudo: (v) => [['Escudos', v('escudo')]],
  vidaExtra: (v) => [['Vidas', conPergamino(CONFIG.VIDAS_INICIALES, v('vidaExtra'))]],
  masTiempo: (v) => tiempo(v),
  menosTiempo: (v) => tiempo(v),
  furiaTemporal: () => [['Furia dura', ms(CONFIG.DURACION_FURIA)]],
  rebotesEnemigos: (v) => [['Rebotes de tiros enemigos', v('rebotesEnemigos')]],
  explotanAlMorir: () => [['La bomba explota a los', ms(CONFIG.ESPERA_BOMBA_FURIOSO)]],
  minas: () => [['Chance por moneda', pct(CONFIG.PROB_MINA)]],
  bombasEspeciales: () => [['Chance por moneda', pct(CONFIG.PROB_BOMBA_ESPECIAL)], ['Explota a los', ms(CONFIG.ESPERA_BOMBA_ESPECIAL)]],
  trampasAlAzar: (v) => [['Bloques trampa por nivel', v('trampasAlAzar')]],
  trampaSeExtiende: () => [['Cada trampa contagia', `una vez cada ${ms(CONFIG.ESPERA_EXTENSION_TRAMPA)}`], ['La nueva espera', ms(CONFIG.ESPERA_EXTENSION_TRAMPA)]],
  llamaBola: (v) => [['Chance al apagarse', pct(Math.min(1, CONFIG.PROB_LLAMA_BOLA * fuego(v)))], ['Llama dura', ms(CONFIG.DURACION_LLAMA * (v('fuegoPropaga') ? CONFIG.FUEGO_PROPAGA.vida : 1))]],
  bolaExtra: (v) => [['Chance de bola extra', pct(Math.min(1, CONFIG.PROB_BOLA_EXTRA * fuego(v)))]],
  fuegoPropaga: () => [['Escupe', `${CONFIG.FUEGO_PROPAGA.frecuencia}× más seguido`], ['Llamas duran', `${CONFIG.FUEGO_PROPAGA.vida}× (${ms(CONFIG.DURACION_LLAMA * CONFIG.FUEGO_PROPAGA.vida)})`]],
  fantasmaRapido: () => [['Fantasma', '2× más rápido']],
  cadena: () => [['Carta trabada', ms(CONFIG.SALA_CADENA)]],
  ...Object.fromEntries(Object.entries(HABILIDAD).map(([id, f]) => [id, (v) => f(v(id))]))
};

function tiempo(v) {
  const extra = Math.max(-TOPE_TIEMPO_EXTRA, Math.min(TOPE_TIEMPO_EXTRA, (v('masTiempo') - v('menosTiempo')) * SEGUNDOS_PERGAMINO));
  const total = Math.max(CONFIG.TIEMPO_MINIMO, CONFIG.TIEMPO_RECOLECCION + extra);
  return [['Recolección', `${CONFIG.TIEMPO_RECOLECCION} s ${extra >= 0 ? '+' : '-'} ${Math.abs(extra)} s = ${total} s`], ['Por pergamino', `±${SEGUNDOS_PERGAMINO} s (tope ±${TOPE_TIEMPO_EXTRA} s)`]];
}

export const numerosDe = (id, veces) => (NUMEROS[id] ? NUMEROS[id](veces) : []);
