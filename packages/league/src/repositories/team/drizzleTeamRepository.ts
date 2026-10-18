import type { Team } from '@endzone/database/schema/teams';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import { eq, and } from 'drizzle-orm';

import type { ITeamRepository, Conference, Division } from './iTeamRepository';

/**
 * Drizzle ORM implementation of ITeamRepository.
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
