import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { DismissalReason, JobFactor, JobTrust } from '@endzone/shared/types/job';
import { and, eq, or } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import { ensureSeasonGoal } from './loadJobStanding';
import { loadTeamStrength } from './loadTeamStrength';
import { writeDismissal } from './writeDismissal';
import { dismissalReason } from '../../domains/job/dismissalRule/dismissalRule';
import { applyGame } from '../../domains/job/gameTrust/gameTrust';
import { clampTrust, jobScore } from '../../domains/job/jobStatus/jobStatus';
import {
  insertStanding,
  readLatestStandings,
  readOpenDismissal,
  standingExists,
} from '../../repositories/job/jobRows';
import { loadTeamResults } from '../../repositories/job/loadTeamResults';
import { loadTeamNames } from '../../repositories/news/loadNewsNames';
import { markApplied, readUnappliedEffect } from '../../repositories/press/pressRows';

export interface RecordedGame {
  careerId: string;
  seasonId: string;
  teamId: string;
  week: number;
  opponent: string;
  pointsFor: number;
  pointsAgainst: number;
  home: boolean;
  /** Wins in a row (positive) or losses in a row (negative), counting this game */
  streakAfter: number;
}

export interface WeekJobResult {
  recorded: boolean;
  dismissal: { id: string; reason: DismissalReason } | null;
  /** The career team's game this call recorded, for what follows a game */
  game: RecordedGame | null;
}

const NOTHING: WeekJobResult = { recorded: false, dismissal: null, game: null };
const RECENT_SCORES = 2;

function streakOf(results: { pointsFor: number; pointsAgainst: number }[]): number {
  let streak = 0;
  for (const { pointsFor, pointsAgainst } of results) {
    if (pointsFor === pointsAgainst) streak = 0;
    else if (pointsFor > pointsAgainst) streak = Math.max(streak, 0) + 1;
    else streak = Math.min(streak, 0) - 1;
  }
  return streak;
}

async function careerGameOf(db: Database, seasonId: string, week: number, teamId: string) {
  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, seasonId),
        eq(games.week, week),
        eq(games.status, 'completed'),
        or(eq(games.homeTeamId, teamId), eq(games.awayTeamId, teamId))
      )
    )
    .limit(1);
  return game ?? null;
}

// Call it for the week that closes, once its games are final. A game already recorded is skipped.
export async function recordWeekJob(
  db: Database,
  seasonId: string,
  week: number
): Promise<WeekJobResult> {
  const [season] = await db.select().from(seasons).where(eq(seasons.id, seasonId)).limit(1);
  if (!season || season.careerId === null || week > season.totalWeeks) return NOTHING;
  const [career] = await db.select().from(careers).where(eq(careers.id, season.careerId)).limit(1);
  if (!career || career.status !== 'active') return NOTHING;
  if ((await readOpenDismissal(db, career.id)) !== null) return NOTHING;

  const teamId = career.teamId;
  const closesRegularSeason = season.status === 'regular' && week >= season.totalWeeks;
  const game = await careerGameOf(db, seasonId, week, teamId);
  // A bye in the last week still closes the season: Black Monday reads the standing it left.
  if (game === null && !closesRegularSeason) return NOTHING;
  if (game !== null && (await standingExists(db, career.id, game.id))) return NOTHING;

  const ranks = await loadTeamStrength(db, seasonId);
  const goal = await ensureSeasonGoal(db, career.id, seasonId, teamId);
  const latest = await readLatestStandings(db, career.id, seasonId, teamId, RECENT_SCORES);
  const last = latest[0];
  const base: JobTrust = last
    ? { owner: last.owner, fans: last.fans, lockerRoom: last.lockerRoom }
    : { owner: goal.startTrust, fans: goal.startTrust, lockerRoom: goal.startTrust };
  const answered = await readUnappliedEffect(db, career.id, seasonId, teamId);
  const before: JobTrust = {
    owner: clampTrust(base.owner + answered.owner),
    fans: clampTrust(base.fans + answered.fans),
    lockerRoom: clampTrust(base.lockerRoom + answered.lockerRoom),
  };
  let after = before;
  let recentScores = latest.map((row) => row.jobScore).reverse();
  let recorded: RecordedGame | null = null;

  if (game !== null) {
    const home = game.homeTeamId === teamId;
    const opponentId = home ? game.awayTeamId : game.homeTeamId;
    const ownRank = ranks.get(teamId) ?? 16;
    const earlier = await loadTeamResults(db, seasonId, teamId, week);
    const pointsFor = home ? game.homeScore : game.awayScore;
    const pointsAgainst = home ? game.awayScore : game.homeScore;
    const winsBefore = earlier.reduce(
      (sum, r) =>
        sum + (r.pointsFor > r.pointsAgainst ? 1 : r.pointsFor === r.pointsAgainst ? 0.5 : 0),
      0
    );
    const applied = applyGame(before, {
      pointsFor,
      pointsAgainst,
      home,
      ownRank,
      opponentRank: ranks.get(opponentId) ?? 16,
      winsBefore,
      gamesBefore: earlier.length,
      expectedWinRate: Number(goal.expectedWinRate),
      streakBefore: streakOf(earlier),
    });
    after = applied.after;
    const opponent = (await loadTeamNames(db)).get(opponentId)?.abbreviation ?? null;
    await insertStanding(db, {
      id: uuidv4(),
      careerId: career.id,
      seasonId,
      teamId,
      gameId: game.id,
      week,
      ...after,
      ownerDelta: applied.deltas.owner,
      fansDelta: applied.deltas.fans,
      lockerRoomDelta: applied.deltas.lockerRoom,
      jobScore: applied.score,
      factors: applied.factors.map((factor): JobFactor => ({ ...factor, week, opponent })),
      createdAt: new Date().toISOString(),
    });
    const score = applied.score;
    await markApplied(db, career.id, seasonId, teamId);
    recorded = {
      careerId: career.id,
      seasonId,
      teamId,
      week,
      opponent: opponent ?? '',
      pointsFor,
      pointsAgainst,
      home,
      streakAfter: streakOf([...earlier, { pointsFor, pointsAgainst }]),
    };
    recentScores = [...recentScores, score];
  }

  const reason = dismissalReason({
    week,
    closesRegularSeason,
    recentScores,
    owner: after.owner,
    goal: goal.goal,
  });
  if (reason === null) return { recorded: game !== null, dismissal: null, game: recorded };
  const id = await writeDismissal(db, {
    careerId: career.id,
    seasonId,
    teamId,
    week,
    reason,
    trust: after,
    score: jobScore(after),
    ranks,
  });
  return { recorded: game !== null, dismissal: { id, reason }, game: recorded };
}
