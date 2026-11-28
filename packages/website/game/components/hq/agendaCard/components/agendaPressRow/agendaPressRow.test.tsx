import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AgendaPressRow } from './agendaPressRow';

import { makePressItem } from '@game/__tests__/mocks/agenda';
import { makeAnsweredPressView } from '@game/__tests__/mocks/pressView';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const answerPress = vi.fn();
vi.mock('@game/server/actions/answerPress', () => ({
  answerPress: (...args: unknown[]) => answerPress(...args),
}));

function rowElement(answered: boolean, onAnswered: () => void) {
  return (
    <ul>
      <AgendaPressRow
        item={makePressItem()}
        position={1}
        itemCount={3}
        answered={answered}
        onAnswered={onAnswered}
      />
    </ul>
  );
}

function renderRow(answered = false, onAnswered = vi.fn()) {
  return render(rowElement(answered, onAnswered));
}

beforeEach(() => {
  trackEvent.mockClear();
  answerPress.mockReset();
});

describe('the press row of the agenda', () => {
  it('opens the question and the four answers in place on Answer', () => {
    renderRow();
    const toggle = screen.getByRole('button', { name: 'Answer' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Confident/ })).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/You beat the Chiefs/)).toBeInTheDocument();
    ['Confident', 'Humble', 'Demanding', 'Evasive'].forEach((tone) =>
      expect(screen.getByRole('button', { name: new RegExp(tone) })).toBeInTheDocument()
    );
  });

  it('answers through the action, shows the effect and tells the card', async () => {
    answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
    const onAnswered = vi.fn();
    renderRow(false, onAnswered);
    fireEvent.click(screen.getByRole('button', { name: 'Answer' }));

    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));

    expect(answerPress).toHaveBeenCalledWith({ questionId: 'press-1', tone: 'demanding' });
    await waitFor(() => expect(onAnswered).toHaveBeenCalled());
    expect(screen.getByText('Locker room')).toBeInTheDocument();
  });

  it('reads as answered and offers Show and Hide once answered', () => {
    renderRow(true);

    expect(screen.getByText('Press conference answered')).toBeInTheDocument();
    expect(screen.getByText('Its effect is on the Job page')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByRole('button', { name: 'Hide' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('counts the question as shown once', () => {
    const { rerender } = renderRow();
    rerender(rowElement(false, vi.fn()));

    const calls = trackEvent.mock.calls.filter(([name]) => name === 'press_question_viewed');
    expect(calls).toEqual([['press_question_viewed', { kind: 'after_win' }]]);
  });
});

describe('the press row of the agenda, the opened event', () => {
  const openedCalls = () => trackEvent.mock.calls.filter(([name]) => name === 'agenda_item_opened');

  it('sends agenda_item_opened once when the unanswered question opens', () => {
    renderRow();
    const toggle = screen.getByRole('button', { name: 'Answer' });

    fireEvent.click(toggle);
    fireEvent.click(toggle);

    expect(openedCalls()).toEqual([
      ['agenda_item_opened', { item: 'press', position: 1, item_count: 3 }],
    ]);
  });

  it('sends nothing on Show after the answer', () => {
    renderRow(true);

    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(openedCalls()).toEqual([]);
  });
});
