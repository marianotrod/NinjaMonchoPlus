// Graficos.js
// Gráficos sueltos de public/assets/graficos: cada uno es un PNG con este nombre. Para cambiar uno, se reemplaza el archivo.
// Conviene respetar el tamaño: el cuerpo físico de los jefes sale del tamaño de su dibujo.
export const GRAFICOS = [
  'katana-corte', 'fantasma', 'lanzador',
  'proyectil', 'corazon', 'corazon-vacio', 'corazon-coop', 'mano', 'estrella', 'chispa',
  'onda', 'icono-shuriken', 'icono-bumeran', 'icono-bomba', 'pergamino', 'jefe-ogro', 'jefe-oni',
  'jefe-espectro', 'jefe-rey', 'bola-fuego', 'bola-fuegoAzul', 'bola-fuegoMagenta',
  'carta-pergamino', 'plataforma-fantasma', 'mina', 'bomba-especial', 'cuchilla', 'parry-circular',
  'llave', 'jaula', 'ItemArmaFuego', 'icono-FuegoAmarillo', 'icono-FuegoAzul'
];

// Hojas de cuadros de 16x16 en una fila. La animación usa todos los cuadros que tenga el PNG: se pueden agregar sin tocar código.
//   shuriken y bumeran: girando, dibujados yendo a la derecha (el juego los da vuelta, no los rota)
//   bomba: la mecha largando chispas
//   llama, llamaAzul y llamaMagenta: la misma llama en los tres colores de a quién daña (DIBUJOS_FUEGO)
//   Rayo: el rayo del pato azul, dibujado yendo a la derecha (el juego lo da vuelta)
export const GRAFICOS_ANIMADOS = ['llama', 'llamaAzul', 'llamaMagenta', 'flechasamurai', 'shuriken', 'bumeran', 'bomba', 'Rayo'];

// Como los animados, pero se ven una sola vez y desaparecen.
//   arma_destruccion: cuando un arma que no explota se rompe (shuriken, bumerán, cuchilla, flecha)
export const GRAFICOS_UNA_VEZ = ['arma_destruccion'];

// Hojas de cuadros de 16x16 en una fila, sin animación propia: el código elige el cuadro.
//   esqueleto: sus animaciones están en datos/Animaciones.js
//   samurai: sus animaciones están en datos/Animaciones.js
//   volador: sus animaciones están en datos/Animaciones.js
//   PatoAzul: sus animaciones están en datos/Animaciones.js
//   ArmaFuegoAmarillo, ArmaFuegoAzul y ArmaFuegoMagenta: una llama del anillo de fuego dando la vuelta entera (16 cuadros, giro antihorario;
//     en el cuadro 0 va hacia la izquierda, arriba de Moncho). El cuadro sale del lugar del círculo donde está
export const GRAFICOS_CUADROS = ['esqueleto', 'samurai', 'volador', 'PatoAzul', 'ArmaFuegoAmarillo', 'ArmaFuegoAzul', 'ArmaFuegoMagenta'];

// Como los animados, pero con cuadros de 24x24.
//   aura: la llama alrededor de un ítem lanzado. Blanca: el juego la tiñe del color de a quién daña.
export const GRAFICOS_ANIMADOS_24 = ['aura'];

// El fuego se dibuja del color de a quién daña (mundo/Peligros.js, dibujoDePeligro): naranja a los jugadores, azul a
// los demonios, magenta a todos. Sin tintes: cada color es su propio dibujo. (La amarilla del anillo es la naranja.)
export const DIBUJOS_FUEGO = {
  bola: { A_JUGADORES: 'bola-fuego', A_DEMONIOS: 'bola-fuegoAzul', A_TODOS: 'bola-fuegoMagenta' },
  llama: { A_JUGADORES: 'llama', A_DEMONIOS: 'llamaAzul', A_TODOS: 'llamaMagenta' },
  anillo: { A_JUGADORES: 'ArmaFuegoAmarillo', A_DEMONIOS: 'ArmaFuegoAzul', A_TODOS: 'ArmaFuegoMagenta' },
  // La bomba de los demonios; devuelta con el parry pasa a ser tuya. Sin el dibujo de un color, queda el que tiene
  bombaEspecial: { A_JUGADORES: 'bomba-especial', A_DEMONIOS: 'bomba-especialAzul', A_TODOS: 'bomba-especialMagenta' }
};
