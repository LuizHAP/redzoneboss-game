import type { JobTrust } from '@endzone/shared/types/job';

import type { RegularResult, TeamSeasonReplay } from './types';
import { applyGame } from '../gameTrust/gameTrust';
import { jobScore } from '../jobStatus/jobStatus';
import { JOB_START } from '../jobThresholds/jobThresholds';
import { expectedWinRate, goalForRank } from '../seasonGoal/seasonGoal';

const MIDDLE_RANK = 16;

export function replayTeamSeason(
  teamId: string,
  results: RegularResult[],
  ranks: Map<string, number>
): TeamSeasonReplay {
  const ownRank = ranks.get(teamId) ?? MIDDLE_RANK;
  const played = results
    .filter((game) => game.homeTeamId === teamId || game.awayTeamId === teamId)
    .sort((a, b) => a.week - b.week);

  let trust: JobTrust = {
    owner: JOB_START.NEW_CAREER,
    fans: JOB_START.NEW_CAREER,
    lockerRoom: JOB_START.NEW_CAREER,
  };
  const record = { wins: 0, losses: 0, ties: 0 };
  let streak = 0;
  for (const [gamesBefore, game] of played.entries()) {
    const home = game.homeTeamId === teamId;
    const pointsFor = home ? game.homeScore : game.awayScore;
    const pointsAgainst = home ? game.awayScore : game.homeScore;
    const applied = applyGame(trust, {
      pointsFor,
      pointsAgainst,
      home,
      ownRank,
      opponentRank: ranks.get(home ? game.awayTeamId : game.homeTeamId) ?? MIDDLE_RANK,
      winsBefore: record.wins + record.ties / 2,
      gamesBefore,
      expectedWinRate: expectedWinRate(ownRank),
      streakBefore: streak,
    });
    trust = applied.after;
    streak = applied.streakAfter;
    if (pointsFor > pointsAgainst) record.wins += 1;
    else if (pointsFor < pointsAgainst) record.losses += 1;
    else record.ties += 1;
  }
  return { teamId, trust, score: jobScore(trust), record, goal: goalForRank(ownRank) };
}
