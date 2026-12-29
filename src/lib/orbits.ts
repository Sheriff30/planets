/**
 * Where the planets are. Their orbits are ellipses that shift slowly: these are JPL's approximate elements, good to a
 * fraction of a degree from 1800 to 2050 (E. M. Standish, "Keplerian elements for approximate positions of the major planets").
 */
export const SLUGS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const;
export type Slug = (typeof SLUGS)[number];
/** In astronomical units, seen from above the Sun's north pole. */
export type Point = { x: number; y: number; z: number };

/** Size of the ellipse, how long it is, its tilt, and three angles: each in the year 2000, then what a century adds. */
type Elements = Record<'a' | 'e' | 'i' | 'L' | 'peri' | 'node', [number, number]>;
const of = (
  a: number,
  da: number,
  e: number,
  de: number,
  i: number,
  di: number,
  L: number,
  dL: number,
  peri: number,
  dPeri: number,
  node: number,
  dNode: number,
): Elements => ({
  a: [a, da],
  e: [e, de],
  i: [i, di],
  L: [L, dL],
  peri: [peri, dPeri],
  node: [node, dNode],
});
const ELEMENTS: Record<Slug, Elements> = {
  mercury: of(
    0.38709927,
    0.00000037,
    0.20563593,
    0.00001906,
    7.00497902,
    -0.00594749,
    252.2503235,
    149472.67411175,
    77.45779628,
    0.16047689,
    48.33076593,
    -0.12534081,
  ),
  venus: of(
    0.72333566,
    0.0000039,
    0.00677672,
    -0.00004107,
    3.39467605,
    -0.0007889,
    181.9790995,
    58517.81538729,
    131.60246718,
    0.00268329,
    76.67984255,
    -0.27769418,
  ),
  earth: of(
    1.00000261,
    0.00000562,
    0.01671123,
    -0.00004392,
    -0.00001531,
    -0.01294668,
    100.46457166,
    35999.37244981,
    102.93768193,
    0.32327364,
    0,
    0,
  ),
  mars: of(
    1.52371034,
    0.00001847,
    0.0933941,
    0.00007882,
    1.84969142,
    -0.00813131,
    -4.55343205,
    19140.30268499,
    -23.94362959,
    0.44441088,
    49.55953891,
    -0.29257343,
  ),
  jupiter: of(
    5.202887,
    -0.00011607,
    0.04838624,
    -0.00013253,
    1.30439695,
    -0.00183714,
    34.39644051,
    3034.74612775,
    14.72847983,
    0.21252668,
    100.47390909,
    0.20469106,
  ),
  saturn: of(
    9.53667594,
    -0.0012506,
    0.05386179,
    -0.00050991,
    2.48599187,
    0.00193609,
    49.95424423,
    1222.49362201,
    92.59887831,
    -0.41897216,
    113.66242448,
    -0.28867794,
  ),
  uranus: of(
    19.18916464,
    -0.00196176,
    0.04725744,
    -0.00004397,
    0.77263783,
    -0.00242939,
    313.23810451,
    428.48202785,
    170.9542763,
    0.40805281,
    74.01692503,
    0.04240589,
  ),
  neptune: of(
    30.06992276,
    0.00026291,
    0.00859048,
    0.00005105,
    1.77004347,
    0.00035372,
    -55.12002969,
    218.45945325,
    44.96476227,
    -0.32241464,
    131.78422574,
    -0.00508664,
  ),
};

export const DAY = 86_400_000;
export const KM_IN_AU = 149_597_870.7;
const LIGHT_KM_A_MINUTE = 299_792.458 * 60;
const NOON_2000 = Date.UTC(2000, 0, 1, 12);
const RADIANS = Math.PI / 180;

/** The angle an even motion would have reached, turned into the real one. Kepler's equation has no direct answer: this closes in on it. */
const eccentricAnomaly = (mean: number, e: number) => {
  let guess = mean + e * Math.sin(mean);
  for (let round = 0; round < 6; round += 1) guess -= (guess - e * Math.sin(guess) - mean) / (1 - e * Math.cos(guess));
  return guess;
};

const elementsAt = (slug: Slug, time: number) => {
  const centuries = (time - NOON_2000) / DAY / 36_525;
  const at = ([start, change]: [number, number]) => start + change * centuries;
  const { a, e, i, L, peri, node } = ELEMENTS[slug];
  return {
    a: at(a),
    e: at(e),
    tilt: at(i) * RADIANS,
    long: at(L) * RADIANS,
    peri: at(peri) * RADIANS,
    node: at(node) * RADIANS,
  };
};

/** From the plane of an orbit to everybody's. */
const place = ({ a, e, tilt, peri, node }: ReturnType<typeof elementsAt>, anomaly: number): Point => {
  const along = a * (Math.cos(anomaly) - e);
  const across = a * Math.sqrt(1 - e * e) * Math.sin(anomaly);
  const [w, n] = [peri - node, node];
  const [cw, sw, cn, sn, ci, si] = [Math.cos(w), Math.sin(w), Math.cos(n), Math.sin(n), Math.cos(tilt), Math.sin(tilt)];
  return {
    x: (cw * cn - sw * sn * ci) * along + (-sw * cn - cw * sn * ci) * across,
    y: (cw * sn + sw * cn * ci) * along + (-sw * sn + cw * cn * ci) * across,
    z: sw * si * along + cw * si * across,
  };
};

export const positionOf = (slug: Slug, time: number): Point => {
  const elements = elementsAt(slug, time);
  return place(elements, eccentricAnomaly((elements.long - elements.peri) % (2 * Math.PI), elements.e));
};

/** The whole ellipse, as points to draw. */
export const orbitOf = (slug: Slug, time: number, points = 120): Point[] => {
  const elements = elementsAt(slug, time);
  return Array.from({ length: points }, (_, index) => place(elements, (index / points) * 2 * Math.PI));
};

export const distanceBetween = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const fromEarth = (slug: Slug, time: number) =>
  distanceBetween(positionOf(slug, time), positionOf('earth', time));
export const lightMinutes = (au: number) => (au * KM_IN_AU) / LIGHT_KM_A_MINUTE;

/** The next day a planet stops coming nearer and starts to leave. */
export const nextClosest = (slug: Slug, from: number) => {
  // Mars takes the longest to come round: a little over two years.
  let [before, here] = [fromEarth(slug, from), fromEarth(slug, from + DAY)];
  for (let day = 2; day < 830; day += 1) {
    const after = fromEarth(slug, from + day * DAY);
    if (here < before && here <= after) return from + (day - 1) * DAY;
    [before, here] = [here, after];
  }
  return from;
};

/** The solar system is mostly nothing. Distances from the Sun are squeezed, so that all eight fit in one picture. */
export const squeeze = ({ x, y }: Pick<Point, 'x' | 'y'>, size: number) => {
  const far = Math.hypot(x, y);
  const near = size * (far / 30.4) ** 0.32;
  return { x: (x / far) * near, y: (-y / far) * near };
};
