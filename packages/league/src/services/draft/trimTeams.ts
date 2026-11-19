import type { LeagueRules } from '@endzone/database/schema/leagueRules';
import type { Database } from '@endzone/database/types';

import { playerCeiling } from './playerCeiling';
import { planTrim, type TrimPlayer } from '../../domains/draft/rosterTrim/planTrim';
import { freePlayers, readLeaguePlayers } from '../../repositories/market/marketRows';

type Scope = { except: string } | { only: string };

export async function trimTeams(
  tx: Database,
  careerId: string,
  rules: LeagueRules,
  scope: Scope
): Promise<number> {
  const byTeam = new Map<string, TrimPlayer[]>();
  for (const player of await readLeaguePlayers(tx, careerId)) {
    const teamId = player.teamId;
    if (teamId === null) continue;
    if ('except' in scope ? teamId === scope.except : teamId !== scope.only) continue;
    if (player.status !== 'active' && player.status !== 'practice_squad') continue;
    const list = byTeam.get(teamId) ?? [];
    list.push({
      playerId: player.playerId,
      squad: player.status,
      isStarter: player.isStarter,
      overall: player.overall,
      ceiling: playerCeiling({
        position: player.position,
        overallRating: player.overall,
        age: player.age,
      }),
    });
    byTeam.set(teamId, list);
  }
  const limits = { active: rules.activeRosterLimit, practiceSquad: rules.practiceSquadLimit };
  const release = [...byTeam.values()].flatMap((roster) => planTrim(roster, limits));
  await freePlayers(tx, careerId, release);
  return release.length;
}
