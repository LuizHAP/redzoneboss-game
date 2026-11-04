import { games, plays, seasons, teams } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import type { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { seedOf } from '@endzone/league/services/backgroundGameSimulation/snapSeed/snapSeed';
import type { LiveGameStateView } from '@endzone/league/services/backgroundGameSimulation/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import {
  editLiveSituation,
  liveWorkerOf,
  useLiveRandom,
} from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { oneGamePerWeek } from '@endzone/league/testing/weekGameTestHelpers';
import { and, desc, eq, ne } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let weekOneGames: Array<typeof games.$inferSelect>;
let facade: BackgroundGameSimulationFacade;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  weekOneGames = await oneGamePerWeek(seasonId, 5);
  facade = (
    backgroundGameSimulation as unknown as { getInstance(): BackgroundGameSimulationFacade }
  ).getInstance();
});

/** Runs the home team in from the 1, 3-0 up, until it scores. */
async function scoreTouchdown(
  gameId: string,
  clock: { quarter: number; timeRemaining: number }
): Promise<LiveGameStateView> {
  await facade.executeLivePlay(gameId, 'auto');
  // Likely rolls succeed, so the run usually scores; when it comes up short, or penalties
  // (rolled on their own stream) flag it, the test runs it again.
  const restoreRandom = useLiveRandom(facade, (id, change) => {
    const rng = new RandomGenerator(seedOf(id, change));
    vi.spyOn(rng, 'rollSuccess').mockImplementation((probability) => probability > 0.5);
    return rng;
  });
  let state: LiveGameStateView | undefined;
  try {
    for (let attempt = 0; attempt < 20 && (state?.homeScore ?? 0) < 9; attempt++) {
      await editLiveSituation(gameId, {
        ...clock,
        possession: 'home',
        down: 1,
        distance: 1,
        yardLine: 99,
        homeScore: 3,
        awayScore: 0,
        homeByQuarter: [3, 0, 0, 0, 0],
        awayByQuarter: [0, 0, 0, 0, 0],
      });
      ({ gameState: state } = await facade.executeLivePlay(gameId, 'run'));
    }
  } finally {
    restoreRandom();
  }
  return state!;
}

describe('the score by quarter in a live game', () => {
  // The broadcast's line score stayed at 0 in every quarter while the total went up.
  it('keeps a touchdown and its try in the quarter that ran out on the play', async () => {
    const state = await scoreTouchdown(weekOneGames[0]!.id, { quarter: 1, timeRemaining: 2 });

    expect(state.quarter).toBe(2);
    expect(state.homeScore).toBeGreaterThanOrEqual(9);
    expect(state.homeByQuarter).toEqual([state.homeScore, 0, 0, 0, 0]);
    expect(state.awayByQuarter).toEqual([state.awayScore, 0, 0, 0, 0]);
  });

  it('adds up to the final score when the server plays the game out', async () => {
    const gameId = weekOneGames[1]!.id;
    await facade.executeLivePlay(gameId, 'auto');

    const { gameState: final } = await facade.finishLiveGame(gameId);

    const sum = (points: number[]) => points.reduce((total, p) => total + p, 0);
    expect(final.isCompleted).toBe(true);
    expect(sum(final.homeByQuarter)).toBe(final.homeScore);
    expect(sum(final.awayByQuarter)).toBe(final.awayScore);
  });
});

describe('the play-by-play of a live game', () => {
  const lastPlay = async (gameId: string, playType: (typeof plays.$inferSelect)['playType']) =>
    (
      await db
        .select({ description: plays.description, playerId: plays.playerId })
        .from(plays)
        .where(and(eq(plays.gameId, gameId), eq(plays.playType, playType)))
        .orderBy(desc(plays.sequence))
        .limit(1)
    )[0]!;

  const homeStarter = async (gameId: string, role: 'k' | 'p') => {
    const roster = (await liveWorkerOf(facade, gameId)).sharedHomeRoster!;
    return roster.players.find((player) => player.id === roster.starters.specialTeams[role])!;
  };

  // Tries and punts read "Home extra point is GOOD!" and "Away punts 51 yards, Home returns...",
  // then "NYG extra point is GOOD!": never the kicker or the punter, who got no stats for them.
  it('names the kicker of the extra point', async () => {
    const gameId = weekOneGames[2]!.id;

    await scoreTouchdown(gameId, { quarter: 2, timeRemaining: 400 });

    const kicker = await homeStarter(gameId, 'k');
    expect(await lastPlay(gameId, 'extra_point')).toEqual({
      description: `${kicker.lastName} extra point is GOOD!`,
      playerId: kicker.id,
    });
  });

  it('names the punter and the team the punt goes to', async () => {
    const game = weekOneGames[3]!;
    const [away] = await db
      .select({ abbreviation: teams.abbreviation })
      .from(teams)
      .where(eq(teams.id, game.awayTeamId));
    await facade.executeLivePlay(game.id, 'auto');
    await editLiveSituation(game.id, {
      quarter: 1,
      timeRemaining: 600,
      possession: 'home',
      down: 4,
      distance: 20,
      yardLine: 20,
    });

    await facade.executeLivePlay(game.id, 'punt');

    const punter = await homeStarter(game.id, 'p');
    const punt = await lastPlay(game.id, 'punt');
    expect(punt.playerId).toBe(punter.id);
    expect(punt.description.startsWith(`${punter.lastName} punts `)).toBe(true);
    expect(punt.description).toContain(away!.abbreviation);
  });
});

// A sack or a run stopped in the offense's own end zone gave the defense 2 points, but the saved
// play read "sacked for a loss of 11 yards" and was not marked a score, so the season's
// play-by-play could not account for the final score.
describe('a safety in the play-by-play', () => {
  it('is saved as a score that says so', async () => {
    const gameId = weekOneGames[4]!.id;
    await facade.executeLivePlay(gameId, 'auto');

    let safety = false;
    for (let attempt = 0; attempt < 300 && !safety; attempt++) {
      await editLiveSituation(gameId, {
        quarter: 2,
        timeRemaining: 600,
        possession: 'home',
        down: 1,
        distance: 10,
        yardLine: 1,
        homeScore: 0,
        awayScore: 0,
      });
      const { play } = await facade.executeLivePlay(gameId, attempt % 2 === 0 ? 'pass' : 'run');
      safety = play.points === 2 && play.scoringTeam === 'away';
    }

    expect(safety).toBe(true);
    const [saved] = await db
      .select({ description: plays.description, isScoring: plays.isScoring })
      .from(plays)
      .where(and(eq(plays.gameId, gameId), ne(plays.playType, 'kickoff')))
      .orderBy(desc(plays.sequence))
      .limit(1);
    expect(saved!.description.endsWith(', SAFETY!')).toBe(true);
    expect(saved!.isScoring).toBe(true);
  });
});
