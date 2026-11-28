import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import type { Database } from '@endzone/database/types';

import { askingPool } from './askingPool';
import { MINIMUM_ACTIVE } from '../../domains/market/marketThresholds/marketThresholds';
import { planMinimumActive } from '../../domains/market/planMinimumActive/planMinimumActive';
import type { MinimumActiveTeam } from '../../domains/market/planMinimumActive/types';
import { activatePlayers } from '../../repositories/market/activatePlayers';
import {
  readFreeAgents,
  readLeaguePlayers,
  signPlayers,
} from '../../repositories/market/marketRows';

export async function fillMinimumActive(
  tx: Database,
  careerId: string,
  rules: LeagueRules,
  coachTeamId: string
): Promise<number> {
  const [league, free] = await Promise.all([
    readLeaguePlayers(tx, careerId),
    readFreeAgents(tx, careerId),
  ]);
  const byTeam = new Map<string, MinimumActiveTeam>();
  for (const player of league) {
    const teamId = player.teamId;
    if (teamId === null || teamId === coachTeamId) continue;
    const team = byTeam.get(teamId) ?? { teamId, space: rules.salaryCap, roster: [] };
    team.space -= player.salary;
    if (player.status === 'active' || player.status === 'practice_squad') {
      team.roster.push({
        playerId: player.playerId,
        position: player.position,
        squad: player.status,
        overall: player.overall,
        age: player.age,
      });
    }
    byTeam.set(teamId, team);
  }

  const plan = planMinimumActive(
    [...byTeam.values()],
    askingPool(free, rules.veteranMinimumSalary),
    rules.veteranMinimumSalary,
    Math.min(MINIMUM_ACTIVE, rules.activeRosterLimit)
  );
  await activatePlayers(
    tx,
    careerId,
    plan.promotions.map((promotion) => promotion.playerId)
  );
  await signPlayers(tx, careerId, plan.signings);
  return plan.promotions.length + plan.signings.length;
}
