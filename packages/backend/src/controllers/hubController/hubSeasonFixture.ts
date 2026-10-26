import { gameSettings, games, seasons, teamStats, teams } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import express from 'express';

import type { Database } from '@/db/connection';
import { errorHandler } from '@/middleware/errorHandler';
import { hubRouter } from '@/routes/hub';
import { scheduleRouter } from '@/routes/schedule';
import { standingsRouter } from '@/routes/standings';

export const SEASON_ID = 'hub-season';

export interface FixtureGame {
  week: number;
  home: string;
  away: string;
  status?: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  date?: string;
}

export interface FixtureStats {
  team: string;
  wins: number;
  losses: number;
  ties?: number;
  pointsFor: number;
  pointsAgainst: number;
}

export function hubApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/hub', hubRouter);
  app.use('/api/schedule', scheduleRouter);
  app.use('/api/standings', standingsRouter);
  app.use(errorHandler);
  return app;
}

export async function insertSeason(db: Database, status: 'regular' | 'playoffs' = 'regular') {
  await db.insert(seasons).values({
    id: SEASON_ID,
    year: 2026,
    name: '2026 NFL Season',
    status,
    currentWeek: 1,
    totalWeeks: 18,
  });
  await db
    .insert(gameSettings)
    .values({ id: 'default', currentSeasonId: SEASON_ID })
    .onConflictDoUpdate({ target: gameSettings.id, set: { currentSeasonId: SEASON_ID } });
}

// The playoffs keep the week their stage recorded, so a playoff fixture names it.
export async function setSeasonStatus(
  db: Database,
  status: 'regular' | 'playoffs',
  currentWeek?: number
) {
  await db
    .update(seasons)
    .set({ status, ...(currentWeek === undefined ? {} : { currentWeek }) })
    .where(eq(seasons.id, SEASON_ID));
}

export async function setGames(db: Database, fixtures: FixtureGame[]): Promise<string[]> {
  await db.delete(games).where(eq(games.seasonId, SEASON_ID));
  const stadiumByTeam = new Map(
    (await db.select().from(teams)).map((t) => [t.abbreviation, t.stadiumId])
  );
  const rows = fixtures.map((f, i) => {
    const status = f.status ?? 'scheduled';
    const isFinal = status === 'completed';
    return {
      id: `hub-game-${i}`,
      seasonId: SEASON_ID,
      week: f.week,
      homeTeamId: `team-${f.home.toLowerCase()}`,
      awayTeamId: `team-${f.away.toLowerCase()}`,
      stadiumId: stadiumByTeam.get(f.home)!,
      scheduledDate: f.date ?? '2026-10-18',
      status,
      homeScore: isFinal ? 27 : 0,
      awayScore: isFinal ? 20 : 0,
    };
  });
  if (rows.length > 0) await db.insert(games).values(rows);
  return rows.map((r) => r.id);
}

export async function setStats(db: Database, fixtures: FixtureStats[]) {
  await db.delete(teamStats).where(eq(teamStats.seasonId, SEASON_ID));
  if (fixtures.length === 0) return;
  await db.insert(teamStats).values(
    fixtures.map((f) => ({
      teamId: `team-${f.team.toLowerCase()}`,
      seasonId: SEASON_ID,
      wins: f.wins,
      losses: f.losses,
      ties: f.ties ?? 0,
      pointsFor: f.pointsFor,
      pointsAgainst: f.pointsAgainst,
    }))
  );
}
