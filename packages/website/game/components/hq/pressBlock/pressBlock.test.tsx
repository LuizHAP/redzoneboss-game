import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PressBlock } from './pressBlock';

import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const answerPress = vi.fn();
vi.mock('@game/server/actions/answerPress', () => ({
  answerPress: (...args: unknown[]) => answerPress(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
  answerPress.mockReset();
});

describe('the Central press block, pending', () => {
  it('shows the kind, the week and the question without a card of its own', () => {
    render(<PressBlock press={makePressView()} />);

    expect(screen.queryByText('Press conference')).not.toBeInTheDocument();
    expect(screen.queryByText('Decision')).not.toBeInTheDocument();
    expect(screen.getByText('After a win')).toBeInTheDocument();
    expect(screen.getByText('After Week 8')).toBeInTheDocument();
    expect(screen.getByText(/You beat the Chiefs/)).toBeInTheDocument();
  });

  it('offers four tones with their texts and shows no effect before the answer', () => {
    render(<PressBlock press={makePressView()} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual([
      expect.stringMatching(/^Confident/),
      expect.stringMatching(/^Humble/),
      expect.stringMatching(/^Demanding/),
      expect.stringMatching(/^Evasive/),
    ]);
    expect(screen.queryAllByText(/^[+-]?\d+$/)).toEqual([]);
    expect(screen.getByText(/The effect shows after you answer/)).toBeInTheDocument();
    expect(screen.queryByText('Owner')).not.toBeInTheDocument();
  });

  it('sets the question in the body font', () => {
    render(<PressBlock press={makePressView()} />);

    expect(screen.getByText(/You beat the Chiefs/).className).not.toContain('font-display');
  });

  it('sends the tone chosen, locks the buttons meanwhile and shows the effect', async () => {
    let finish: (value: unknown) => void = () => {};
    answerPress.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const onAnswered = vi.fn();
    render(<PressBlock press={makePressView()} onAnswered={onAnswered} />);

    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));

    expect(answerPress).toHaveBeenCalledWith({ questionId: 'press-1', tone: 'demanding' });
    await waitFor(() =>
      screen.getAllByRole('button').forEach((button) => expect(button).toBeDisabled())
    );

    finish({ ok: true, data: makeAnsweredPressView({ repeats: 1, factor: 0.6 }) });

    expect(await screen.findByText('+2')).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.getByText('-1')).toBeInTheDocument();
    expect(screen.getByText('-2')).toBeInTheDocument();
    expect(screen.getByText(/cut to 60%/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'press_conference' });
    expect(onAnswered).toHaveBeenCalledWith('press-1');
  });

  it('shows a short error and keeps the question open when the answer fails', async () => {
    answerPress.mockResolvedValue({ ok: false, error: 'failed' });
    render(<PressBlock press={makePressView()} />);

    fireEvent.click(screen.getByRole('button', { name: /Humble/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The answer could not be sent');
    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(trackEvent).not.toHaveBeenCalledWith('feature_used', expect.anything());
  });

  it("shows the action's own message for a refusal", async () => {
    answerPress.mockResolvedValue({
      ok: false,
      error: 'career_dismissed',
      message: 'You were dismissed: pick an offer first',
    });
    render(<PressBlock press={makePressView()} />);

    fireEvent.click(screen.getByRole('button', { name: /Humble/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You were dismissed');
  });
});

describe('the Central press block, answered', () => {
  it('shows the answer chosen and its effect instead of the buttons', () => {
    render(<PressBlock press={makeAnsweredPressView()} />);

    expect(screen.getByText(/A win is not enough/)).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText(/A win is not enough/)).toBeInTheDocument();
    expect(screen.getByText('Locker room')).toBeInTheDocument();
    expect(screen.queryByText(/Unanswered, it expires/)).not.toBeInTheDocument();
  });

  it('names the week before the first game', () => {
    render(<PressBlock press={makePressView({ kind: 'first_game', week: 0 })} />);

    expect(screen.getByText('Before the first game')).toBeInTheDocument();
    expect(screen.getByText('Before Week 1')).toBeInTheDocument();
  });
});
