import { notFound } from 'next/navigation';

import { PlanetView } from '@/components/planet-view';
import { metadataOf } from '@/server/metadata';
import { getPlanets } from '@/server/planets';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return {
    ...metadataOf({ lang, path: '/', title: t('site.name'), description: t('site.description') }),
    title: { absolute: `${t('site.name')} · ${t('site.line')}` },
  };
};

/** The first of the eight. */
export default async function HomePage({ params }: Props) {
  const { lang } = await languageOf(params);
  const [first] = await getPlanets(lang);
  if (!first) notFound();
  return <PlanetView lang={lang} planet={first} view="overview" />;
}
