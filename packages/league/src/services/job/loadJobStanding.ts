import type { Database } from '@endzone/database/types';
import type { JobFactor, JobStanding } from '@endzone/shared/types/job';

import { loadTeamStrength } from './loadTeamStrength';
import { buildJobStanding } from '../../domains/job/buildJobStanding/buildJobStanding';
import { expectedWinRate, goalForRank } from '../../domains/job/seasonGoal/seasonGoal';
import { insertGoal, readGoal, readLatestStandings } from '../../repositories/job/jobRows';
import { readUnappliedEffect } from '../../repositories/press/pressRows';

const LATEST_GAMES = 3;

export async function ensureSeasonGoal(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string,
  startTrust = 60
) {
  const existing = await readGoal(db, careerId, seasonId, teamId);
  if (existing !== null) return existing;
  const rank = (await loadTeamStrength(db, seasonId)).get(teamId) ?? 16;
  const goal = {
    careerId,
    seasonId,
    teamId,
    goal: goalForRank(rank),
    strengthRank: rank,
    expectedWinRate: expectedWinRate(rank).toFixed(3),
    startTrust,
  };
  await insertGoal(db, goal);
  return goal;
}

// A career with no recorded game is at its starting values: the table needs no backfill.
export async function loadJobStanding(
  db: Database,
  careerId: string,
  seasonId: string,
  teamId: string,
  record: { wins: number; losses: number; ties: number }
): Promise<JobStanding> {
  const goal = await ensureSeasonGoal(db, careerId, seasonId, teamId);
  const rows = await readLatestStandings(db, careerId, seasonId, teamId, LATEST_GAMES);
  const answered = await readUnappliedEffect(db, careerId, seasonId, teamId);
  return buildJobStanding({
    adjustment: answered,
    goal: goal.goal,
    expectedWinRate: Number(goal.expectedWinRate),
    startTrust: goal.startTrust,
    rows: rows.map((row) => ({
      trust: { owner: row.owner, fans: row.fans, lockerRoom: row.lockerRoom },
      deltas: { owner: row.ownerDelta, fans: row.fansDelta, lockerRoom: row.lockerRoomDelta },
      factors: row.factors as JobFactor[],
    })),
    wins: record.wins + record.ties / 2,
    gamesPlayed: record.wins + record.losses + record.ties,
  });
}
