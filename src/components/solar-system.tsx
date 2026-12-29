import { useId } from 'react';

import { orbitOf, type Point, positionOf, type Slug, squeeze } from '@/lib/orbits';
import type { PlanetName } from '@/server/planets';

const SIZE = 480;
/** How wide each is drawn on the map. Not to scale: Mercury would be a dot nobody finds. */
const WIDTHS: Record<Slug, number> = {
  mercury: 17,
  venus: 25,
  earth: 27,
  mars: 21,
  jupiter: 52,
  saturn: 70,
  uranus: 38,
  neptune: 36,
};

/** An orbit hardly moves: drawn once for each year. */
const ring = (slug: Slug, year: number) => {
  const points = orbitOf(slug, Date.UTC(year, 0)).map((point: Point) => squeeze(point, SIZE));
  return `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
};

type Props = { planets: PlanetName[]; time: number; picked: Slug; label: string; onPick: (slug: Slug) => void };

/** The Sun and its eight, from above, on one day. */
export function SolarSystem({ planets, time, picked, label, onPick }: Props) {
  const glow = useId();
  const year = new Date(time).getUTCFullYear();
  const on = (slug: Slug) => {
    const { x, y } = squeeze(positionOf(slug, time), SIZE);
    // The server and the browser don't agree on the last decimals of a sine.
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  };
  const earth = on('earth');
  const target = on(picked);
  return (
    <svg
      viewBox={`${-SIZE - 36} ${-SIZE - 36} ${SIZE * 2 + 72} ${SIZE * 2 + 72}`}
      role="img"
      aria-label={label}
      className="block w-full select-none"
    >
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#f39a3c" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f39a3c" stopOpacity="0" />
        </radialGradient>
      </defs>
      {planets.map(({ slug, colour }) => (
        <path
          key={slug}
          d={ring(slug, year)}
          fill="none"
          stroke={slug === picked ? colour : 'currentColor'}
          strokeOpacity={slug === picked ? 1 : 0.22}
          strokeWidth={slug === picked ? 2 : 1}
        />
      ))}
      <circle r="95" fill={`url(#${glow})`} />
      <circle r="24" fill="#ffc65c" />
      {picked !== 'earth' && (
        <line
          x1={earth.x}
          y1={earth.y}
          x2={target.x}
          y2={target.y}
          stroke="currentColor"
          strokeDasharray="3 7"
          strokeLinecap="round"
          strokeWidth="1.75"
        />
      )}
      {planets.map(({ slug, name }) => {
        const { x, y } = on(slug);
        const width = WIDTHS[slug];
        return (
          // The list beside the map does the same for a keyboard.
          // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <g key={slug} transform={`translate(${x} ${y})`} onClick={() => onPick(slug)} className="cursor-pointer">
            <circle r={Math.max(width / 2, 22)} fill="transparent" />
            <image href={`/planets/${slug}.svg`} x={-width / 2} y={-width / 2} width={width} height={width} />
            <text
              y={width / 2 + 17}
              textAnchor="middle"
              fill="currentColor"
              className="map-name"
              opacity={slug === picked ? 1 : 0.7}
            >
              {name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
