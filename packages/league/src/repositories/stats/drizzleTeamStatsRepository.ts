import {
  teamStats,
  teams,
  type TeamStats,
  type NewTeamStats,
} from '@endzone/database/schema/schema';
import type { Database } from '@endzone/database/types';
import { eq, and, desc, sql } from 'drizzle-orm';

import { ITeamStatsRepository } from './iTeamStatsRepository';

/**
 * Drizzle implementation of team stats repository
 *
 * Uses Drizzle ORM for data access. Eliminates direct database queries from controllers (REQ-010).
 */
export class DrizzleTeamStatsRepository implements ITeamStatsRepository {
  constructor(private readonly db: Database) {}

  async findByTeamAndSeason(teamId: string, seasonId: string): Promise<TeamStats | null> {
    const results = await this.db
      .select()
      .from(teamStats)
      .where(and(eq(teamStats.teamId, teamId), eq(teamStats.seasonId, seasonId)))
      .limit(1);

    return results[0] ?? null;
  }

  async findBySeason(seasonId: string): Promise<TeamStats[]> {
    return this.db.select().from(teamStats).where(eq(teamStats.seasonId, seasonId));
  }

  async findByTeam(teamId: string): Promise<TeamStats[]> {
    return this.db
      .select()
      .from(teamStats)
      .where(eq(teamStats.teamId, teamId))
      .orderBy(desc(teamStats.seasonId));
  }

  async upsert(stats: NewTeamStats[]): Promise<void> {
    if (stats.length === 0) {
      return;
    }

    await this.db
      .insert(teamStats)
      .values(stats)
      .onConflictDoUpdate({
        target: [teamStats.teamId, teamStats.seasonId],
        set: {
          wins: sql`excluded.wins`,
          losses: sql`excluded.losses`,
          ties: sql`excluded.ties`,
          pointsFor: sql`excluded.points_for`,
          pointsAgainst: sql`excluded.points_against`,
          divisionRank: sql`excluded.division_rank`,
          conferenceRank: sql`excluded.conference_rank`,
          updatedAt: sql`now()::text`,
        },
      });
  }

  async getLeagueRankings(seasonId: string): Promise<TeamStats[]> {
    return this.db
      .select({
        teamId: teamStats.teamId,
        seasonId: teamStats.seasonId,
        wins: teamStats.wins,
        losses: teamStats.losses,
        ties: teamStats.ties,
        pointsFor: teamStats.pointsFor,
        pointsAgainst: teamStats.pointsAgainst,
        divisionRank: teamStats.divisionRank,
        conferenceRank: teamStats.conferenceRank,
        playoffSeed: teamStats.playoffSeed,
        playoffFinish: teamStats.playoffFinish,
        createdAt: teamStats.createdAt,
        updatedAt: teamStats.updatedAt,
      })
      .from(teamStats)
      .where(eq(teamStats.seasonId, seasonId))
      .orderBy(desc(teamStats.wins), teamStats.losses, desc(teamStats.pointsFor));
  }

  async getDivisionStandings(
    seasonId: string,
    conference: 'AFC' | 'NFC',
    division: 'North' | 'South' | 'East' | 'West'
  ): Promise<TeamStats[]> {
    return this.db
      .select({
        teamId: teamStats.teamId,
        seasonId: teamStats.seasonId,
        wins: teamStats.wins,
        losses: teamStats.losses,
        ties: teamStats.ties,
        pointsFor: teamStats.pointsFor,
        pointsAgainst: teamStats.pointsAgainst,
        divisionRank: teamStats.divisionRank,
        conferenceRank: teamStats.conferenceRank,
        playoffSeed: teamStats.playoffSeed,
        playoffFinish: teamStats.playoffFinish,
        createdAt: teamStats.createdAt,
        updatedAt: teamStats.updatedAt,
      })
      .from(teamStats)
      .innerJoin(teams, eq(teamStats.teamId, teams.id))
      .where(
        and(
          eq(teamStats.seasonId, seasonId),
          eq(teams.conference, conference),
          eq(teams.division, division)
        )
      )
      .orderBy(desc(teamStats.wins), teamStats.losses, desc(teamStats.pointsFor));
  }

  async deleteBySeason(seasonId: string): Promise<void> {
    await this.db.delete(teamStats).where(eq(teamStats.seasonId, seasonId));
  }
}
