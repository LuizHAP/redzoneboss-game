import type { PressAnswered, PressView } from '@endzone/shared/types/press';

export function makePressView(overrides: Partial<PressView> = {}): PressView {
  return {
    id: 'press-1',
    status: 'pending',
    kind: 'after_win',
    week: 8,
    question: 'You beat the Chiefs 22-14 at Lambeau Field. What do you tell the fans?',
    answers: [
      { tone: 'confident', text: 'We are the best team in this division, and tonight showed it.' },
      { tone: 'humble', text: 'Kansas City is a tough team. We got some breaks.' },
      {
        tone: 'demanding',
        text: 'A win is not enough. Players who do not give full effort will not play.',
      },
      { tone: 'evasive', text: 'One game at a time. We will watch the film and move on.' },
    ],
    answered: null,
    ...overrides,
  };
}

export function makeAnsweredPressView(
  answered: Partial<PressAnswered> = {},
  overrides: Partial<PressView> = {}
): PressView {
  const base = makePressView();
  return {
    ...base,
    status: 'answered',
    answered: {
      tone: 'demanding',
      text: base.answers[2]!.text,
      effect: { owner: 2, fans: -1, lockerRoom: -2 },
      repeats: 0,
      factor: 1,
      ...answered,
    },
    ...overrides,
  };
}
