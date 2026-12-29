import { describe, expect, it } from 'vitest';

import { ageOn, jumpOn, weightOn } from './elsewhere';
import { DAY, distanceBetween, fromEarth, lightMinutes, nextClosest, positionOf, SLUGS, squeeze } from './orbits';

const SUN = { x: 0, y: 0, z: 0 };
/** The angle between two planets, as seen from here. */
const apart = (a: 'jupiter' | 'saturn', b: 'jupiter' | 'saturn', time: number) => {
  const earth = positionOf('earth', time);
  const toward = (slug: typeof a) => {
    const { x, y, z } = positionOf(slug, time);
    const far = distanceBetween({ x, y, z }, earth);
    return [(x - earth.x) / far, (y - earth.y) / far, (z - earth.z) / far];
  };
  const [one, two] = [toward(a), toward(b)];
  return (Math.acos(one.reduce((sum, part, index) => sum + part * (two[index] ?? 0), 0)) * 180) / Math.PI;
};

describe('the sky, against days that happened', () => {
  it('has Jupiter and Saturn meet on 21 December 2020', () =>
    expect(apart('jupiter', 'saturn', Date.UTC(2020, 11, 21, 18))).toBeLessThan(0.25));

  it('has Mars nearer than ever on 27 August 2003', () => {
    expect(fromEarth('mars', Date.UTC(2003, 7, 27, 10))).toBeCloseTo(0.3727, 3);
    const day = nextClosest('mars', Date.UTC(2003, 5, 1));
    expect(Math.abs(day - Date.UTC(2003, 7, 27))).toBeLessThan(2 * DAY);
  });

  it('has the Earth nearest the Sun early in January', () => {
    const far = (month: number) => distanceBetween(positionOf('earth', Date.UTC(2026, month, 3)), SUN);
    expect(far(0)).toBeCloseTo(0.9833, 3);
    expect(far(6)).toBeCloseTo(1.0167, 3);
  });

  it('takes sunlight eight minutes and a bit to get here', () => expect(lightMinutes(1)).toBeCloseTo(8.317, 2));

  it('draws the planets in their order, inside the picture', () => {
    const far = SLUGS.map((slug) => {
      const { x, y } = squeeze(positionOf(slug, Date.UTC(2026, 5, 1)), 480);
      return Math.hypot(x, y);
    });
    expect(far).toEqual(far.toSorted((a, b) => a - b));
    expect(Math.max(...far)).toBeLessThanOrEqual(480);
  });
});

describe('somebody, elsewhere', () => {
  const mars = { gravity: 3.71, revolution: 1.88, revolutionUnit: 'years' };

  it('weighs less on Mars, and jumps higher', () => {
    expect(weightOn(70, mars)).toBeCloseTo(26.5, 1);
    expect(jumpOn(mars)).toBeCloseTo(1.19, 2);
  });

  it('has fewer birthdays there', () => {
    const { years, next } = ageOn(Date.UTC(2000, 0, 1), Date.UTC(2020, 0, 1), mars);
    expect(years).toBeCloseTo(10.64, 1);
    expect(new Date(next).getUTCFullYear()).toBe(2020);
  });
});
