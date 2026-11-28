import type { HubWeekCard } from '@endzone/shared/types/hub';
import { screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { HqContent } from './hqContent';
import type { HqContentProps } from './types';

import { hubTeams, makeHubGame, makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { makeJobStanding } from '@game/__tests__/mocks/jobStanding';
import { makeRenewalsBlock, makeTradeProposals } from '@game/__tests__/mocks/pendingDecisions';
import { makePressView } from '@game/__tests__/mocks/pressView';
import { renderInDemoLeague, withCityOnlyTeams } from '@game/__tests__/utils/renderInDemoLeague';
import { buildAgenda } from '@game/server/data/hub/agenda/buildAgenda';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const REAL_NICKNAMES = Object.values(hubTeams).map((team) => team.name);

function renderDemoHq(weekCard?: HubWeekCard) {
  const real = makeHubSnapshot({
    ...(weekCard ? { weekCard } : {}),
    press: makePressView({ question: 'You beat Kansas City 22-14. What do you tell the fans?' }),
    tradeProposals: makeTradeProposals(),
    renewals: makeRenewalsBlock(),
    job: makeJobStanding({ status: 'hot_seat' }),
  });
  const snapshot = withCityOnlyTeams({
    ...real,
    team: { ...real.team, stadium: { name: 'Fox River Field', capacity: 81441 } },
  }) as HqContentProps['snapshot'];
  renderInDemoLeague(
    <HqContent
      snapshot={snapshot}
      agenda={buildAgenda({ ...snapshot, firstGamePending: false })}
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
  return document.body.textContent ?? '';
}

function expectNoRealMarks(text: string) {
  for (const nickname of REAL_NICKNAMES) {
    expect(text).not.toMatch(new RegExp(`\\b${nickname}\\b`));
  }
  expect(text).not.toMatch(/\b(AFC|NFC|NFL)\b/);
  expect(text).not.toContain('Green Bay Green Bay');
}

describe('HQ with the demo league', () => {
  it('shows game day with city-only teams and the demo conference', () => {
    const text = renderDemoHq();

    expectNoRealMarks(text);
    expect(screen.getByText('Blue · North Division')).toBeInTheDocument();
    expect(screen.getByText('in Blue North')).toBeInTheDocument();
    expect(screen.getByText('2nd in Blue North')).toBeInTheDocument();
    expect(screen.getByText('Blue North')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'Green Bay' }).length).toBeGreaterThan(0);
  });

  it('shows the agenda without real nicknames or conference names', () => {
    const text = renderDemoHq();

    const agenda = screen.getByRole('region', { name: 'This week' });
    expect(agenda).toHaveTextContent('Week 7 game');
    expect(agenda).toHaveTextContent('New Orleans, 1:00 PM');
    expect(text).toContain('2 trade offers waiting');
    expectNoRealMarks(agenda.textContent ?? '');
    expectNoRealMarks(text);
  });

  it('tells the week result and the next game without nicknames', () => {
    const text = renderDemoHq({
      state: 'weekDone',
      game: makeHubGame(7, 'GB', 'NO', 'completed', [27, 20]),
      nextGame: makeHubGame(8, 'CHI', 'GB'),
      strength: null,
      offWeek: null,
      advance: { week: 7, label: 'Advance to week 8' },
    });

    expectNoRealMarks(text);
    expect(screen.getByText('Green Bay beat New Orleans 27–20')).toBeInTheDocument();
    expect(screen.getByText('Up next').parentElement).toHaveTextContent('@ Chicago');
  });

  it('places the team in the demo conference when no games are left', () => {
    const text = renderDemoHq({
      state: 'noGames',
      game: null,
      nextGame: null,
      strength: null,
      offWeek: null,
      advance: null,
    });

    expectNoRealMarks(text);
    expect(text).toContain('2nd in the Blue North');
  });
});
