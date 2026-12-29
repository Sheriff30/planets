'use client';

import { type CSSProperties, useState } from 'react';

import { ageOn, jumpOn, weightOn } from '@/lib/elsewhere';
import { useLanguage } from '@/lib/words-context';
import type { Planet } from '@/server/planets';
import { CONTROL } from '@/ui';

type Props = {
  planets: Pick<Planet, 'slug' | 'name' | 'colour' | 'gravity' | 'revolution' | 'revolutionUnit'>[];
  now: number;
};

/** What somebody would weigh, and how old they'd be, on each of the eight. Nothing they type leaves the page. */
export function Elsewhere({ planets, now }: Props) {
  const { t, formats } = useLanguage();
  const [kilos, setKilos] = useState('70');
  const [born, setBorn] = useState('1995-06-15');
  const weight = Number(kilos) > 0 && Number(kilos) < 700 ? Number(kilos) : null;
  const birth = Date.parse(`${born}T12:00Z`);
  const isBorn = birth < now && birth > Date.UTC(1900, 0, 1);
  return (
    <>
      <div className="grid max-w-xl gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('you.weight')}
          <input
            type="number"
            inputMode="decimal"
            min={1}
            max={699}
            step="any"
            value={kilos}
            onChange={({ target }) => setKilos(target.value)}
            className={CONTROL}
          />
          {!weight && <span className="text-danger">{t('you.weightWrong')}</span>}
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t('you.born')}
          <input
            type="date"
            min="1900-01-01"
            max={new Date(now).toISOString().slice(0, 10)}
            value={born}
            onChange={({ target }) => setBorn(target.value)}
            className={CONTROL}
          />
          {!isBorn && <span className="text-danger">{t('you.bornWrong')}</span>}
        </label>
      </div>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {planets.map((planet) => {
          const age = isBorn ? ageOn(birth, now, planet) : null;
          return (
            <li
              key={planet.slug}
              style={{ '--colour': planet.colour } as CSSProperties}
              className="relative overflow-hidden border border-border bg-surface p-5"
            >
              {/* oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise */}
              <img
                src={`/planets/${planet.slug}.svg`}
                alt=""
                width={96}
                height={96}
                className="absolute -end-5 -top-5 size-24"
              />
              <h2 className="label text-[13px] tracking-[1px]">{planet.name}</h2>
              <p className="mt-6 font-display text-[40px] leading-12">
                {weight ? t('you.kilos', { value: formats.number(weightOn(weight, planet)) }) : '–'}
              </p>
              <p className="mt-1 text-fg-muted">
                {t('you.jump', { value: jumpOn(planet).toFixed(jumpOn(planet) < 1 ? 2 : 1) })}
              </p>
              <p className="mt-5 border-t border-border pt-4 font-bold">
                {age ? t('you.age', { value: age.years.toFixed(age.years < 10 ? 2 : 1) }) : '–'}
              </p>
              <p className="mt-1 min-h-12 text-sm leading-6 text-fg-muted">
                {age && t('you.next', { date: formats.date(new Date(age.next)) })}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
