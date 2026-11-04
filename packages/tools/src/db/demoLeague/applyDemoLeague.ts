import {
  featureFlags,
  leagueIdentity,
  players,
  seasons,
  stadiums,
  teams,
} from '@endzone/database/schema/schema';
import { eq, sql } from 'drizzle-orm';

import { demoLeagueIdentity } from './demoLeagueIdentity';
import { generateDemoPlayerNames } from './demoPlayerNames';
import { demoTeams } from './demoTeams';
import { readNameList } from './readNameList';
import type { DemoLeagueIdentity, DemoTeam } from './types';

import type { Database } from '@/db/connection';

export interface DemoLeagueData {
  teams: DemoTeam[];
  identity: DemoLeagueIdentity;
}

export interface DemoLeagueReport {
  teams: number;
  stadiums: number;
  players: number;
  seasons: number;
}

function requireRow(rows: unknown[], what: string): void {
  if (rows.length === 0) {
    throw new Error(`The database has no ${what}; run yarn db:reset first.`);
  }
}

async function applyTeams(tx: Database, demo: DemoTeam[]): Promise<void> {
  for (const team of demo) {
    const updatedTeam = await tx
      .update(teams)
      .set({
        city: team.city,
        name: team.city,
        abbreviation: team.abbreviation,
        logoUrl: null,
      })
      .where(eq(teams.id, team.id))
      .returning({ id: teams.id });
    requireRow(updatedTeam, `team ${team.id}`);

    const updatedStadium = await tx
      .update(stadiums)
      .set({
        name: team.stadiumName,
        ...(team.stadiumCity !== undefined && { city: team.stadiumCity }),
      })
      .where(eq(stadiums.id, team.stadiumId))
      .returning({ id: stadiums.id });
    requireRow(updatedStadium, `stadium ${team.stadiumId}`);
  }
}

async function applyPlayerNames(tx: Database): Promise<number> {
  const ids = (await tx.select({ id: players.id }).from(players)).map((player) => player.id);
  if (ids.length === 0) return 0;

  const athleteNames = [
    ...readNameList('athleteNames.txt'),
    ...readNameList('formerAthleteNames.txt'),
  ];
  const values = sql.join(
    generateDemoPlayerNames(ids, athleteNames).map(
      (player) => sql`(${player.playerId}, ${player.firstName}, ${player.lastName})`
    ),
    sql`, `
  );
  await tx.execute(sql`
    update players set first_name = demo.first_name, last_name = demo.last_name, photo_url = null
    from (values ${values}) as demo(id, first_name, last_name)
    where players.id = demo.id
  `);
  return ids.length;
}

async function applyIdentity(tx: Database, identity: DemoLeagueIdentity): Promise<number> {
  const updatedIdentity = await tx
    .update(leagueIdentity)
    .set(identity)
    .where(eq(leagueIdentity.id, 'default'))
    .returning({ id: leagueIdentity.id });
  requireRow(updatedIdentity, 'league_identity row');

  const renamedSeasons = await tx
    .update(seasons)
    .set({ name: sql`replace(${seasons.name}, 'NFL', ${identity.leagueName})` })
    .returning({ id: seasons.id });

  await tx
    .insert(featureFlags)
    .values({ key: 'game', enabled: true })
    .onConflictDoUpdate({ target: featureFlags.key, set: { enabled: true } });

  return renamedSeasons.length;
}

export async function applyDemoLeague(
  db: Database,
  data: DemoLeagueData = { teams: demoTeams, identity: demoLeagueIdentity }
): Promise<DemoLeagueReport> {
  return db.transaction(async (tx) => {
    await applyTeams(tx, data.teams);
    const playerCount = await applyPlayerNames(tx);
    const seasonCount = await applyIdentity(tx, data.identity);
    return {
      teams: data.teams.length,
      stadiums: data.teams.length,
      players: playerCount,
      seasons: seasonCount,
    };
  });
}
