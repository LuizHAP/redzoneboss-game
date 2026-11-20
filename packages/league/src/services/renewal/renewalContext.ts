import type { Database } from '@endzone/database/types';

import { nextSeasonPayroll } from '../../domains/renewal/nextSeasonPayroll/nextSeasonPayroll';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import {
  readSeasonStatus,
  readTeamPlayers,
  type MarketPlayer,
} from '../../repositories/market/marketRows';
import { readRenewalStates, type RenewalState } from '../../repositories/renewal/renewalRows';
import type { MarketScope } from '../market/marketContext';

export interface RenewalContext {
  seasonStatus: string;
  rules: Awaited<ReturnType<DrizzleLeagueRulesRepository['getRules']>>;
  players: MarketPlayer[];
  states: Map<string, RenewalState>;
  payroll: number;
}

export async function readRenewalContext(
  db: Database,
  scope: MarketScope
): Promise<RenewalContext> {
  const [seasonStatus, rules, players, stateRows] = await Promise.all([
    readSeasonStatus(db, scope.seasonId),
    new DrizzleLeagueRulesRepository(db).getRules(),
    readTeamPlayers(db, scope.careerId, scope.teamId),
    readRenewalStates(db, scope.careerId),
  ]);
  const states = new Map(stateRows.map((row) => [row.playerId, row]));
  const payroll = nextSeasonPayroll(
    players.map((player) => ({
      salary: player.salary,
      contractYears: player.contractYears,
      renewalSalary: states.get(player.playerId)?.salary ?? null,
    }))
  );
  return { seasonStatus, rules, players, states, payroll };
}

export function expiringPlayers(context: RenewalContext): MarketPlayer[] {
  return context.players
    .filter((player) => player.status !== 'free_agent' && player.contractYears === 1)
    .sort((a, b) => b.overall - a.overall || a.playerId.localeCompare(b.playerId));
}
