import type { MetadataRoute } from 'next';

import { LANGS, to } from '@/lib/lang';
import { SLUGS } from '@/lib/orbits';
import { SITE_URL } from '@/lib/site';
import { pathOf, VIEWS } from '@/lib/views';

const PATHS = ['/', ...SLUGS.flatMap((slug) => VIEWS.map(({ view }) => pathOf(slug, view))), '/sky', '/you', '/quiz'];

export default function sitemap(): MetadataRoute.Sitemap {
  return PATHS.flatMap((path) =>
    LANGS.map((lang) => ({
      url: SITE_URL + to(lang, path),
      alternates: { languages: Object.fromEntries(LANGS.map((each) => [each, SITE_URL + to(each, path)])) },
    })),
  );
}
