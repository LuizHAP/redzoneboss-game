import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GameCard } from './gameCard';

vi.mock('@game/hooks/useHumanClubs/useHumanClubs', () => ({
  useHumanClubs: () => ({ 'team-kc': 'bia_punt' }),
}));

const team = (id: string, abbreviation: string) => ({
  id,
  abbreviation,
  city: abbreviation,
  name: abbreviation,
  primaryColor: '#000000',
  secondaryColor: '#ffffff',
});

describe('a schedule game in a league', () => {
  it("shows the username on a human's club", () => {
    render(
      <GameCard
        game={{
          id: 'g',
          homeTeam: team('team-kc', 'KC'),
          awayTeam: team('team-gb', 'GB'),
          scheduledDate: '2026-09-13',
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
        }}
      />
    );

    expect(screen.getByText('bia_punt')).toBeVisible();
    expect(screen.getAllByText(/bia_punt/)).toHaveLength(1);
  });
});
