import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HqContent } from './hqContent';
import type { HqContentProps } from './types';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import { makeNewsItem } from '@game/__tests__/mocks/newsItems';
import {
  makeDraftBlock,
  makeRenewalsBlock,
  makeTradeProposals,
} from '@game/__tests__/mocks/pendingDecisions';
import { makePressView } from '@game/__tests__/mocks/pressView';
import { renderInDemoLeague } from '@game/__tests__/utils/renderInDemoLeague';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const MOVED_HEADINGS = [
  'Around the league',
  'Around the playoffs',
  'League news',
  'Job security',
  'Trade offers',
  'Renewals',
  'Market',
  'Recent results',
  'Roster pulse',
  'Press conference',
  'Your season',
  /Draft$/,
];

function renderCentral(overrides: Partial<HqContentProps['snapshot']> = {}) {
  const snapshot = makeHubSnapshot({
    press: makePressView(),
    tradeProposals: makeTradeProposals(),
    job: makeJobStanding({ status: 'pressure' }),
    ...overrides,
  }) as HqContentProps['snapshot'];
  return renderInDemoLeague(
    <HqContent
      snapshot={snapshot}
      cardActions={{
        onOpenGame: vi.fn(),
        onAdvance: vi.fn(),
        isAdvancing: false,
        advanceMessage: '',
        failure: null,
      }}
    />
  );
}

function before(first: HTMLElement, second: HTMLElement) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe('the Central in a regular-season week', () => {
  it('has the week card, the decisions strip, the team card and the division table', () => {
    renderCentral();

    expect(screen.getByTestId('week-game-card')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your decisions' })).toBeInTheDocument();
    expect(screen.getByText('Team OVR')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Blue North' })).toBeInTheDocument();
  });

  it('keeps the order week card, strip, team card, division table in the page', () => {
    renderCentral();
    const card = screen.getByTestId('week-game-card');
    const strip = screen.getByRole('region', { name: 'Your decisions' });
    const team = screen.getByText('Team OVR');
    const division = screen.getByRole('heading', { name: 'Blue North' });

    expect(before(card, strip)).toBe(true);
    expect(before(strip, team)).toBe(true);
    expect(before(team, division)).toBe(true);
  });

  it('has four top-level blocks and no tabs', () => {
    renderCentral();

    expect(screen.getAllByTestId('hq-block')).toHaveLength(4);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows none of the blocks that moved, even with their data present', () => {
    renderCentral({
      news: [makeNewsItem(), makeNewsItem({ id: 'news-2', importance: 3 })],
      renewals: makeRenewalsBlock(),
      draft: makeDraftBlock(),
    });

    for (const name of MOVED_HEADINGS) {
      expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('region', { name: 'Your season' })).not.toBeInTheDocument();
    expect(screen.queryByText('Upcoming')).not.toBeInTheDocument();
    expect(screen.queryByText('Results')).not.toBeInTheDocument();
    expect(screen.queryByText('Packers beat Chiefs 22–14')).not.toBeInTheDocument();
  });
});
