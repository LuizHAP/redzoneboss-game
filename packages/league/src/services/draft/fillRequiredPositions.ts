import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import type { Database } from '@endzone/database/types';

import { playerCeiling } from './playerCeiling';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import type { PoolPlayer } from '../../domains/market/planAiSignings/planAiSignings';
import { planRequiredPositions } from '../../domains/market/planRequiredPositions/planRequiredPositions';
import type { RequiredPositionTeam } from '../../domains/market/planRequiredPositions/types';
import { activatePlayers } from '../../repositories/market/activatePlayers';
import {
  freePlayers,
  readFreeAgents,
  readLeaguePlayers,
  signPlayers,
} from '../../repositories/market/marketRows';

export async function fillRequiredPositions(
  tx: Database,
  careerId: string,
  rules: LeagueRules,
  coachTeamId: string
): Promise<number> {
  const [league, free] = await Promise.all([
    readLeaguePlayers(tx, careerId),
    readFreeAgents(tx, careerId),
  ]);
  const byTeam = new Map<string, RequiredPositionTeam>();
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
        ceiling: playerCeiling({
          position: player.position,
          overallRating: player.overall,
          age: player.age,
        }),
        isStarter: player.isStarter,
        salary: player.salary,
      });
    }
    byTeam.set(teamId, team);
  }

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

  const plan = planRequiredPositions([...byTeam.values()], pool, {
    active: rules.activeRosterLimit,
    practiceSquad: rules.practiceSquadLimit,
  });
  await freePlayers(tx, careerId, plan.releases);
  await activatePlayers(
    tx,
    careerId,
    plan.promotions.map((promotion) => promotion.playerId)
  );
  await signPlayers(tx, careerId, plan.signings);
  return plan.releases.length + plan.promotions.length + plan.signings.length;
}
