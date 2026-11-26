import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PressDecisionRow } from './pressDecisionRow';

import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';
import type { PressDecisionRow as PressRow } from '@game/lib/career/decisionRows/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const answerPress = vi.fn();
vi.mock('@game/server/actions/answerPress', () => ({
  answerPress: (...args: unknown[]) => answerPress(...args),
}));

function makeRow(): PressRow {
  return {
    id: 'press',
    title: 'Press conference',
    detail: 'Expires when your next game is played',
    tone: 'bad',
    press: makePressView(),
  };
}

function renderRow(answered = false, onAnswered = vi.fn()) {
  return render(
    <ul>
      <PressDecisionRow row={makeRow()} answered={answered} onAnswered={onAnswered} />
    </ul>
  );
}

beforeEach(() => {
  trackEvent.mockClear();
  answerPress.mockReset();
});

describe('the press row of the decisions strip', () => {
  it('opens the question and the four answers in place', () => {
    renderRow();
    const toggle = screen.getByRole('button', { name: 'Answer here' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: /Confident/ })).not.toBeInTheDocument();

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/You beat the Chiefs/)).toBeInTheDocument();
    expect(screen.getByText('After a win')).toBeInTheDocument();
    ['Confident', 'Humble', 'Demanding', 'Evasive'].forEach((tone) =>
      expect(screen.getByRole('button', { name: new RegExp(tone) })).toBeInTheDocument()
    );
  });

  it('answers, sends the events, shows the effect and tells the strip', async () => {
    answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
    const onAnswered = vi.fn();
    renderRow(false, onAnswered);
    fireEvent.click(screen.getByRole('button', { name: 'Answer here' }));

    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));

    expect(answerPress).toHaveBeenCalledWith({ questionId: 'press-1', tone: 'demanding' });
    await waitFor(() => expect(onAnswered).toHaveBeenCalledWith('press-1'));
    expect(screen.getByText('Locker room')).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'press_conference' });
  });

  it('keeps the answers and shows a short error when the answer fails', async () => {
    answerPress.mockResolvedValue({ ok: false, error: 'failed' });
    renderRow();
    fireEvent.click(screen.getByRole('button', { name: 'Answer here' }));

    fireEvent.click(screen.getByRole('button', { name: /Humble/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The answer could not be sent. Try again.'
    );
    expect(screen.getByRole('button', { name: /Evasive/ })).toBeInTheDocument();
  });

  it('reads as answered and offers Show and Hide once answered', () => {
    renderRow(true);

    expect(screen.getByText('Press conference answered')).toBeInTheDocument();
    expect(screen.getByText(/Its effect is on the Job page/)).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Show' });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('counts the question as shown once', () => {
    const { rerender } = renderRow();
    rerender(
      <ul>
        <PressDecisionRow row={makeRow()} answered={false} onAnswered={vi.fn()} />
      </ul>
    );

    const calls = trackEvent.mock.calls.filter(([name]) => name === 'press_question_viewed');
    expect(calls).toEqual([['press_question_viewed', { kind: 'after_win' }]]);
  });
});
