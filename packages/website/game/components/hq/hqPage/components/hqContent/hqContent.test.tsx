import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HqContent } from './hqContent';
import type { HqContentProps } from './types';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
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
import { buildAgenda } from '@game/server/data/hub/agenda/buildAgenda';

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

function renderCentral(
  overrides: Partial<HqContentProps['snapshot']> = {},
  agenda?: HqContentProps['agenda'],
  employedOffer: HqContentProps['employedOffer'] = null
) {
  const snapshot = makeHubSnapshot({
    press: makePressView(),
    tradeProposals: makeTradeProposals(),
    job: makeJobStanding({ status: 'pressure' }),
    ...overrides,
  }) as HqContentProps['snapshot'];
  return renderInDemoLeague(
    <HqContent
      snapshot={snapshot}
      agenda={agenda ?? buildAgenda({ ...snapshot, firstGamePending: false })}
      employedOffer={employedOffer}
      readId={crypto.randomUUID()}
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
  it('has the agenda, the week card, the team card and the division table', () => {
    renderCentral();

    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument();
    expect(screen.getByTestId('week-game-card')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Your decisions' })).not.toBeInTheDocument();
    expect(screen.getByText('Team OVR')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Blue North' })).toBeInTheDocument();
  });

  it('keeps the order agenda, week card, team card, division table in the page', () => {
    renderCentral();
    const agenda = screen.getByRole('region', { name: 'This week' });
    const card = screen.getByTestId('week-game-card');
    const team = screen.getByText('Team OVR');
    const division = screen.getByRole('heading', { name: 'Blue North' });

    expect(before(agenda, card)).toBe(true);
    expect(before(card, team)).toBe(true);
    expect(before(team, division)).toBe(true);
    const [first] = screen.getAllByTestId('hq-block');
    expect(first).toHaveClass('order-1');
    expect(first).toContainElement(agenda);
  });

  it('keeps an empty agenda as the first block, above the week card', () => {
    renderCentral({}, { items: [], pendingCount: 0 });

    const agenda = screen.getByRole('region', { name: 'This week' });
    expect(agenda).toHaveTextContent('Nothing pending. Advance the week.');
    expect(screen.getAllByTestId('hq-block')[0]).toContainElement(agenda);
    expect(before(agenda, screen.getByTestId('week-game-card'))).toBe(true);
  });

  it('puts the job offer block between the agenda and the week card, only with an offer', () => {
    renderCentral({}, undefined, makeEmployedOffer());

    const blocks = screen.getAllByTestId('hq-block');
    const offer = screen.getByRole('heading', { name: 'Job offer' });
    expect(blocks).toHaveLength(5);
    expect(blocks[1]).toContainElement(offer);
    expect(blocks[1]).toHaveClass('order-2');
    expect(blocks[2]).toHaveClass('order-3');
    expect(blocks[2]).toContainElement(screen.getByTestId('week-game-card'));
    expect(before(screen.getByRole('region', { name: 'This week' }), offer)).toBe(true);
    expect(before(offer, screen.getByTestId('week-game-card'))).toBe(true);
  });

  it('shows no job offer block without an offer', () => {
    renderCentral();

    expect(screen.queryByRole('heading', { name: 'Job offer' })).not.toBeInTheDocument();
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
