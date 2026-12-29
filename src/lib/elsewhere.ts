import { DAY } from './orbits';

const EARTH_GRAVITY = 9.8;
/** How high an ordinary jump goes at home, in metres. */
const JUMP = 0.45;
export type World = { gravity: number; revolution: number; revolutionUnit: string };

export const yearInDays = ({ revolution, revolutionUnit }: Omit<World, 'gravity'>) =>
  revolutionUnit === 'years' ? revolution * 365.25 : revolution;
export const weightOn = (kilos: number, { gravity }: Pick<World, 'gravity'>) => (kilos * gravity) / EARTH_GRAVITY;
export const jumpOn = ({ gravity }: Pick<World, 'gravity'>) => (JUMP * EARTH_GRAVITY) / gravity;

/** How many of its years somebody has lived, and the day of their next birthday there. */
export const ageOn = (born: number, now: number, world: Omit<World, 'gravity'>) => {
  const year = yearInDays(world) * DAY;
  const years = (now - born) / year;
  return { years, next: born + (Math.floor(years) + 1) * year };
};
