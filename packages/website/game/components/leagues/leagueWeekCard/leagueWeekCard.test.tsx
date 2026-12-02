import type { LeagueWeekView } from '@endzone/shared/types/leagues';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeagueWeekCard } from './leagueWeekCard';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/setReady', () => ({ setReady: vi.fn() }));

function week(patch: Partial<LeagueWeekView> = {}, own: Partial<LeagueWeekView['own']> = {}) {
  const view: LeagueWeekView = {
    leagueId: 'l',
    groupId: 'g',
    week: 4,
    deadlineAt: new Date(Date.now() + 3 * 3_600_000).toISOString(),
    seats: [
      { username: 'ana', teamId: 'team-gb', you: true, ready: false, outOfPlayoffs: false },
      { username: 'bia', teamId: 'team-kc', you: false, ready: true, outOfPlayoffs: false },
    ],
    own: { teamId: 'team-gb', ready: false, gameState: 'unplayed', againstHuman: false, ...own },
    lastClose: null,
    closing: false,
    champion: null,
    clubNames: { 'team-gb': 'Green Bay Packers', 'team-kc': 'Kansas City Chiefs' },
    ...patch,
  };
  return view;
}

describe('the league week card', () => {
  it('waits: the week, the countdown, the ready button and who is ready', () => {
    render(<LeagueWeekCard week={week()} />);

    expect(screen.getByRole('heading', { name: 'Semana 4' })).toBeVisible();
    expect(screen.getByText(/Fecha em 3 h/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Pronto' })).toBeVisible();
    expect(screen.getByText('Seu jogo ainda não foi jogado.')).toBeVisible();
    expect(screen.getByText('Técnicos da liga')).toBeVisible();
    expect(screen.getByText('pronto')).toBeVisible();
    expect(screen.getByText('aguardando')).toBeVisible();
  });

  it('offers "Desfazer" once ready', () => {
    render(<LeagueWeekCard week={week({}, { ready: true, gameState: 'final' })} />);

    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeVisible();
    expect(screen.getByText('Seu jogo terminou.')).toBeVisible();
  });

  it.each([
    ['inProgress', 'Seu jogo está em andamento.'],
    ['final', 'Seu jogo terminou.'],
    ['bye', 'Semana de folga.'],
  ] as const)('says the own game is %s', (gameState, text) => {
    render(<LeagueWeekCard week={week({}, { gameState })} />);

    expect(screen.getByText(text)).toBeVisible();
  });

  it('counts a club out of the playoffs as ready and offers no button', () => {
    const view = week();
    view.seats[0]!.outOfPlayoffs = true;
    render(<LeagueWeekCard week={view} />);

    expect(
      screen.getByText('Seu time está fora dos playoffs: você conta como pronto.')
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Pronto' })).not.toBeInTheDocument();
  });

  it('says it is closing past the deadline', () => {
    render(<LeagueWeekCard week={week({ closing: true })} />);

    expect(screen.getByText('Fechando a semana…')).toBeVisible();
  });

  it('shows how the last week closed', () => {
    render(
      <LeagueWeekCard
        week={week({
          lastClose: { week: 3, via: 'deadline', aiTeamIds: ['team-kc'], closedAt: 'x' },
        })}
      />
    );

    expect(screen.getByTestId('closed-week-note')).toHaveTextContent(
      'Prazo vencido. A IA jogou por bia.'
    );
  });

  it('shows the champion and the missing next season once the season is complete', () => {
    render(<LeagueWeekCard week={week({ champion: { teamId: 'team-kc' }, deadlineAt: null })} />);

    expect(screen.getByText('Campeão: Kansas City Chiefs.')).toBeVisible();
    expect(
      screen.getByText('A próxima temporada ainda não está disponível nas ligas com amigos.')
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Pronto' })).not.toBeInTheDocument();
  });

  it('counts the feature once when the card opens', () => {
    render(<LeagueWeekCard week={week()} />);

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'friends_league' });
  });
});
