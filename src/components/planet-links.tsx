'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';
import type { PlanetName } from '@/server/planets';

type Props = { planets: PlanetName[]; isHome?: boolean };

/** The eight, along the top. The one that is open has a line of its own colour over it. */
export function PlanetLinks({ planets }: Props) {
  const { t, lang } = useLanguage();
  const { planet } = useParams<{ planet?: string }>();
  return (
    <nav aria-label={t('nav.planets')} className="max-md:hidden">
      <ul className="flex justify-center md:gap-8 lg:gap-7 xl:gap-10">
        {planets.map(({ slug, name, colour }) => (
          <li key={slug} style={{ '--colour': colour } as CSSProperties}>
            <Link
              href={to(lang, `/${slug}`)}
              aria-current={planet === slug ? 'page' : undefined}
              className={cn(
                'relative flex h-14 items-start label text-[11px] leading-6.25 tracking-[1px] text-fg/75 focus-ring transition-colors before:absolute before:inset-x-0 before:top-0 before:h-1 before:scale-x-0 before:bg-(--colour) before:transition-transform hover:text-fg hover:before:scale-x-100 lg:h-21 lg:items-center',
                planet === slug && 'text-fg before:scale-x-100 max-lg:before:top-auto max-lg:before:bottom-0',
                'max-lg:before:top-auto max-lg:before:bottom-0',
              )}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
