import { eq, and } from 'drizzle-orm';

import type { ITeamRepository, Conference, Division } from './iTeamRepository';

import type { Team } from '@/db/schema/teams';
import { teams } from '@/db/schema/teams';

// Import the Database type from drizzle-orm
type Database = ReturnType<typeof import('drizzle-orm/better-sqlite3').drizzle>;

/**
 * Drizzle ORM implementation of ITeamRepository.
 * Uses better-sqlite3 driver with Drizzle ORM.
 */
export class DrizzleTeamRepository implements ITeamRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string): Promise<Team | null> {
    const result = await this.db.select().from(teams).where(eq(teams.id, id)).limit(1);
    return result[0] ?? null;
  }

  async findAll(): Promise<Team[]> {
    return await this.db.select().from(teams);
  }

  async findByDivision(conference: Conference, division: Division): Promise<Team[]> {
    return await this.db
      .select()
      .from(teams)
      .where(and(eq(teams.conference, conference), eq(teams.division, division)));
  }

  async findByConference(conference: Conference): Promise<Team[]> {
    return await this.db.select().from(teams).where(eq(teams.conference, conference));
  }
}
