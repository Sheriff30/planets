import type { CSSProperties } from 'react';
import Link from 'next/link';
import { SquareArrowOutUpRight } from 'lucide-react';

import { cn } from '@/lib/cn';
import { type Lang, to } from '@/lib/lang';
import { pathOf, type View, VIEWS } from '@/lib/views';
import { getPlanets, type Planet } from '@/server/planets';
import { languageOf } from '@/server/words';

import { PlanetKeys } from './planet-keys';
import { PlanetPicture } from './planet-picture';

type Props = { lang: Lang; planet: Planet; view: View };

export async function PlanetView({ lang, planet, view }: Props) {
  const { t, formats } = await languageOf(Promise.resolve({ lang }));
  const { slug, name, colour, text, source, rotation, rotationUnit, revolution, revolutionUnit, radius, celsius } =
    planet;
  const around = (await getPlanets(lang)).map((each) => each.slug);
  const index = around.indexOf(slug);
  // Two decimals matter here: 0.99 days is not one.
  const exact = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
  const facts = [
    { label: 'facts.rotation', value: t(`facts.${rotationUnit}`, { value: exact.format(rotation) }) },
    { label: 'facts.revolution', value: t(`facts.${revolutionUnit}`, { value: exact.format(revolution) }) },
    { label: 'facts.radius', value: t('facts.km', { value: exact.format(radius) }) },
    { label: 'facts.temperature', value: `\u2066${formats.number(celsius)}°C\u2069` },
  ];
  return (
    <article className="planet-page" style={{ '--colour': colour } as CSSProperties}>
      <PlanetKeys before={`/${around.at(index - 1)}`} after={`/${around[(index + 1) % around.length]}`} />
      <nav
        aria-label={t('views.phone', { name })}
        className="tabs flex justify-between border-b border-border px-5 md:hidden"
      >
        {VIEWS.map((each) => (
          <Link
            key={each.view}
            href={to(lang, pathOf(slug, each.view))}
            scroll={false}
            aria-current={each.view === view ? 'page' : undefined}
            className={cn(
              'relative flex h-12.75 min-w-20 items-center justify-center pt-0.5 label text-[9px] tracking-[1.93px] focus-ring',
              each.view === view
                ? 'after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:bg-(--colour)'
                : 'text-fg/60',
            )}
          >
            {t(`views.short.${each.view}`)}
          </Link>
        ))}
      </nav>
      <div className="planet-place">
        <PlanetPicture slug={slug} name={name} view={view} />
      </div>
      <div className="planet-text max-md:text-center">
        <h1 className="font-display text-[40px] leading-13 uppercase md:text-[48px] md:leading-15.5 lg:text-[80px] lg:leading-26">
          {name}
        </h1>
        <p className="mt-4 min-h-27.5 text-[11px] leading-5.5 md:mt-6 lg:mt-5.75 lg:min-h-37.5 lg:text-[14px] lg:leading-6.25 rtl:text-[13px] rtl:lg:text-[15px]">
          {text[view]}
        </p>
        <p className="mt-8 text-[12px] leading-6.25 text-fg/60 lg:mt-6 lg:text-[14px]">
          {t('views.source')}{' '}
          <a
            href={source[view]}
            className="inline-flex items-center gap-1.5 font-bold underline underline-offset-2 focus-ring transition-colors hover:text-fg"
          >
            {t('views.wikipedia')}
            <SquareArrowOutUpRight aria-hidden="true" className="size-3" />
          </a>
        </p>
      </div>
      <nav aria-label={t('views.desk', { name })} className="planet-views flex-col gap-4 max-md:hidden md:flex">
        {VIEWS.map((each, place) => (
          <Link
            key={each.view}
            href={to(lang, pathOf(slug, each.view))}
            scroll={false}
            aria-current={each.view === view ? 'page' : undefined}
            className={cn(
              'flex h-10 items-center border px-5 label text-[9px] tracking-[1.93px] focus-ring transition-colors lg:h-12 lg:px-6 lg:text-[12px] lg:tracking-[2.57px]',
              each.view === view ? 'border-(--colour) bg-(--colour) text-white' : 'border-border hover:bg-fg/20',
            )}
          >
            <span aria-hidden="true" className="w-8 opacity-50 lg:w-12.75">
              0{place + 1}
            </span>
            {t(`views.${each.view}`)}
          </Link>
        ))}
      </nav>
      <dl className="planet-facts">
        {facts.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-center justify-between border border-border max-md:h-12 max-md:px-6 md:flex-col md:items-start md:justify-start md:px-3.75 md:pt-4 lg:px-5.75 lg:pt-5.5"
          >
            <dt className="label text-[8px] leading-4 tracking-[0.73px] text-fg/60 lg:text-[11px] lg:leading-6.25 lg:tracking-[1px] rtl:text-[11px] rtl:lg:text-[13px]">
              {t(label)}
            </dt>
            <dd className="font-display text-[20px] leading-6.5 tracking-[-0.75px] uppercase md:mt-1.5 md:text-[24px] md:leading-7.75 lg:mt-1 lg:text-[40px] lg:leading-13 lg:tracking-[-1.5px] rtl:tracking-normal">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
