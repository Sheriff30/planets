import { Elsewhere } from '@/components/elsewhere';
import { metadataOf } from '@/server/metadata';
import { getPlanets } from '@/server/planets';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/you', title: t('you.title'), description: t('you.text') });
};

export default async function YouPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const planets = (await getPlanets(lang)).map(({ slug, name, colour, gravity, revolution, revolutionUnit }) => ({
    slug,
    name,
    colour,
    gravity,
    revolution,
    revolutionUnit,
  }));
  // oxlint-disable-next-line react/purity -- today, for this request
  const now = Date.now();
  return (
    <div className="frame pt-10 pb-16 lg:pt-14">
      <h1 className="font-display text-[40px] leading-13 uppercase md:text-[64px] md:leading-20">{t('you.title')}</h1>
      <p className="mt-3 mb-10 max-w-prose leading-7 text-fg-muted">{t('you.text')}</p>
      <Elsewhere planets={planets} now={now} />
    </div>
  );
}
