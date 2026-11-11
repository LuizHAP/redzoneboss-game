import type { Database } from '@endzone/database/types';

import { capSummary, type CapPlayer } from '../../domains/market/capSummary/capSummary';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readTeamPlayers, type MarketPlayer } from '../../repositories/market/marketRows';

export interface MarketScope {
  careerId: string;
  teamId: string;
  seasonId: string;
}

export function toCapPlayer(player: MarketPlayer): CapPlayer {
  return {
    playerId: player.playerId,
    name: player.name,
    position: player.position,
    overall: player.overall,
    age: player.age,
    salary: player.salary,
    contractYears: player.contractYears,
  };
}

export async function readTeamCap(db: Database, scope: MarketScope) {
  const rules = await new DrizzleLeagueRulesRepository(db).getRules();
  const players = await readTeamPlayers(db, scope.careerId, scope.teamId);
  return {
    rules,
    players,
    cap: capSummary(players.map(toCapPlayer), rules.salaryCap, rules.salaryFloor),
  };
}
