'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';

import { type FormAction, readForm, typedIn } from '@/lib/form';
import { supabase } from '@/server/supabase';
import { ensureUser } from '@/server/user';

const askIn = async (round: string) => {
  const { data } = await (await supabase()).rpc('ask', { p_round: round });
  const [question] = data ?? [];
  return question
    ? {
        n: question.n,
        kind: question.kind,
        picture: question.picture || null,
        choices: question.choices,
        seconds: question.seconds_left,
      }
    : null;
};
export type Question = NonNullable<Awaited<ReturnType<typeof askIn>>>;

/** A new round and its first question, or what went wrong. A visitor needs no account: they become a guest. */
export const play = async (): Promise<{ round: string; question: Question } | { problem: string }> => {
  await ensureUser();
  const { data: round, error } = await (await supabase()).rpc('play');
  if (error) return { problem: error.code === 'P0001' ? 'errors.tooMany' : 'errors.connection' };
  const question = await askIn(round);
  return question ? { round, question } : { problem: 'errors.connection' };
};

export const ask = async (round: string) => (z.uuid().safeParse(round).success ? askIn(round) : null);

const pick = z.object({ round: z.uuid(), n: z.number().int().min(1).max(10), choice: z.string().max(20) });
/** Marks an answer. The database keeps the time and the right answers; the page only hears about them afterwards. */
export const answer = async (given: z.input<typeof pick>) => {
  const parsed = pick.safeParse(given);
  if (!parsed.success) return null;
  const { data } = await (
    await supabase()
  ).rpc('answer', { p_round: parsed.data.round, p_n: parsed.data.n, p_pick: parsed.data.choice });
  const [mark] = data ?? [];
  return mark
    ? { answer: mark.answer, points: mark.points, score: mark.score, correct: mark.correct, isOver: mark.is_over }
    : null;
};
export type Mark = NonNullable<Awaited<ReturnType<typeof answer>>>;

const NAME = z.object({ round: z.uuid(), name: z.string().trim().min(1, 'errors.required').max(24, 'errors.long') });
export const signRound: FormAction = async (_state, form) => {
  const { data, failed } = readForm(NAME, form);
  if (failed) return failed;
  const { error } = await (await supabase()).rpc('sign', { p_round: data.round, p_name: data.name });
  if (error) return { problem: 'errors.connection', values: typedIn(form) };
  refresh();
  return { done: 'quiz.signed' };
};
