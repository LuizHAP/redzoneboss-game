import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GameCard } from './gameCard';

const PACKERS = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  conference: 'NFC',
  division: 'North',
};
const COLTS = {
  id: 'team-ind',
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
  conference: 'AFC',
  division: 'South',
};

function gameStoredFor(scheduledDate: string, status: 'scheduled' | 'completed') {
  return {
    id: 'game-1',
    homeTeamId: PACKERS.id,
    awayTeamId: COLTS.id,
    homeTeam: PACKERS,
    awayTeam: COLTS,
    scheduledDate,
    week: 2,
    status,
    homeScore: status === 'completed' ? 24 : 0,
    awayScore: status === 'completed' ? 17 : 0,
  };
}

beforeEach(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

// West of UTC the card read a game stored for Sep 14 as "Sun, Sep 13 @ 9:00 PM": the date was taken
// in the browser's zone, and the zone's offset from midnight showed as a kickoff time.
describe("the schedule's game card in UTC-3", () => {
  it('reads the stored day, like the Central, with no time', () => {
    render(<GameCard game={gameStoredFor('2026-09-14T00:00:00.000Z', 'scheduled')} />);

    const card = screen.getByTestId('game-card');
    expect(card).toHaveTextContent('Mon Sep 14');
    expect(card.textContent).not.toMatch(/\d{1,2}:\d{2}\s?[AP]M/);
  });

  it('reads the stored day for a completed game', () => {
    render(<GameCard game={gameStoredFor('2026-09-14T00:00:00.000Z', 'completed')} />);

    expect(screen.getByTestId('game-card')).toHaveTextContent('Mon Sep 14');
  });
});
