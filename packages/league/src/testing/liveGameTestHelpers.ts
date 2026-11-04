/**
 * Test helpers for live games, whose situation lives in the database between requests. Tests set
 * a play up by editing the saved situation, read it back, and may swap the random source the
 * facade gives each change.
 */
import { liveGames } from '@endzone/database/schema/schema';
import type { PlayGeneratorInstance } from '@endzone/engine/playGenerator/playGenerator';
import type { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import {
  applySituation,
  parseSituation,
} from '@endzone/league/services/backgroundGameSimulation/liveGameStore/situation';
import type { Situation } from '@endzone/league/services/backgroundGameSimulation/liveGameStore/types';
import type { BackgroundGameWorker } from '@endzone/league/services/backgroundGameSimulation/types';
import { getDatabase } from '@endzone/league/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { vi, type Mock } from 'vitest';

function database() {
  const db = getDatabase();
  if (!db) throw new Error('Database not initialized');
  return db;
}

export async function readLiveSituation(gameId: string): Promise<Situation> {
  const [row] = await database().select().from(liveGames).where(eq(liveGames.gameId, gameId));
  if (row === undefined) throw new Error(`Game ${gameId} has no saved situation`);
  return parseSituation(row.situation);
}

export async function editLiveSituation(
  gameId: string,
  patch: Partial<Situation> | ((situation: Situation) => void)
): Promise<void> {
  const situation = await readLiveSituation(gameId);
  if (typeof patch === 'function') patch(situation);
  else Object.assign(situation, patch);
  await database().update(liveGames).set({ situation }).where(eq(liveGames.gameId, gameId));
}

/** The worker the next request of a live game would start from, rosters included. */
export async function liveWorkerOf(
  facade: BackgroundGameSimulationFacade,
  gameId: string
): Promise<BackgroundGameWorker> {
  const loader = facade as unknown as {
    loadLiveWorker(db: unknown, id: string): Promise<{ worker: BackgroundGameWorker }>;
  };
  const { worker } = await loader.loadLiveWorker(database(), gameId);
  applySituation(worker, await readLiveSituation(gameId));
  return worker;
}

export function useLiveRandom(
  facade: BackgroundGameSimulationFacade,
  random: (gameId: string, change: number) => RandomGenerator
): () => void {
  const target = facade as unknown as {
    liveRandom: (gameId: string, change: number) => RandomGenerator;
  };
  const previous = target.liveRandom;
  target.liveRandom = random;
  return () => {
    target.liveRandom = previous;
  };
}

type ResolvePlay = PlayGeneratorInstance['resolvePlay'];

/**
 * Records what every live request hands the shared engine's resolvePlay. Each request builds its
 * own play generator, so a spy on one request's generator never sees the next request's plays.
 */
export function recordLiveResolvePlay(facade: BackgroundGameSimulationFacade): {
  resolvePlay: Mock<ResolvePlay>;
  restore: () => void;
} {
  const target = facade as unknown as {
    seedForChange(worker: BackgroundGameWorker, change: number): void;
  };
  const seedForChange = target.seedForChange.bind(facade);
  let resolve: ResolvePlay | undefined;
  const resolvePlay = vi.fn<ResolvePlay>((...args) => resolve!(...args));
  const seed = vi.spyOn(target, 'seedForChange').mockImplementation((worker, change) => {
    seedForChange(worker, change);
    resolve = worker.sharedPlayGen!.resolvePlay;
    worker.sharedPlayGen!.resolvePlay = resolvePlay;
  });
  return { resolvePlay, restore: () => seed.mockRestore() };
}
