import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { getNames } from '@/server/planets';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

import { AccountMenu } from './account-menu';
import { MobileMenu } from './mobile-menu';
import { PlanetLinks } from './planet-links';
import { TOOLS } from './tools';

export async function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const [user, planets] = await Promise.all([getUser(), getNames(lang)]);
  return (
    <header className="relative z-30 border-b border-border bg-canvas/0">
      <a href="#main" className="sr-only z-50 bg-surface p-3 focus-ring focus:not-sr-only focus:absolute">
        {t('site.skip')}
      </a>
      <div className="relative flex h-17 items-center px-6 md:h-38.75 md:flex-col md:px-8 md:pt-8 lg:h-21 lg:flex-row lg:pt-0">
        <Link
          href={to(lang, '/')}
          className="font-display text-[28px] leading-9 tracking-[-1.05px] text-fg uppercase focus-ring rtl:tracking-normal"
        >
          {t('site.name')}
        </Link>
        <ul className="flex gap-1 max-lg:absolute max-lg:start-7 max-lg:top-8 max-md:hidden lg:ms-6">
          {TOOLS.map(({ path, label, Icon }) => (
            <li key={path}>
              <Link
                href={to(lang, path)}
                title={t(label)}
                className="flex h-9 items-center gap-2 px-2 label text-[11px] tracking-[1px] text-fg/75 focus-ring transition-colors hover:text-fg"
              >
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                <span className="max-[90rem]:sr-only">{t(label)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="max-lg:mt-8 lg:ms-auto">
          <PlanetLinks planets={planets} />
        </div>
        <div className="account max-lg:absolute max-lg:end-10 max-lg:top-8 max-md:hidden lg:ms-6">
          <AccountMenu user={user} />
        </div>
        <MobileMenu planets={planets} user={user} />
      </div>
    </header>
  );
}
