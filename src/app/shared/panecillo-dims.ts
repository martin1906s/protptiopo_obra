/**
 * Proporciones de la Virgen del Panecillo (Quito), en metros.
 *
 * Medidas tomadas sobre el dibujo frontal de referencia del cliente
 * (figura + halo ≈ 253 px → 24,6 m, es decir ≈ 0,097 m por píxel),
 * contrastadas con las fotografías. Altura total ≈ 45 m con base
 * (Wikipedia da 41 m con base; otras fuentes, 45 m).
 *
 * Coordenadas de la figura: locales, con y = 0 en la planta de los pies,
 * x positiva a la derecha del observador, z hacia el observador.
 * Único origen de datos: el modelo 3D y el plano usan estas cifras.
 */
export const DIMS = {
  totalHeight: 45,

  /** Columna estriada (fuste) bajo el plato. */
  tower: { h: 13.0, rBase: 4.3, rTop: 4.1, flutes: 16 },

  /** Plato azul sobre la columna, donde descansa el globo. */
  plate: { r: 5.1, h: 0.7, y: 13.3 },

  /** Globo con ladrillos bajo los pies. Centro en coordenadas locales de la figura. */
  globe: { r: 3.9, centerY: -5.3 },

  /** Altura de mundo de la planta de los pies. */
  figureBaseY: 20.1,

  /** Luna creciente bajo los pies, puntas hacia arriba: radio, grosor en el centro y altura de las puntas. */
  crescent: { r: 3.4, thick: 1.4, y: 2.4, depth: 0.7 },

  /** Serpiente sobre el globo, enroscada alrededor de los pies. */
  serpent: { r: 3.0, tube: 0.55, yFrom: -2.6, yTo: 0.6, turns: 1.4 },

  /** Manto: perfil de revolución (medio ancho, altura local). */
  robe: {
    depth: 0.72,
    profile: [
      [2.3, 0], [2.1, 0.6], [2.1, 4.4], [2.1, 8.3], [2.3, 11.2], [2.5, 14.1], [2.6, 16.0], [1.6, 17.6], [0.8, 18.5],
    ] as [number, number][],
  },

  neck: { y: 18.7, r: 0.55, h: 0.9 },
  head: { y: 20.4, r: 1.26 },
  halo: { y: 22.1, r: 2.7, stars: 12, starSize: 0.42 },

  /** Ala derecha: cuelga casi vertical. Ala izquierda: corta, hacia arriba a la izquierda. */
  wingR: { root: [2.1, 17.5, -0.6] as const, tip: [4.8, 9.7, -0.8] as const, width: 3.0 },
  wingL: { root: [-3.0, 16.4, -0.6] as const, tip: [-9.0, 18.8, -0.8] as const, width: 2.5 },

  /** Brazo levantado: el codo baja y la mano abierta sube a la altura de la cabeza. */
  armUp: {
    shoulder: [-2.5, 16.0, 0.2] as const,
    elbow: [-6.4, 13.6, 0.6] as const,
    hand: [-7.4, 18.6, 0.7] as const,
  },
  /** Brazo cruzado sobre el pecho; las manos sostienen la cadena. */
  armCross: {
    shoulder: [2.4, 16.0, 0.2] as const,
    elbow: [1.3, 12.2, 1.2] as const,
    hand: [-2.4, 11.4, 1.5] as const,
  },
  /** Cadena desde las manos hasta la serpiente. */
  chain: [[-2.4, 11.0, 1.55], [-2.2, 7.5, 1.6], [-1.9, 4.0, 1.7], [-1.5, 0.6, 1.9]] as [number, number, number][],
} as const;
