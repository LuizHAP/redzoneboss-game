// Plays N live games at once through the spare Supabase's pooler behind a delay hop, each game on
// its own pool as a separate function instance would be (specs/085-game-request-performance,
// quickstart.md). Usage: yarn load:live [games=1] [delay ms each way=5] [pool size=5]
import { createDatabase } from '@endzone/database/createDatabase';
import { createPoolerDatabase } from '@endzone/database/createPoolerDatabase';
import type { Database } from '@endzone/database/types';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { startCareer } from '@endzone/league/services/career/startCareer';
import { sql } from 'drizzle-orm';

import { startDelayHop } from './delayHop';

// The spare stack of specs/084-pooler-query-hang/quickstart.md, never the owner's 544xx one.
const DIRECT = 'postgresql://postgres:postgres@127.0.0.1:58422/postgres';
const POOLER_PORT = 58429;
const HOP_PORT = 58510;
const SNAPS_PER_GAME = 40;

const [games = 1, delay = 5, poolSize = 5] = process.argv.slice(2).map(Number);

function facadeOn(db: Database) {
  return new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] ?? 0;
}

async function weekOneGames(db: Database, count: number): Promise<string[]> {
  const teams = (await db.execute(sql`select id from teams order by id`)) as unknown as {
    id: string;
  }[];
  const ids: string[] = [];
  for (let index = 0; index < count; index++) {
    const team = teams[index % teams.length]!.id;
    const user = crypto.randomUUID();
    await db.execute(
      sql`insert into auth.users (id, email) values (${user}, ${`${user}@load.test`})`
    );
    const career = await startCareer(db, user, team);
    const [game] = (await db.execute(
      sql`select id from games where season_id = ${career.seasonId} and week = 1 and ${team} in (home_team_id, away_team_id)`
    )) as unknown as { id: string }[];
    ids.push(game!.id);
  }
  return ids;
}

async function playOne(url: string, gameId: string, finish: boolean) {
  const connection = createPoolerDatabase(url, { max: poolSize });
  const facade = facadeOn(connection.db);
  const snaps: number[] = [];
  try {
    let started = performance.now();
    await facade.executeLiveOpeningKickoff(gameId, 'home');
    const kickoff = performance.now() - started;
    if (finish) {
      started = performance.now();
      await facade.finishLiveGame(gameId);
      return { kickoff, snaps, finish: performance.now() - started };
    }
    for (let snap = 0; snap < SNAPS_PER_GAME; snap++) {
      started = performance.now();
      const { gameState } = await facade.executeLivePlay(gameId, 'auto');
      snaps.push(performance.now() - started);
      if (gameState.isCompleted) break;
    }
    return { kickoff, snaps };
  } finally {
    await connection.close();
  }
}

async function main(): Promise<void> {
  const hop = await startDelayHop(POOLER_PORT, HOP_PORT, delay);
  const direct = createDatabase(DIRECT);
  try {
    const ids = await weekOneGames(direct.db, games + 1);
    const results = await Promise.allSettled(ids.slice(1).map((id) => playOne(hop.url, id, false)));
    const finished = await playOne(hop.url, ids[0]!, true);
    const played = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value] : []
    );
    const errors = results.flatMap((result) =>
      result.status === 'rejected' ? [String(result.reason)] : []
    );
    const snaps = played.flatMap((result) => result.snaps);
    const kickoffs = played.map((result) => result.kickoff);
    const ms = (value: number) => `${value.toFixed(0)} ms`;
    console.log(
      `${games} games, ${delay} ms each way, pool ${poolSize}: ` +
        `snaps ${snaps.length} p50 ${ms(percentile(snaps, 50))} p95 ${ms(percentile(snaps, 95))} max ${ms(Math.max(0, ...snaps))}; ` +
        `kickoff p50 ${ms(percentile(kickoffs, 50))} max ${ms(Math.max(0, ...kickoffs))}; ` +
        `Sim to End ${((finished.finish ?? 0) / 1000).toFixed(1)} s; ` +
        `errors ${errors.length}${errors.length > 0 ? `: ${[...new Set(errors)].join(' | ')}` : ''}`
    );
  } finally {
    await direct.close();
    hop.close();
  }
}

void main();
