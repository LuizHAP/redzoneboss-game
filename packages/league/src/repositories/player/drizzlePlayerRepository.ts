import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Player } from '@endzone/database/schema/players';
import { players } from '@endzone/database/schema/players';
import type { Database } from '@endzone/database/types';
import { eq, sql, ne, and, inArray } from 'drizzle-orm';

import type { IPlayerRepository } from './iPlayerRepository';
import { BASE_ROSTER, rosterOf } from '../roster/rosterOf';
import type { RosterScope } from '../roster/types';

// Type for player status
type PlayerStatus =
  | 'active'
  | 'inactive'
  | 'injured_reserve'
  | 'practice_squad'
  | 'free_agent'
  | 'suspended';

const ROSTER_COLUMNS = [
  'teamId',
  'status',
  'salary',
  'contractYears',
  'isStarter',
  'depthChartPosition',
] as const;

type RosterColumn = (typeof ROSTER_COLUMNS)[number];

function splitRosterColumns(data: Partial<Player>) {
  const roster: Partial<Pick<Player, RosterColumn>> = {};
  const rest: Partial<Player> = {};
  for (const [key, value] of Object.entries(data)) {
    if ((ROSTER_COLUMNS as readonly string[]).includes(key)) {
      Object.assign(roster, { [key]: value });
    } else if (key !== 'updatedAt') {
      Object.assign(rest, { [key]: value });
    }
  }
  return { roster, rest };
}

/**
 * Drizzle ORM implementation of IPlayerRepository, over the base roster or a career's.
 */
export class DrizzlePlayerRepository implements IPlayerRepository {
  constructor(
    private readonly db: Database,
    private readonly scope: RosterScope = BASE_ROSTER
  ) {}

  private roster() {
    return rosterOf(this.db, this.scope);
  }

  async findById(id: string): Promise<Player | null> {
    const roster = this.roster();
    const result = await this.db.select().from(roster).where(eq(roster.id, id)).limit(1);
    return result[0] ?? null;
  }

  // By name, so screens that sort by another field show its ties the same on every read.
  async findByTeam(teamId: string): Promise<Player[]> {
    const roster = this.roster();
    return await this.db
      .select()
      .from(roster)
      .where(eq(roster.teamId, teamId))
      .orderBy(roster.lastName, roster.firstName, roster.id);
  }

  async findAll(): Promise<Player[]> {
    return await this.db.select().from(this.roster());
  }

  async updateOvr(id: string, ovr: number): Promise<void> {
    await this.db
      .update(players)
      .set({
        overallRating: ovr,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(players.id, id));
  }

  async findByTeamId(teamId: string): Promise<Player[]> {
    return await this.findByTeam(teamId);
  }

  async findByTeamIdAndStatus(teamId: string, status: string): Promise<Player[]> {
    const roster = this.roster();
    return await this.db
      .select()
      .from(roster)
      .where(and(eq(roster.teamId, teamId), eq(roster.status, status as PlayerStatus)))
      .orderBy(roster.position, sql`${roster.depthChartPosition} NULLS FIRST`);
  }

  async findByTeamIdOrderBySalary(teamId: string): Promise<Player[]> {
    const roster = this.roster();
    return await this.db
      .select()
      .from(roster)
      .where(eq(roster.teamId, teamId))
      .orderBy(sql`${roster.salary} DESC`);
  }

  async findFreeAgents(position?: string): Promise<Player[]> {
    const roster = this.roster();
    const query = this.db
      .select()
      .from(roster)
      .where(sql`${roster.teamId} IS NULL OR ${roster.status} = 'free_agent'`);

    const freeAgents = await query.orderBy(roster.overallRating);

    // Filter by position if specified
    if (position != null) {
      return freeAgents.filter((p) => p.position.toLowerCase() === position.toLowerCase());
    }

    return freeAgents;
  }

  async countByTeamIdAndStatusExcluding(
    teamId: string,
    status: string,
    excludePlayerId: string
  ): Promise<number> {
    const roster = this.roster();
    const result = await this.db
      .select({ count: sql<number>`count(*)`.mapWith(Number) })
      .from(roster)
      .where(
        and(
          eq(roster.teamId, teamId),
          eq(roster.status, status as PlayerStatus),
          ne(roster.id, excludePlayerId)
        )
      );

    return result[0]?.count ?? 0;
  }

  async update(id: string, data: Partial<Player>): Promise<Player> {
    await this.write([id], data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Player ${id} not found after update`);
    }
    return updated;
  }

  async updateByTeamId(teamId: string, data: Partial<Player>): Promise<number> {
    const ids = (await this.findByTeam(teamId)).map((player) => player.id);
    if (ids.length > 0) {
      await this.write(ids, data);
    }
    return ids.length;
  }

  // A career's roster columns are its own; everything else about a player is shared, so a career's
  // roster change never touches a players row another career reads.
  private async write(ids: string[], data: Partial<Player>): Promise<void> {
    const { careerId } = this.scope;
    const { roster, rest } =
      careerId === null ? { roster: {}, rest: data } : splitRosterColumns(data);
    if (careerId !== null && Object.keys(roster).length > 0) {
      await this.db
        .update(careerPlayers)
        .set(roster)
        .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, ids)));
    }
    if (careerId !== null && Object.keys(rest).length === 0) {
      return;
    }
    await this.db
      .update(players)
      .set({ ...rest, updatedAt: new Date().toISOString() })
      .where(inArray(players.id, ids));
  }
}
