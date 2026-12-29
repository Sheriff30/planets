'use client';

import { signOut } from '@/actions/auth';
import { useLanguage } from '@/lib/words-context';
import { Button } from '@/ui';

/** On a phone, where the header has no room for the account's menu. */
export function SignOutButton() {
  const { t, lang } = useLanguage();
  return (
    <form action={signOut} className="md:hidden">
      <input type="hidden" name="lang" value={lang} />
      <Button type="submit" variant="ghost">
        {t('account.signOut')}
      </Button>
    </form>
  );
}
