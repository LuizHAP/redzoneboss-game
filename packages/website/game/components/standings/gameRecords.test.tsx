import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameRecords } from './gameRecords';

const PACKERS = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: null,
};
const COLTS = {
  id: 'team-ind',
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
  logoUrl: null,
};

beforeEach(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

// West of UTC the Games tab read a game stored for Sep 14 as "Sun, Sep 13", the day before.
describe("the standings' Games tab in UTC-3", () => {
  it('reads the stored day, like the Central', () => {
    render(
      <GameRecords
        games={[
          {
            gameId: 'game-1',
            homeTeamId: PACKERS.id,
            awayTeamId: COLTS.id,
            homeScore: 24,
            awayScore: 17,
            week: 2,
            scheduledDate: '2026-09-14T00:00:00.000Z',
            status: 'completed',
            quarter: 4,
            timeRemaining: null,
            seasonId: 'season-2026',
            homeTeam: PACKERS,
            awayTeam: COLTS,
          },
        ]}
      />
    );

    expect(screen.getByText('Mon Sep 14')).toBeInTheDocument();
  });
});
