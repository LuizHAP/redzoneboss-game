import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, gt, inArray, isNotNull, ne, sql, type SQL } from 'drizzle-orm';

import { rosterOf } from '../roster/rosterOf';

export interface MarketPlayer {
  playerId: string;
  teamId: string | null;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
  contractYears: number;
  status: string;
  isStarter: boolean;
  unsignedWeeks: number;
}

export async function lockCareer(tx: Database, careerId: string): Promise<void> {
  await tx.select({ id: careers.id }).from(careers).where(eq(careers.id, careerId)).for('update');
}

export async function readSeasonStatus(db: Database, seasonId: string): Promise<string> {
  const [row] = await db
    .select({ status: seasons.status })
    .from(seasons)
    .where(eq(seasons.id, seasonId));
  return row?.status ?? 'regular';
}

export async function readWinPercentage(
  db: Database,
  seasonId: string,
  teamId: string
): Promise<number> {
  const [row] = await db
    .select()
    .from(teamStats)
    .where(and(eq(teamStats.seasonId, seasonId), eq(teamStats.teamId, teamId)));
  const played = (row?.wins ?? 0) + (row?.losses ?? 0) + (row?.ties ?? 0);
  return played === 0 ? 0.5 : ((row?.wins ?? 0) + (row?.ties ?? 0) / 2) / played;
}

async function readPlayers(
  db: Database,
  careerId: string,
  where: (roster: ReturnType<typeof rosterOf>) => SQL | undefined
): Promise<MarketPlayer[]> {
  const roster = rosterOf(db, { careerId });
  const rows = await db
    .select({
      playerId: roster.id,
      teamId: roster.teamId,
      firstName: roster.firstName,
      lastName: roster.lastName,
      position: roster.position,
      overall: roster.overallRating,
      age: roster.age,
      salary: roster.salary,
      contractYears: roster.contractYears,
      status: roster.status,
      isStarter: roster.isStarter,
    })
    .from(roster)
    .where(where(roster));
  const weeks = await db
    .select({ playerId: careerPlayers.playerId, weeks: careerPlayers.unsignedWeeks })
    .from(careerPlayers)
    .where(and(eq(careerPlayers.careerId, careerId), gt(careerPlayers.unsignedWeeks, 0)));
  const unsigned = new Map(weeks.map((row) => [row.playerId, row.weeks]));
  return rows.map(({ firstName, lastName, ...row }) => ({
    ...row,
    name: `${firstName} ${lastName}`,
    unsignedWeeks: unsigned.get(row.playerId) ?? 0,
  }));
}

export function readTeamPlayers(db: Database, careerId: string, teamId: string) {
  return readPlayers(db, careerId, (roster) =>
    and(eq(roster.teamId, teamId), ne(roster.status, 'retired'))
  );
}

export function readFreeAgents(db: Database, careerId: string) {
  return readPlayers(db, careerId, (roster) => eq(roster.status, 'free_agent'));
}

export function readLeaguePlayers(db: Database, careerId: string) {
  return readPlayers(db, careerId, (roster) =>
    and(isNotNull(roster.teamId), ne(roster.status, 'retired'))
  );
}

export async function signPlayer(
  tx: Database,
  careerId: string,
  playerId: string,
  deal: { teamId: string; squad: 'active' | 'practice_squad'; salary: number; years: number }
): Promise<void> {
  await tx
    .update(careerPlayers)
    .set({
      teamId: deal.teamId,
      status: deal.squad,
      salary: deal.salary,
      contractYears: deal.years,
      isStarter: false,
      unsignedWeeks: 0,
    })
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId)));
}

export async function signPlayers(
  tx: Database,
  careerId: string,
  deals: {
    playerId: string;
    teamId: string;
    squad: 'active' | 'practice_squad';
    salary: number;
    years: number;
  }[]
): Promise<void> {
  if (deals.length === 0) return;
  const rows = sql.join(
    deals.map(
      (d) =>
        sql`(${d.playerId}::text, ${d.teamId}::text, ${d.squad}::text, ${d.salary}::double precision, ${d.years}::integer)`
    ),
    sql`, `
  );
  await tx.execute(sql`
    update ${careerPlayers}
    set team_id = deal.team_id, status = deal.status, salary = deal.salary,
      contract_years = deal.years, is_starter = false, unsigned_weeks = 0
    from (values ${rows}) as deal (player_id, team_id, status, salary, years)
    where ${careerPlayers.careerId} = ${careerId} and ${careerPlayers.playerId} = deal.player_id
  `);
}

export async function freePlayers(
  tx: Database,
  careerId: string,
  playerIds: string[]
): Promise<void> {
  if (playerIds.length === 0) return;
  await tx
    .update(careerPlayers)
    .set({
      teamId: null,
      status: 'free_agent',
      contractYears: 0,
      isStarter: false,
      depthChartPosition: null,
      unsignedWeeks: 0,
    })
    .where(and(eq(careerPlayers.careerId, careerId), inArray(careerPlayers.playerId, playerIds)));
}

export async function ageFreeAgents(tx: Database, careerId: string): Promise<void> {
  await tx
    .update(careerPlayers)
    .set({ unsignedWeeks: sql`${careerPlayers.unsignedWeeks} + 1` })
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.status, 'free_agent')));
}
