'use client';

import { useEffect, useRef, useState, useTransition } from 'react';

import { answer, ask, type Mark, play, type Question, signRound } from '@/actions/quiz';
import { cn } from '@/lib/cn';
import { useLanguage } from '@/lib/words-context';
import type { PlanetName } from '@/server/planets';
import { ActionForm, Alert, Button, Field, SubmitButton } from '@/ui';

const SECONDS = 15;
const QUESTIONS = 10;

/** Ten questions against the clock. The clock and the answers are in the database: this only shows them. */
export function Quiz({ planets, name }: { planets: PlanetName[]; name: string }) {
  const { t, formats } = useLanguage();
  const [round, setRound] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const [mark, setMark] = useState<Mark | null>(null);
  const [picked, setPicked] = useState('');
  const [marks, setMarks] = useState<boolean[]>([]);
  const [problem, setProblem] = useState('');
  const [isWaiting, wait] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  const start = () =>
    wait(async () => {
      const begun = await play();
      if ('problem' in begun) {
        setProblem(begun.problem);
        return;
      }
      setProblem('');
      setRound(begun.round);
      setQuestion(begun.question);
      setMark(null);
      setMarks([]);
      heading.current?.focus();
    });

  const choose = (choice: string) => {
    if (!question || mark || isWaiting) return;
    setPicked(choice);
    wait(async () => {
      const marked = await answer({ round, n: question.n, choice });
      if (!marked) {
        setProblem('errors.connection');
        return;
      }
      setMark(marked);
      setMarks((then) => [...then, marked.points > 0]);
    });
  };

  const next = () =>
    wait(async () => {
      const following = await ask(round);
      if (!following) {
        setProblem('errors.connection');
        return;
      }
      setQuestion(following);
      setMark(null);
      heading.current?.focus();
    });

  // When the time is up, that's an answer too.
  const late = useRef(() => {});
  useEffect(() => {
    late.current = () => choose('');
  });
  useEffect(() => {
    if (!question || mark) return;
    const timer = setTimeout(() => late.current(), question.seconds * 1000);
    return () => clearTimeout(timer);
  }, [question, mark]);

  const nameOf = (slug: string) => planets.find((planet) => planet.slug === slug)?.name ?? slug;

  if (mark?.isOver && question)
    return (
      <section className="border border-border bg-surface p-6 text-center md:p-10">
        <h2 className="font-display text-[56px] leading-16">{t('quiz.points', { count: mark.score })}</h2>
        <p className="mt-2 text-fg-muted">
          {t(mark.correct >= 8 ? 'quiz.great' : mark.correct >= 5 ? 'quiz.good' : 'quiz.again', {
            right: mark.correct,
            of: QUESTIONS,
          })}
        </p>
        <Dots marks={marks} className="mt-6 justify-center" />
        <ActionForm action={signRound} isDoneInside className="mx-auto mt-8 flex max-w-sm flex-col gap-4 text-start">
          <input type="hidden" name="round" value={round} />
          <Field
            name="name"
            required
            maxLength={24}
            defaultValue={name}
            autoComplete="nickname"
            label={t('quiz.name')}
            hint={t('quiz.nameHint')}
          />
          <SubmitButton variant="outline">{t('quiz.sign')}</SubmitButton>
        </ActionForm>
        <Button className="mt-6" disabled={isWaiting} onClick={start}>
          {t('quiz.replay')}
        </Button>
      </section>
    );

  if (!question)
    return (
      <section className="border border-border bg-surface p-6 md:p-10">
        <h2 className="font-display text-[32px] leading-10 uppercase">{t('quiz.ready')}</h2>
        <p className="mt-3 max-w-prose leading-7 text-fg-muted">{t('quiz.rules')}</p>
        {problem && (
          <div className="mt-5">
            <Alert tone="danger">{t(problem)}</Alert>
          </div>
        )}
        <Button className="mt-6" size="lg" disabled={isWaiting} onClick={start}>
          {t('quiz.start')}
        </Button>
      </section>
    );

  return (
    <section className="border border-border bg-surface p-5 md:p-10">
      <div className="flex items-center justify-between gap-4 text-sm font-bold">
        <p>{t('quiz.at', { n: question.n, of: QUESTIONS })}</p>
        <Dots marks={marks} />
      </div>
      <div aria-hidden="true" className="mt-4 h-1 bg-fg/15">
        <div
          key={question.n}
          className={cn('clock h-full origin-left bg-accent rtl:origin-right', mark && 'stopped')}
          style={{ animationDuration: `${SECONDS}s`, animationDelay: `${question.seconds - SECONDS}s` }}
        />
      </div>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-8 font-display text-[28px] leading-9 text-balance outline-none md:text-[40px] md:leading-13"
      >
        {t(`quiz.kinds.${question.kind}`)}
      </h2>
      {question.picture && (
        // oxlint-disable-next-line nextjs/no-img-element -- already the size it is shown at
        <img
          src={`/surfaces/${question.picture}.webp`}
          alt={t('quiz.picture')}
          width={176}
          height={176}
          className="mt-6 size-44 rounded-full object-cover"
        />
      )}
      <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {question.choices.map((slug) => (
          <li key={slug}>
            <button
              type="button"
              disabled={Boolean(mark) || isWaiting}
              onClick={() => choose(slug)}
              className={cn(
                'flex w-full cursor-pointer flex-col items-center gap-4 border border-border-strong p-4 focus-ring transition-colors enabled:hover:bg-fg/10 disabled:cursor-default',
                mark?.answer === slug && 'bg-success-soft border-success',
                mark && picked === slug && mark.answer !== slug && 'bg-danger-soft border-danger',
                mark && picked !== slug && mark.answer !== slug && 'opacity-45',
              )}
            >
              {!question.picture && (
                // oxlint-disable-next-line nextjs/no-img-element -- a drawing has nothing to optimise
                <img src={`/planets/${slug}.svg`} alt="" width={72} height={72} className="size-18" />
              )}
              <span className="label text-[13px] tracking-[1px]">{nameOf(slug)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="mt-6 flex min-h-11 flex-wrap items-center justify-between gap-4">
        {problem && <p className="text-danger">{t(problem)}</p>}
        {mark && (
          <>
            <p>
              {mark.points > 0
                ? t('quiz.right', { points: formats.number(mark.points) })
                : t(picked ? 'quiz.wrong' : 'quiz.late', { name: nameOf(mark.answer) })}{' '}
              <span className="text-fg-muted">{t('quiz.total', { count: mark.score })}</span>
            </p>
            <Button disabled={isWaiting} onClick={next}>
              {t('quiz.next')}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

/** How it went so far. */
function Dots({ marks, className }: { marks: boolean[]; className?: string }) {
  const { t } = useLanguage();
  return (
    <p className={cn('flex gap-1.5', className)}>
      <span className="sr-only">{t('quiz.soFar', { right: marks.filter(Boolean).length, of: marks.length })}</span>
      {Array.from({ length: QUESTIONS }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            'size-2.5 rounded-full border border-border-strong',
            marks[index] === true && 'border-success bg-success',
            marks[index] === false && 'border-danger bg-danger',
          )}
        />
      ))}
    </p>
  );
}
