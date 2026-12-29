import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { answer, play } from '@/actions/quiz';
import { renderWith } from '@/testing/render';

import { Quiz } from './quiz';

vi.mock('@/actions/quiz', () => ({ play: vi.fn(), ask: vi.fn(), answer: vi.fn(), signRound: vi.fn() }));
const PLANETS = [
  { slug: 'mars' as const, name: 'Mars', colour: '#f00' },
  { slug: 'venus' as const, name: 'Venus', colour: '#ff0' },
];
const QUESTION = { n: 1, kind: 'hottest', picture: null, choices: ['mars', 'venus'], seconds: 15 };

describe('the quiz', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(play).mockResolvedValue({ round: 'r', question: QUESTION });
  });

  it('asks, takes one answer, and says which was right', async () => {
    vi.mocked(answer).mockResolvedValue({ answer: 'venus', points: 0, score: 0, correct: 0, isOver: false });
    const { person } = renderWith(<Quiz planets={PLANETS} name="" />);
    await person.click(screen.getByRole('button', { name: 'Start' }));
    await person.click(await screen.findByRole('button', { name: 'Mars' }));
    expect(answer).toHaveBeenCalledWith({ round: 'r', n: 1, choice: 'mars' });
    expect(await screen.findByText(/It was Venus/)).toBeTruthy();
    await person.click(screen.getByRole('button', { name: 'Venus' }));
    expect(answer).toHaveBeenCalledTimes(1);
  });

  it('ends with the score, and a place for a name', async () => {
    vi.mocked(answer).mockResolvedValue({ answer: 'venus', points: 90, score: 640, correct: 9, isOver: true });
    const { person } = renderWith(<Quiz planets={PLANETS} name="Omar" />);
    await person.click(screen.getByRole('button', { name: 'Start' }));
    await person.click(await screen.findByRole('button', { name: 'Venus' }));
    expect(await screen.findByText('640 points')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>(/Your name/).value).toBe('Omar');
  });

  it('says so when it can’t start', async () => {
    vi.mocked(play).mockResolvedValue({ problem: 'errors.tooMany' });
    const { person } = renderWith(<Quiz planets={PLANETS} name="" />);
    await person.click(screen.getByRole('button', { name: 'Start' }));
    expect(await screen.findByText(/thirty rounds/)).toBeTruthy();
  });
});
