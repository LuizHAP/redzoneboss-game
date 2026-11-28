import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AgendaCard } from './agendaCard';

import { makeAgenda, makeLinkItem, makePressItem } from '@game/__tests__/mocks/agenda';
import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';
import type { Agenda } from '@game/server/data/hub/agenda/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const answerPress = vi.fn();
vi.mock('@game/server/actions/answerPress', () => ({
  answerPress: (...args: unknown[]) => answerPress(...args),
}));

const jobItem = makeLinkItem({
  type: 'job',
  title: 'Job: Under pressure',
  cta: 'Job',
  to: '/play/job',
});
const withPress = makeAgenda([makePressItem(), makeLinkItem(), jobItem]);
const withoutPress = makeAgenda([makeLinkItem(), jobItem]);

const firstRead = crypto.randomUUID();

function card(agenda: Agenda, readId = firstRead) {
  return <AgendaCard agenda={agenda} week={7} readId={readId} />;
}

const openedCalls = () => trackEvent.mock.calls.filter(([name]) => name === 'agenda_item_opened');

async function answer() {
  fireEvent.click(screen.getByRole('button', { name: 'Answer' }));
  fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));
  await screen.findByText('Press conference answered');
}

beforeEach(() => {
  trackEvent.mockClear();
  answerPress.mockReset();
  answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
});

describe('the agenda card, the press answered in place', () => {
  it('stops counting the press at once and shows its effect', async () => {
    render(card(withPress));
    expect(screen.getByText('3 pending')).toBeInTheDocument();

    await answer();

    expect(screen.getByText('2 pending')).toBeInTheDocument();
    expect(screen.getByText('Locker room')).toBeVisible();
  });

  it('keeps the effect and no answer buttons when the row is hidden and shown again', async () => {
    render(card(withPress));
    await answer();

    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByText('Locker room')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confident/ })).not.toBeInTheDocument();
  });
});

describe('the agenda card, a new read', () => {
  it('drops the answered row when a new read has no press conference', async () => {
    const { rerender } = render(card(withPress));
    await answer();

    rerender(card(withoutPress, crypto.randomUUID()));

    expect(screen.queryByText('Press conference answered')).not.toBeInTheDocument();
    expect(screen.queryByText('Locker room')).not.toBeInTheDocument();
    expect(screen.getByText('2 pending')).toBeInTheDocument();
  });

  it('opens a new question closed and counts its opening again', () => {
    const { rerender } = render(card(withPress));
    fireEvent.click(screen.getByRole('button', { name: 'Answer' }));
    const next = makePressItem(makePressView({ id: 'press-2' }));

    rerender(card(makeAgenda([next, makeLinkItem(), jobItem]), crypto.randomUUID()));

    const toggle = screen.getByRole('button', { name: 'Answer' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(openedCalls()).toHaveLength(2);
  });
});

describe('the agenda card, positions after the answer', () => {
  it('counts the rows as the pill does, without the answered press', async () => {
    render(card(withPress));
    await answer();
    trackEvent.mockClear();

    fireEvent.click(screen.getByRole('link', { name: 'Market' }));

    expect(openedCalls()).toEqual([
      ['agenda_item_opened', { item: 'trades', position: 1, item_count: 2 }],
    ]);
  });
});
