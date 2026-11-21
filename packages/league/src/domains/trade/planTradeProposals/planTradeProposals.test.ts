import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import { describe, expect, it } from 'vitest';

import { answerFor } from '../tradeAnswer/tradeAnswer';
import { tradePlayer, tradeRoster } from '../tradeTestPlayers';
import type { TradeRosterPlayer } from '../types';
import { planTradeProposals, type ProposalPlan, type ProposingTeam } from './planTradeProposals';

const always = { next: () => 0, nextInt: () => 0, bellCurve: () => 0, pick: <T>(a: T[]) => a[0]! };
const never = { ...always, next: () => 0.99 };

function aiTeam(teamId: string, hasPending = false): ProposingTeam {
  return {
    teamId,
    hasPending,
    players: [
      ...tradeRoster(teamId, 50),
      tradePlayer(`${teamId}-wr`, { position: 'WR', overall: 62 }),
      tradePlayer(`${teamId}-cb1`, { position: 'CB', overall: 90 }),
      tradePlayer(`${teamId}-cb2`, { position: 'CB', overall: 88 }),
      tradePlayer(`${teamId}-cb3`, { position: 'CB', overall: 86 }),
      tradePlayer(`${teamId}-cb4`, { position: 'CB', overall: 70 }),
    ],
  };
}

function plan(teams: ProposingTeam[], excluded: string[] = []): ProposalPlan {
  const coachPlayers: TradeRosterPlayer[] = [
    ...tradeRoster('gb', 50),
    tradePlayer('gb-wr', { position: 'WR', overall: 88 }),
    tradePlayer('gb-wr2', { position: 'WR', overall: 60 }),
  ];
  return {
    coach: { teamId: 'GB', players: coachPlayers, payrollMode: 'current' },
    teams,
    cap: 500_000_000,
    minimumSalary: 1_000_000,
    excluded,
  };
}

describe('planTradeProposals', () => {
  it('asks for a coach player who would start and offers one of its backups it would trade', () => {
    const input = plan([aiTeam('CHI')]);
    const [proposal] = planTradeProposals(input, always);
    expect(proposal).toEqual({ teamId: 'CHI', ask: 'gb-wr', offer: 'CHI-cb4' });
    const team = input.teams[0]!.players;
    const ask = input.coach.players.find((p) => p.playerId === 'gb-wr')!;
    const offer = team.find((p) => p.playerId === 'CHI-cb4')!;
    expect(answerFor(team, [ask], [offer], 1_000_000)).toEqual({ accepts: true });
  });

  it('skips a team that already waits for an answer and one that does not act', () => {
    expect(planTradeProposals(plan([aiTeam('CHI', true)]), always)).toEqual([]);
    expect(planTradeProposals(plan([aiTeam('CHI')]), never)).toEqual([]);
  });

  it('never names a player traded this week', () => {
    const proposals = planTradeProposals(plan([aiTeam('CHI')], ['gb-wr', 'CHI-cb4']), always);
    expect(proposals.flatMap((p) => [p.ask, p.offer])).not.toContain('gb-wr');
    expect(proposals.flatMap((p) => [p.ask, p.offer])).not.toContain('CHI-cb4');
  });

  it('asks each coach player once per week and stops at the weekly cap', () => {
    const teams = ['ARI', 'BAL', 'CHI', 'DAL'].map((id) => aiTeam(id));
    const proposals = planTradeProposals(plan(teams), always);
    expect(proposals.length).toBeLessThanOrEqual(3);
    expect(new Set(proposals.map((p) => p.ask)).size).toBe(proposals.length);
  });

  it('plans the same week from the same seed', () => {
    const teams = ['ARI', 'BAL', 'CHI', 'DAL', 'NO', 'TB'].map((id) => aiTeam(id));
    const run = () => planTradeProposals(plan(teams), createRandomGenerator(42));
    expect(run()).toEqual(run());
  });
});
