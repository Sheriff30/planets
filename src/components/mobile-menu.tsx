'use client';

import { useState } from 'react';
import Link from 'next/link';
import * as Radix from '@radix-ui/react-dialog';
import { ChevronRight, UserPlus, UserRound } from 'lucide-react';

import { cn } from '@/lib/cn';
import { to } from '@/lib/lang';
import { useLanguage } from '@/lib/words-context';
import type { PlanetName } from '@/server/planets';

import { TOOLS } from './tools';

type Props = { planets: PlanetName[]; user: { isGuest: boolean } | null };

/** On a phone: the planets on a sheet under the header, which stays where it is. */
export function MobileMenu({ planets, user }: Props) {
  const { t, lang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const handleLeave = () => setIsOpen(false);
  const row = 'label focus-ring flex h-16.5 items-center border-b border-fg/10 text-[15px] tracking-[1.35px]';
  return (
    <Radix.Root open={isOpen} onOpenChange={setIsOpen}>
      <Radix.Trigger aria-label={t('site.menu')} className="ms-auto -me-3 cursor-pointer p-3 focus-ring md:hidden">
        <span aria-hidden="true" className={cn('burger transition-opacity', isOpen && 'opacity-25')} />
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 top-17.25 bottom-0 z-40 overflow-y-auto bg-canvas px-6 pt-6 pb-10 outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-4 md:hidden"
        >
          <Radix.Title className="sr-only">{t('nav.planets')}</Radix.Title>
          <nav aria-label={t('nav.planets')} className="flex flex-col">
            {planets.map(({ slug, name, colour }) => (
              <Link key={slug} href={to(lang, `/${slug}`)} className={row} onClick={handleLeave}>
                <span aria-hidden="true" className="me-6 size-5 rounded-full" style={{ background: colour }} />
                {name}
                <ChevronRight aria-hidden="true" className="ms-auto size-4 opacity-40 rtl:-scale-x-100" />
              </Link>
            ))}
            {TOOLS.map(({ path, label, Icon }) => (
              <Link key={path} href={to(lang, path)} className={row} onClick={handleLeave}>
                <Icon aria-hidden="true" className="me-6 size-5" strokeWidth={1.75} />
                {t(label)}
              </Link>
            ))}
            {(!user || user.isGuest) && (
              <>
                <Link href={to(lang, '/login')} className={row} onClick={handleLeave}>
                  <UserRound aria-hidden="true" className="me-6 size-5" strokeWidth={1.75} />
                  {t('auth.login.title')}
                </Link>
                <Link href={to(lang, '/sign-up')} className={row} onClick={handleLeave}>
                  <UserPlus aria-hidden="true" className="me-6 size-5" strokeWidth={1.75} />
                  {t('auth.signUp.title')}
                </Link>
              </>
            )}
          </nav>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
