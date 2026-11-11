import type { Database } from '@endzone/database/types';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';

import { askingContract } from '../../domains/market/askingContract/askingContract';
import {
  planAiSignings,
  type AiTeam,
  type PoolPlayer,
} from '../../domains/market/planAiSignings/planAiSignings';
import { offseasonSeed } from '../../domains/offseason/offseasonSeed';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import {
  ageFreeAgents,
  readFreeAgents,
  readLeaguePlayers,
  signPlayers,
} from '../../repositories/market/marketRows';

// The other teams sign free agents within their cap and roster limits. The coach's team is never
// touched, and the same career and week always plan the same market.
export async function runAiMarket(
  tx: Database,
  careerId: string,
  coachTeamId: string,
  key: string
): Promise<number> {
  const rules = await new DrizzleLeagueRulesRepository(tx).getRules();
  const [league, free] = await Promise.all([
    readLeaguePlayers(tx, careerId),
    readFreeAgents(tx, careerId),
  ]);
  const byTeam = new Map<string, AiTeam>();
  const payroll = new Map<string, number>();
  for (const player of league) {
    const teamId = player.teamId;
    if (teamId === null || teamId === coachTeamId) continue;
    const team = byTeam.get(teamId) ?? {
      teamId,
      space: 0,
      activeCount: 0,
      practiceSquadCount: 0,
      overallsByPosition: {},
    };
    if (player.status === 'active') team.activeCount += 1;
    if (player.status === 'practice_squad') team.practiceSquadCount += 1;
    if (player.status === 'active') {
      (team.overallsByPosition[player.position] ??= []).push(player.overall);
    }
    payroll.set(teamId, (payroll.get(teamId) ?? 0) + player.salary);
    byTeam.set(teamId, team);
  }
  for (const team of byTeam.values())
    team.space = rules.salaryCap - (payroll.get(team.teamId) ?? 0);

  const pool: PoolPlayer[] = free.map((player) => {
    const ask = askingContract({
      position: player.position,
      overall: player.overall,
      age: player.age,
      unsignedWeeks: player.unsignedWeeks,
      minimumSalary: rules.veteranMinimumSalary,
    });
    return {
      playerId: player.playerId,
      position: player.position,
      overall: player.overall,
      askSalary: ask.salary,
      askYears: ask.years,
    };
  });
  const signings = planAiSignings(
    [...byTeam.values()],
    pool,
    createRandomGenerator(offseasonSeed(`market:${careerId}:${key}`))
  );
  await signPlayers(tx, careerId, signings);
  await ageFreeAgents(tx, careerId);
  return signings.length;
}
