// Fases.js
// Qué vale en cada fase del nivel. El resto del código consulta esta tabla en lugar de preguntar en qué fase está.
// La protección es de cada personaje: normal (un golpe le saca vida), invulnerable (se lo puede aturdir, pero no recibe
// daño) o intocable (no le pasa nada). La fase le da una a los ninjas y otra a los enemigos ('ninjas', 'enemigos');
// el estado de cada uno puede subirla (Ninja.proteccion, Enemigo.proteccion). El Resolvedor solo mira esa protección
export const PROTECCION = { NORMAL: 'normal', INVULNERABLE: 'invulnerable', INTOCABLE: 'intocable' };
export const RECOMIENZO = { NIVEL: 'nivel', FASE: 'fase' };

const { NORMAL, INVULNERABLE, INTOCABLE } = PROTECCION;
const { NIVEL, FASE } = RECOMIENZO;

const BASE = {
  jugable: false,               // Corren el ninja, los enemigos y los golpes
  ninjas: INTOCABLE,            // Protección de los ninjas en esta fase (PROTECCION)
  enemigos: INVULNERABLE,       // Protección de los enemigos en esta fase: normal, pierden vida; invulnerables, solo se aturden
  hayTalismanes: false,         // Se juntan talismanes: caen, se recogen y se pierden con los golpes
  aparecenEnemigos: false,      // Aparecen enemigos por tiempo
  cuentaBajas: false,           // Matar enemigos acerca el fin de la fase
  invocaAyudantes: false,       // El jefe puede invocar enemigos
  escupeFuego: false,           // Los tiles de fuego escupen bolas
  brilloInmortal: false,        // El contorno verde de los invulnerables se apaga con los talismanes juntados
  soloBasico: false,            // Sin movimientos especiales ni armas (la sala de pergaminos)
  terminaConElTiempo: false,    // Al llegar a cero termina, sin fantasma (la sala)
  // Al acabarse el tiempo aparecen los fantasmas y nadie reaparece. Esto es lo que se repite si no queda nadie en pie.
  recomienzoPorFantasma: null
};

const REGLAS = {
  intro: { ...BASE, jugable: true, ninjas: INVULNERABLE, brilloInmortal: true },
  recoleccion: {
    ...BASE, jugable: true, ninjas: INVULNERABLE, hayTalismanes: true, aparecenEnemigos: true, escupeFuego: true,
    recomienzoPorFantasma: NIVEL, brilloInmortal: true
  },
  transicion: { ...BASE, jugable: true, enemigos: NORMAL },
  sala: { ...BASE, jugable: true, soloBasico: true, terminaConElTiempo: true },
  caceria: { ...BASE, jugable: true, enemigos: NORMAL, ninjas: NORMAL, cuentaBajas: true, escupeFuego: true, recomienzoPorFantasma: FASE },
  // Gimnasio (?debug&gimnasio): se juega sin reloj ni fin; los golpes aturden y los enemigos se pueden matar
  gimnasio: { ...BASE, jugable: true, enemigos: NORMAL, ninjas: INVULNERABLE, escupeFuego: true },
  gimnasioVida: { ...BASE, jugable: true, enemigos: NORMAL, ninjas: NORMAL, escupeFuego: true },
  jefe: { ...BASE, jugable: true, enemigos: NORMAL, ninjas: NORMAL, invocaAyudantes: true, escupeFuego: true, recomienzoPorFantasma: NIVEL }
};

export const reglasDe = (fase) => REGLAS[fase] ?? BASE;
