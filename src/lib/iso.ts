/**
 * Isometric projection for the SVG illustrations. x runs down-right, y runs
 * down-left and z runs up; one unit is one SVG unit along each axis.
 */
const COS = 0.866;
const SIN = 0.5;

/** 3D point → "x,y" for an SVG points attribute */
export const iso = (x: number, y: number, z = 0) =>
  `${((x - y) * COS).toFixed(2)},${((x + y) * SIN - z).toFixed(2)}`;

/** SVG transforms that lay flat 2D artwork onto a face of the isometric world */
export const PLANE = {
  /** On the ground: artwork x → world x, artwork y → world y */
  ground: `matrix(${COS} ${SIN} ${-COS} ${SIN} 0 0)`,
  /** On the front-left wall: artwork x → world x, artwork y → down */
  left: `matrix(${COS} ${SIN} 0 1 0 0)`,
};

/** SVG transform that moves artwork to a world position */
export const at = (x: number, y: number, z = 0) => `translate(${iso(x, y, z)})`;
