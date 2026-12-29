import { Quiz } from '@/components/quiz';
import { metadataOf } from '@/server/metadata';
import { getBoard, getNames } from '@/server/planets';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props) => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/quiz', title: t('quiz.title'), description: t('quiz.text') });
};

export default async function QuizPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const [planets, board, user] = await Promise.all([getNames(lang), getBoard(), getUser()]);
  return (
    <div className="frame pt-10 pb-16 lg:pt-14">
      <h1 className="font-display text-[40px] leading-13 uppercase md:text-[64px] md:leading-20">{t('quiz.title')}</h1>
      <p className="mt-3 mb-10 max-w-prose leading-7 text-fg-muted">{t('quiz.text')}</p>
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_20rem]">
        <Quiz planets={planets} name={user?.name.slice(0, 24) ?? ''} />
        <section aria-labelledby="board">
          <h2 id="board" className="border-b border-border pb-4 label text-[13px] tracking-[1px]">
            {t('quiz.board')}
          </h2>
          {board.length === 0 ? (
            <p className="py-6 leading-7 text-fg-muted">{t('quiz.empty')}</p>
          ) : (
            <ol>
              {board.map(({ place, name, score, correct, is_mine }) => (
                <li
                  key={place}
                  className={`flex items-center gap-4 border-b border-border px-2 py-3 ${is_mine ? 'bg-fg/12' : ''}`}
                >
                  <span className="w-6 font-display text-[22px] text-fg-muted">{place}</span>
                  <span className="min-w-0 grow">
                    <bdi className="block truncate font-bold">{name}</bdi>
                    <span className="text-sm text-fg-muted">{t('quiz.of', { right: correct })}</span>
                  </span>
                  <span className="font-display text-[22px]">{score}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
