import { notFound } from 'next/navigation';

import { PlanetView } from '@/components/planet-view';
import { isView, pathOf } from '@/lib/views';
import { metadataOf } from '@/server/metadata';
import { getPlanets } from '@/server/planets';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; planet: string; view: string }> };

const read = async (params: Props['params']) => {
  const { lang, t } = await languageOf(params);
  const { planet: slug, view } = await params;
  const planet = (await getPlanets(lang)).find((each) => each.slug === slug);
  if (!planet || !isView(view) || view === 'overview') notFound();
  return { lang, t, planet, view };
};

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t, planet, view } = await read(params);
  return metadataOf({
    lang,
    path: pathOf(planet.slug, view),
    title: t('views.title', { name: planet.name, view: t(`views.${view}`) }),
    description: planet.text[view],
  });
};

export default async function PlanetPage({ params }: Props) {
  const { lang, planet, view } = await read(params);
  return <PlanetView lang={lang} planet={planet} view={view} />;
}
