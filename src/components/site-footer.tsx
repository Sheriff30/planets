import { type Lang } from '@/lib/lang';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

import { LanguageLink } from './language-link';
import { SignOutButton } from './sign-out-button';
import { ThemeToggle } from './theme-toggle';

export async function SiteFooter({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const user = await getUser();
  return (
    <footer className="border-t border-border">
      <div className="frame flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 text-sm text-fg-muted max-md:flex-col max-md:text-center">
        <p>{t('footer.sources')}</p>
        <p lang="en" dir="ltr">
          Made with love by Sherif Fouad
        </p>
        <div className="flex items-center">
          {user && !user.isGuest && <SignOutButton />}
          <LanguageLink />
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
