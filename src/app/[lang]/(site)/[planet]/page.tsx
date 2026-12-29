import { notFound } from 'next/navigation';

import { PlanetView } from '@/components/planet-view';
import { metadataOf } from '@/server/metadata';
import { getPlanets } from '@/server/planets';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; planet: string }> };

const read = async (params: Props['params']) => {
  const { lang } = await languageOf(params);
  const { planet: slug } = await params;
  const planet = (await getPlanets(lang)).find((each) => each.slug === slug);
  if (!planet) notFound();
  return { lang, planet };
};

export const generateMetadata = async ({ params }: Props) => {
  const { lang, planet } = await read(params);
  return metadataOf({ lang, path: `/${planet.slug}`, title: planet.name, description: planet.text.overview });
};

export default async function PlanetPage({ params }: Props) {
  const { lang, planet } = await read(params);
  return <PlanetView lang={lang} planet={planet} view="overview" />;
}
