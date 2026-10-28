import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { YourGame } from './yourGame';

import { scheduleGame, scheduleTeam } from '@game/__tests__/mocks/scheduleGames';

const packers = scheduleTeam('team-gb', 'Packers');
const chiefs = scheduleTeam('team-kc', 'Chiefs');

function played(homeScore: number, awayScore: number) {
  return {
    ...scheduleGame('g1', packers, chiefs, 8),
    scheduledDate: '2026-10-26T00:00:00.000Z',
    status: 'completed' as const,
    homeScore,
    awayScore,
  };
}

beforeEach(() => {
  vi.stubEnv('TZ', 'America/Sao_Paulo');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('YourGame', () => {
  it('shows both teams with home and away, the date and the stadium', () => {
    render(<YourGame game={played(22, 14)} teamId="team-gb" weekLabel="Week 8" />);

    const block = screen.getByTestId('your-game');
    expect(within(block).getByText('Your game · Week 8')).toBeInTheDocument();
    expect(within(block).getByText('Mon Oct 26 · Lambeau Field')).toBeInTheDocument();
    expect(within(block).getByText('Chiefs').nextSibling).toHaveTextContent('Away');
    expect(within(block).getByText('Packers').nextSibling).toHaveTextContent('Home');
  });

  it.each([
    [22, 14, 'Final · W'],
    [14, 22, 'Final · L'],
    [17, 17, 'Final · T'],
  ])('reads %i-%i at home as "%s"', (home, away, label) => {
    render(<YourGame game={played(home, away)} teamId="team-gb" weekLabel="Week 8" />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('reads the result from the away side when the player is away', () => {
    render(<YourGame game={played(22, 14)} teamId="team-kc" weekLabel="Week 8" />);

    expect(screen.getByText('Final · L')).toBeInTheDocument();
  });

  it('shows no score before kickoff', () => {
    render(
      <YourGame game={scheduleGame('g1', packers, chiefs, 8)} teamId="team-gb" weekLabel="Week 8" />
    );

    const block = screen.getByTestId('your-game');
    expect(within(block).getByText('Scheduled')).toBeInTheDocument();
    expect(within(block).queryByText('0')).not.toBeInTheDocument();
  });
});
