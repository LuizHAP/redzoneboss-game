import { seasons } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { TradeWindow } from '@endzone/shared/types/trade';
import { eq } from 'drizzle-orm';

import { tradeWindow } from '../../domains/trade/tradeWindow/tradeWindow';
import type { TradeRosterPlayer, TradeSide } from '../../domains/trade/types';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readTeamPlayers, type MarketPlayer } from '../../repositories/market/marketRows';
import { readRenewalStates } from '../../repositories/renewal/renewalRows';
import { teamsInLiveGame } from '../../repositories/trade/tradeRows';
import type { MarketScope } from '../market/marketContext';

export type TradeNamedPlayer = TradeRosterPlayer & { name: string };

export interface NamedTradeSide extends TradeSide {
  players: TradeNamedPlayer[];
}

export interface TradeContext {
  seasonStatus: string;
  week: number;
  window: TradeWindow;
  cap: number;
  minimumSalary: number;
  coach: NamedTradeSide;
  other: NamedTradeSide | null;
  live: boolean;
}

function toRoster(players: MarketPlayer[], renewals: Map<string, number | null>) {
  return players.map(
    (player): TradeNamedPlayer => ({
      playerId: player.playerId,
      name: player.name,
      position: player.position,
      overall: player.overall,
      age: player.age,
      status: player.status,
      salary: player.salary,
      contractYears: player.contractYears,
      renewalSalary: renewals.get(player.playerId) ?? null,
      isStarter: player.isStarter,
    })
  );
}

// In the offseason the coach's team is checked against next season's payroll, as on the Renewals
// page; the other team's ending contracts are decided only when the next season starts.
export async function readTradeContext(
  db: Database,
  scope: MarketScope,
  otherTeamId: string
): Promise<TradeContext> {
  const [[season], rules, [team], coachPlayers, otherPlayers, states, live] = await Promise.all([
    db.select().from(seasons).where(eq(seasons.id, scope.seasonId)).limit(1),
    new DrizzleLeagueRulesRepository(db).getRules(),
    db.select({ id: teams.id }).from(teams).where(eq(teams.id, otherTeamId)).limit(1),
    readTeamPlayers(db, scope.careerId, scope.teamId),
    readTeamPlayers(db, scope.careerId, otherTeamId),
    readRenewalStates(db, scope.careerId),
    teamsInLiveGame(db, scope.seasonId, [scope.teamId, otherTeamId]),
  ]);
  const seasonStatus = season?.status ?? 'regular';
  const week = season?.currentWeek ?? 0;
  const renewals = new Map(states.map((state) => [state.playerId, state.salary]));
  return {
    seasonStatus,
    week,
    window: tradeWindow(seasonStatus, week),
    cap: rules.salaryCap,
    minimumSalary: rules.veteranMinimumSalary,
    coach: {
      teamId: scope.teamId,
      players: toRoster(coachPlayers, renewals),
      payrollMode: seasonStatus === 'completed' ? 'next_season' : 'current',
    },
    other:
      team === undefined
        ? null
        : {
            teamId: otherTeamId,
            players: toRoster(otherPlayers, new Map()),
            payrollMode: 'current',
          },
    live,
  };
}
