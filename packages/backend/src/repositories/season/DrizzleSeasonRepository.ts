import { eq, and, desc } from 'drizzle-orm';

import type { ISeasonRepository } from './ISeasonRepository';

import type { Season, NewSeason, TeamStats } from '@/db/schema/seasons';
import { seasons, teamStats } from '@/db/schema/seasons';
import { teams } from '@/db/schema/teams';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle ORM implementation of ISeasonRepository.
 * Uses better-sqlite3 driver with Drizzle ORM.
 */
export class DrizzleSeasonRepository implements ISeasonRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Season | null> {
    const result = await this.db.select().from(seasons).where(eq(seasons.id, id)).limit(1);
    return result[0] ?? null;
  }

  async findByYear(year: number): Promise<Season | null> {
    const result = await this.db.select().from(seasons).where(eq(seasons.year, year)).limit(1);
    return result[0] ?? null;
  }

  async create(season: NewSeason): Promise<Season> {
    const result = await this.db.insert(seasons).values(season).returning();
    const firstResult = result[0];
    if (firstResult === undefined) {
      throw new Error('Failed to create season: no result returned from database');
    }
    return firstResult;
  }

  async updateCurrentWeek(seasonId: string, week: number): Promise<void> {
    await this.db
      .update(seasons)
      .set({
        currentWeek: week,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(seasons.id, seasonId));
  }

  async updateStatus(seasonId: string, status: Season['status'], week: number): Promise<void> {
    await this.db
      .update(seasons)
      .set({
        status,
        currentWeek: week,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(seasons.id, seasonId));
  }

  async findTeamStatsBySeason(seasonId: string): Promise<TeamStats[]> {
    return await this.db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId));
  }

  async findTeamStats(teamId: string, seasonId: string): Promise<TeamStats | null> {
    const result = await this.db
      .select()
      .from(teamStats)
      .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)))
      .limit(1);
    return result[0] ?? null;
  }

  async findTeamsWithStats(seasonId: string): Promise<ISeasonRepository.TeamWithStats[]> {
    const standingsData = await this.db
      .select({
        teamId: teams.id,
        teamName: teams.name,
        teamCity: teams.city,
        abbreviation: teams.abbreviation,
        conference: teams.conference,
        division: teams.division,
        primaryColor: teams.primaryColor,
        secondaryColor: teams.secondaryColor,
        logoUrl: teams.logoUrl,
        stadiumId: teams.stadiumId,
        wins: teamStats.wins,
        losses: teamStats.losses,
        ties: teamStats.ties,
        pointsFor: teamStats.pointsFor,
        pointsAgainst: teamStats.pointsAgainst,
      })
      .from(teams)
      .leftJoin(teamStats, and(eq(teams.id, teamStats.teamId), eq(teamStats.seasonId, seasonId)))
      .orderBy(desc(teamStats.wins), desc(teamStats.pointsFor));

    return standingsData;
  }
}
