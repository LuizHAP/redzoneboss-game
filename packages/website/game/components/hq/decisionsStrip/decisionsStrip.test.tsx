import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DecisionsStrip } from './decisionsStrip';
import type { DecisionsStripProps } from './types';

import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import {
  makeDraftBlock,
  makeRenewalsBlock,
  makeTradeProposals,
} from '@game/__tests__/mocks/pendingDecisions';
import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const answerPress = vi.fn();
vi.mock('@game/server/actions/answerPress', () => ({
  answerPress: (...args: unknown[]) => answerPress(...args),
}));

type Source = DecisionsStripProps['source'];

const clear: Source = {
  press: null,
  draft: null,
  tradeProposals: null,
  renewals: null,
  job: makeJobStanding(),
};

const everything: Source = {
  press: makePressView(),
  draft: makeDraftBlock({ state: 'on_clock', currentOverall: 14 }),
  tradeProposals: makeTradeProposals(),
  renewals: makeRenewalsBlock(),
  job: makeJobStanding({ status: 'pressure' }),
};

beforeEach(() => {
  trackEvent.mockClear();
  answerPress.mockReset();
});

describe('the decisions strip, a link per pending state', () => {
  it.each([
    ['draft', { draft: makeDraftBlock() }, 'Draft', '/play/draft', 'central.draft'],
    [
      'roster cut',
      { draft: makeDraftBlock({ state: 'complete', rosterOver: { active: 56, limit: 53 } }) },
      'Roster',
      '/play/roster',
      'central.roster_cut',
    ],
    [
      'trades',
      { tradeProposals: makeTradeProposals() },
      'Market',
      '/play/market?tab=trades',
      'central.trade_proposals',
    ],
    [
      'renewals',
      { renewals: makeRenewalsBlock() },
      'Renewals',
      '/play/renewals',
      'central.renewals',
    ],
    ['job', { job: makeJobStanding({ status: 'hot_seat' }) }, 'Job', '/play/job', 'central.job'],
  ] as const)('lists the %s row and counts its click', (_name, patch, label, href, feature) => {
    render(<DecisionsStrip source={{ ...clear, ...patch }} />);

    const link = screen.getByRole('link', { name: new RegExp(label) });
    expect(link).toHaveAttribute('href', href);
    expect(screen.getByText('1 waiting')).toBeInTheDocument();

    fireEvent.click(link);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature });
  });
});

describe('the decisions strip, everything pending', () => {
  it('lists the rows in the fixed order and counts them', () => {
    render(<DecisionsStrip source={everything} />);

    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('Press conference'),
      expect.stringContaining('Draft: you are on the clock'),
      expect.stringContaining('2 trade offers waiting'),
      expect.stringContaining('3 players to renew'),
      expect.stringContaining('Job: Under pressure'),
    ]);
    expect(screen.getByRole('heading', { name: 'Your decisions' })).toBeInTheDocument();
    expect(screen.getByText('5 waiting')).toBeInTheDocument();
  });

  it('drops the row and its link when its state clears', () => {
    const { rerender } = render(<DecisionsStrip source={everything} />);

    rerender(
      <DecisionsStrip
        source={{
          ...everything,
          tradeProposals: null,
          draft: makeDraftBlock({ state: 'complete' }),
        }}
      />
    );

    expect(screen.queryByRole('link', { name: /Market/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Draft/ })).not.toBeInTheDocument();
    expect(screen.getByText('3 waiting')).toBeInTheDocument();
  });

  it('keeps the answered press row but stops counting it', async () => {
    answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
    render(<DecisionsStrip source={everything} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer here' }));

    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));

    expect(await screen.findByText('4 waiting')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Press conference answered')).toBeInTheDocument());
  });
});

describe('the decisions strip, the refreshed snapshot after an answer', () => {
  it('keeps the answered press row, its effect panel and the count when the press leaves the rows', async () => {
    answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
    const { rerender } = render(<DecisionsStrip source={everything} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer here' }));
    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));
    await screen.findByText('Press conference answered');

    rerender(<DecisionsStrip source={{ ...everything, press: makeAnsweredPressView() }} />);

    expect(screen.getByText('Press conference answered')).toBeInTheDocument();
    expect(screen.getByText('Locker room')).toBeVisible();
    expect(screen.getByText('4 waiting')).toBeInTheDocument();
  });
});

describe('the decisions strip, the press answer after closing the row', () => {
  it('keeps the effect panel and no answer buttons when the row is hidden and shown again', async () => {
    answerPress.mockResolvedValue({ ok: true, data: makeAnsweredPressView() });
    render(<DecisionsStrip source={everything} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer here' }));
    fireEvent.click(screen.getByRole('button', { name: /Demanding/ }));
    await screen.findByText('Press conference answered');

    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show' }));

    expect(screen.getByText('Locker room')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Confident/ })).not.toBeInTheDocument();
  });
});

describe('the decisions strip, nothing pending', () => {
  it('says so in one quiet line', () => {
    render(<DecisionsStrip source={clear} />);

    expect(screen.getByText('Nothing waiting on you this week')).toBeInTheDocument();
    expect(screen.getByText('All clear')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your decisions' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('counts an answered question as no decision', () => {
    render(<DecisionsStrip source={{ ...clear, press: makeAnsweredPressView() }} />);

    expect(screen.getByText('All clear')).toBeInTheDocument();
  });
});
