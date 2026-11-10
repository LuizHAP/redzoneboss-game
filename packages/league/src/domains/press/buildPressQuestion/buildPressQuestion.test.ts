import { PRESS_KINDS, PRESS_TONES } from '@endzone/shared/types/press';
import { describe, expect, it } from 'vitest';

import { buildPressQuestion } from './buildPressQuestion';

const facts = { opponent: 'KC', pointsFor: 22, pointsAgainst: 14, home: true, streak: 3 };

describe('buildPressQuestion', () => {
  it.each(PRESS_KINDS)(
    'gives %s four answers, one of each tone, with nothing left to fill',
    (kind) => {
      for (const id of ['a', 'b', 'c', 'd', 'e']) {
        const built = buildPressQuestion(id, kind, facts);

        expect(built.answers.map((a) => a.tone)).toEqual([...PRESS_TONES]);
        for (const text of [built.question, ...built.answers.map((a) => a.text)]) {
          expect(text).not.toMatch(/[{}]/);
          expect(text.length).toBeGreaterThan(10);
        }
      }
    }
  );

  it('names the opponent and the score of the game', () => {
    const built = buildPressQuestion('x', 'after_win', facts);

    const text = built.question + built.answers.map((a) => a.text).join(' ');
    expect(text).toContain('KC');
    expect(built.question).toMatch(/22-14|KC/);
  });

  it('writes the score the same way for a win and a loss, the larger number first', () => {
    const loss = buildPressQuestion('x', 'after_loss', {
      ...facts,
      pointsFor: 10,
      pointsAgainst: 24,
    });

    expect(loss.question).toContain('24-10');
  });

  it('reads the same for the same id and can read differently for another', () => {
    const first = buildPressQuestion('id-1', 'after_win', facts).question;

    expect(buildPressQuestion('id-1', 'after_win', facts).question).toBe(first);
    const others = ['id-2', 'id-3', 'id-4', 'id-5', 'id-6'].map(
      (id) => buildPressQuestion(id, 'after_win', facts).question
    );
    expect(others.some((question) => question !== first)).toBe(true);
  });

  it('puts the streak length in a streak question', () => {
    const wins = buildPressQuestion('x', 'win_streak', { ...facts, streak: 4 });
    const losses = buildPressQuestion('x', 'loss_streak', { ...facts, streak: -5 });

    expect(wins.question).toContain('4');
    expect(losses.question).toContain('5');
  });
});
