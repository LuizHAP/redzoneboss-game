import type { HubSnapshot } from '@endzone/shared/types/hub';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HqContent } from './hqContent';
import type { HqContentProps } from './types';

import { makeAgenda, makeLinkItem } from '@game/__tests__/mocks/agenda';
import { makeSeasonResult } from '@game/__tests__/mocks/hubSeasonResult';
import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { renderInDemoLeague } from '@game/__tests__/utils/renderInDemoLeague';
import type { PlayoffBracketRead } from '@game/server/data/season/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const offseason: HubSnapshot['offseason'] = {
  year: 2026,
  retirements: [],
  risers: [],
  fallers: [],
};

const playoffs: HubSnapshot['playoffs'] = {
  round: 'wild_card',
  seeds: { AFC: [], NFC: [] },
  teamSeed: 1,
  teamFinish: null,
};

const bracket: PlayoffBracketRead = {
  wildCard: [],
  divisional: [],
  conference: [],
  superBowl: [],
  seeds: {},
  byes: [],
};

function renderCentral(
  overrides: Partial<HubSnapshot> = {},
  withBracket: PlayoffBracketRead | null = null
) {
  renderInDemoLeague(
    <HqContent
      snapshot={makeHubSnapshot(overrides) as HqContentProps['snapshot']}
      agenda={makeAgenda([makeLinkItem()])}
      readId={crypto.randomUUID()}
      bracket={withBracket}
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

const offseasonHeading = () => screen.queryByRole('heading', { name: 'The 2026 offseason' });
const honorsHeading = () => screen.queryByRole('heading', { name: '2026 honors' });
const pictureHeading = () => screen.queryByRole('heading', { name: 'Playoff picture' });
const bracketBlock = () => screen.queryByRole('region', { name: 'Playoff bracket' });

describe('the Central season phase blocks', () => {
  it('shows the offseason summary', () => {
    renderCentral({ offseason });
    expect(offseasonHeading()).toBeInTheDocument();
    expect(honorsHeading()).not.toBeInTheDocument();
  });

  it('shows the season honors', () => {
    renderCentral({ seasonResult: makeSeasonResult() });
    expect(honorsHeading()).toBeInTheDocument();
    expect(pictureHeading()).not.toBeInTheDocument();
  });

  it('shows the playoff picture', () => {
    renderCentral({ playoffs });
    expect(pictureHeading()).toBeInTheDocument();
    expect(bracketBlock()).not.toBeInTheDocument();
  });

  it('shows the bracket when the page read one', () => {
    renderCentral({}, bracket);
    expect(bracketBlock()).toBeInTheDocument();
  });

  it('shows none in a regular-season week', () => {
    renderCentral();
    expect(offseasonHeading()).not.toBeInTheDocument();
    expect(honorsHeading()).not.toBeInTheDocument();
    expect(pictureHeading()).not.toBeInTheDocument();
    expect(bracketBlock()).not.toBeInTheDocument();
    expect(screen.getAllByTestId('hq-block')).toHaveLength(4);
  });

  it('has eight blocks with all four, after the division table, leaving the rest in place', () => {
    renderCentral({ offseason, seasonResult: makeSeasonResult(), playoffs }, bracket);

    expect(screen.getAllByTestId('hq-block')).toHaveLength(8);
    const division = screen.getByRole('heading', { name: 'Blue North' });
    const agenda = screen.getByRole('region', { name: 'This week' });
    for (const phase of [offseasonHeading(), honorsHeading(), pictureHeading(), bracketBlock()]) {
      expect(
        Boolean(division.compareDocumentPosition(phase!) & Node.DOCUMENT_POSITION_FOLLOWING)
      ).toBe(true);
    }
    expect(
      Boolean(
        agenda.compareDocumentPosition(screen.getByTestId('week-game-card')) &
        Node.DOCUMENT_POSITION_FOLLOWING
      )
    ).toBe(true);
  });
});
