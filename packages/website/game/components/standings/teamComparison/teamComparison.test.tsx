import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TeamComparison } from './teamComparison';

const STATS = {
  wins: 1,
  losses: 1,
  ties: 0,
  pointsFor: 41,
  pointsAgainst: 41,
  divisionRank: 2,
  conferenceRank: 7,
};
const PACKERS = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC',
  division: 'North',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  stats: STATS,
};
const COLTS = {
  id: 'team-ind',
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  conference: 'AFC',
  division: 'South',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
  stats: STATS,
};

beforeEach(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

// West of UTC the head-to-head list read a game stored for Sep 14 as "9/13/2026", the day before,
// in a format of its own.
describe("the Compare tab's head-to-head list in UTC-3", () => {
  it("reads the stored day in the Central's format", () => {
    render(
      <TeamComparison
        team1={PACKERS}
        team2={COLTS}
        headToHead={{
          team1Wins: 1,
          team2Wins: 0,
          ties: 0,
          games: [
            {
              id: 'game-1',
              homeTeamId: PACKERS.id,
              awayTeamId: COLTS.id,
              homeScore: 24,
              awayScore: 17,
              scheduledDate: '2026-09-14T00:00:00.000Z',
              status: 'completed',
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Mon Sep 14')).toBeInTheDocument();
  });
});
