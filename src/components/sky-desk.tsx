'use client';

import { type ChangeEvent, type CSSProperties, useEffect, useState } from 'react';
import Link from 'next/link';
import { Pause, Play, RotateCcw } from 'lucide-react';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { DAY, fromEarth, KM_IN_AU, lightMinutes, nextClosest, type Slug } from '@/lib/orbits';
import { useLanguage } from '@/lib/words-context';
import type { PlanetName } from '@/server/planets';
import { Button } from '@/ui';

import { SolarSystem } from './solar-system';

/** Days that go by each second. */
const SPEEDS = [7, 30, 365];
/** The elements are good from 1800 to 2050. */
const [FIRST, LAST] = [Date.UTC(1800, 0, 1), Date.UTC(2050, 11, 31)];
const within = (time: number) => Math.min(LAST, Math.max(FIRST, time));

type Props = { planets: PlanetName[]; now: number };

/** The solar system on any day: drag the days, or let them run. */
export function SkyDesk({ planets, now }: Props) {
  const { t, lang, formats } = useLanguage();
  const [time, setTime] = useState(now);
  const [picked, setPicked] = useState<Slug>('mars');
  const [speed, setSpeed] = useState(30);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    let frame = 0;
    let last = performance.now();
    const step = (at: number) => {
      const passed = Math.min(at - last, 100);
      last = at;
      setTime((then) => within(then + (passed / 1000) * speed * DAY));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isRunning, speed]);

  const day = new Date(time).toISOString().slice(0, 10);
  const planet = planets.find(({ slug }) => slug === picked);
  const far = fromEarth(picked, time);
  // Worked out once for each day, not for each frame of the film.
  const closest = isRunning || picked === 'earth' ? null : nextClosest(picked, Date.parse(day) + DAY / 2);
  const millions = (au: number) => t('sky.millions', { value: Math.round((au * KM_IN_AU) / 1e6).toLocaleString('en') });
  const light = (au: number) => {
    const minutes = lightMinutes(au);
    return minutes < 60
      ? t('sky.minutes', { count: Math.round(minutes) })
      : t('sky.hours', { value: formats.number(minutes / 60) });
  };
  const handleDay = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const typed = Date.parse(`${target.value}T12:00Z`);
    if (Number.isNaN(typed)) return;
    setIsRunning(false);
    setTime(within(typed));
  };
  const handleYear = ({ target }: ChangeEvent<HTMLInputElement>) => {
    setIsRunning(false);
    setTime(within(now + Number(target.value) * DAY));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_21rem] lg:gap-12">
      <div>
        <SolarSystem
          planets={planets}
          time={time}
          picked={picked}
          label={t('sky.map', { date: formats.date(day) })}
          onPick={setPicked}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3 border border-border bg-surface p-3">
          <Button
            size="icon"
            aria-label={t(isRunning ? 'sky.pause' : 'sky.play')}
            onClick={() => setIsRunning(!isRunning)}
          >
            {isRunning ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </Button>
          <input
            type="date"
            aria-label={t('sky.date')}
            value={day}
            min="1800-01-01"
            max="2050-12-31"
            onChange={handleDay}
            className="h-11 border border-border-strong bg-canvas px-3 font-bold focus-ring"
          />
          <input
            type="range"
            aria-label={t('sky.slide')}
            aria-valuetext={formats.date(day)}
            min={-3653}
            max={3653}
            value={Math.round((time - now) / DAY)}
            onChange={handleYear}
            className="h-11 min-w-24 flex-1 cursor-pointer accent-accent"
          />
          <fieldset aria-label={t('sky.speed')} className="flex">
            {SPEEDS.map((each) => (
              <button
                key={each}
                type="button"
                aria-pressed={each === speed}
                onClick={() => setSpeed(each)}
                className="h-11 cursor-pointer border border-border px-3 text-sm font-bold focus-ring not-first:border-s-0 aria-pressed:bg-accent aria-pressed:text-accent-fg"
              >
                {t(`sky.each.${each}`)}
              </button>
            ))}
          </fieldset>
          <Button variant="ghost" onClick={() => setTime(now)}>
            <RotateCcw aria-hidden="true" />
            {t('sky.today')}
          </Button>
        </div>
      </div>
      <div className="flex flex-col">
        <ul>
          {planets.map(({ slug, name, colour }) => (
            <li key={slug}>
              <button
                type="button"
                aria-pressed={slug === picked}
                onClick={() => setPicked(slug)}
                className="flex h-13 w-full cursor-pointer items-center gap-4 border-b border-border px-3 text-start focus-ring transition-colors hover:bg-fg/8 aria-pressed:bg-fg/12"
              >
                <span aria-hidden="true" className="size-4 rounded-full" style={{ background: colour }} />
                <span className="label text-[13px] tracking-[1px]">{name}</span>
                <span className="ms-auto text-sm text-fg-muted tabular-nums">
                  {slug === 'earth' ? t('sky.here') : millions(fromEarth(slug, time))}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {planet && (
          <section
            style={{ '--colour': planet.colour } as CSSProperties}
            className="mt-6 border-t-4 border-(--colour) bg-surface p-5"
          >
            <h2 className="font-display text-[32px] leading-10 uppercase">{planet.name}</h2>
            {picked === 'earth' ? (
              <p className="mt-2 text-fg-muted">{t('sky.home')}</p>
            ) : (
              <>
                <p className="mt-2 leading-7">{t('sky.away', { distance: millions(far), light: light(far) })}</p>
                <p className={cn('mt-3 leading-7 text-fg-muted', !closest && 'invisible')}>
                  {closest &&
                    t('sky.closest', {
                      date: formats.date(new Date(closest)),
                      distance: millions(fromEarth(picked, closest)),
                    })}
                </p>
                {closest && (
                  <Button variant="outline" className="me-2 mt-3" onClick={() => setTime(closest)}>
                    {t('sky.go')}
                  </Button>
                )}
              </>
            )}
            <Link
              href={to(lang, `/${picked}`)}
              className="mt-3 inline-block py-2 font-bold text-accent underline underline-offset-4 focus-ring"
            >
              {t('sky.about', { name: planet.name })}
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
