/** A planet's three pages: what its address, its buttons and its text are called. */
export const VIEWS = [
  { view: 'overview', path: '' },
  { view: 'structure', path: '/structure' },
  { view: 'surface', path: '/surface' },
] as const;
export type View = (typeof VIEWS)[number]['view'];
export const isView = (value: string): value is View => VIEWS.some(({ view }) => view === value);

export const pathOf = (slug: string, view: View = 'overview') => `/${slug}${view === 'overview' ? '' : `/${view}`}`;

/** How wide each planet is drawn, on a phone, a tablet and a desk: the bigger, the bigger, but not to scale. */
export const SIZES: Record<string, [number, number, number]> = {
  mercury: [111, 184, 290],
  venus: [154, 253, 400],
  earth: [173, 285, 450],
  mars: [129, 213, 336],
  jupiter: [224, 369, 582],
  saturn: [256, 422, 666],
  uranus: [176, 290, 458],
  neptune: [173, 285, 450],
};
