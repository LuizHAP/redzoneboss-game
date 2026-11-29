import type { CoachFiring } from '@endzone/database/schema/coachFirings';
import type { Database } from '@endzone/database/types';
import { v4 as uuidv4 } from 'uuid';

import { judgeAiTeams } from '../../../domains/job/leagueJudgement/judgeAiTeams';
import { insertFirings } from '../../../repositories/job/coachFiringRows';
import { loadSeasonRegularResults } from '../../../repositories/job/loadSeasonRegularResults';
import { loadTeamStrength } from '../loadTeamStrength';

export async function judgeLeagueCoaches(
  tx: Database,
  seasonId: string,
  week: number,
  careerTeamId: string
): Promise<{ firings: CoachFiring[]; ranks: Map<string, number> }> {
  const results = await loadSeasonRegularResults(tx, seasonId);
  const ranks = await loadTeamStrength(tx, seasonId);
  const judged = judgeAiTeams({ results, ranks, careerTeamId });
  const createdAt = new Date().toISOString();
  const firings = await insertFirings(
    tx,
    judged.map((firing) => ({
      id: uuidv4(),
      seasonId,
      teamId: firing.teamId,
      week,
      reason: firing.reason,
      wins: firing.record.wins,
      losses: firing.record.losses,
      ties: firing.record.ties,
      goal: firing.goal,
      owner: firing.trust.owner,
      fans: firing.trust.fans,
      lockerRoom: firing.trust.lockerRoom,
      jobScore: firing.score,
      createdAt,
    }))
  );
  return { firings, ranks };
}
