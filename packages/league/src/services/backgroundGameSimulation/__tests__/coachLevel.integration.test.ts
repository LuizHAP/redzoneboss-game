import { games, seasons } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { editLiveSituation, readLiveSituation } from '@endzone/league/testing/liveGameTestHelpers';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let gameId: string;

beforeEach(async () => {
  const db = await initTestDatabase();
  const [season] = await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1);
  const [game] = await db.select().from(games).where(eq(games.seasonId, season!.id)).limit(1);
  gameId = game!.id;
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

const kickOff = () => backgroundGameSimulation.executeLiveOpeningKickoff(gameId, 'home', 0);
const setLevel = (
  choice: 'auto' | 'conservative' | 'balanced' | 'aggressive',
  side: 'home' | 'away' = 'home',
  snap?: number
) => backgroundGameSimulation.getInstance().setCoachLevel(gameId, side, choice, snap);

describe('the coach fixing a level', () => {
  it('starts with no choice, so both teams are automatic', async () => {
    await kickOff();

    const { gameState } = await backgroundGameSimulation.readLiveGame(gameId);

    expect(gameState.aggressiveness.home.fixed).toBe(false);
    expect(gameState.aggressiveness.away.fixed).toBe(false);
  });

  it("fixes a level on the player's side only and is in force on the next play", async () => {
    await kickOff();

    const { aggressiveness } = await setLevel('aggressive');

    expect(aggressiveness.home).toEqual({ level: 'aggressive', fixed: true });
    expect(aggressiveness.away.fixed).toBe(false);
    expect((await readLiveSituation(gameId)).coachLevels).toEqual({ home: 'aggressive' });
    await editLiveSituation(gameId, { possession: 'home' });
    const { play } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
    expect(play.aggressiveness).toBe('aggressive');
  });

  it('leaves the other side alone when the away coach fixes one', async () => {
    await kickOff();
    await setLevel('conservative', 'home');
    await setLevel('aggressive', 'away');

    expect((await readLiveSituation(gameId)).coachLevels).toEqual({
      home: 'conservative',
      away: 'aggressive',
    });
  });

  it('is removed by auto', async () => {
    await kickOff();
    await setLevel('aggressive');

    const { aggressiveness } = await setLevel('auto');

    expect(aggressiveness.home.fixed).toBe(false);
    expect((await readLiveSituation(gameId)).coachLevels).toBeUndefined();
  });

  it('survives a reload and Sim to end', async () => {
    await kickOff();
    await setLevel('conservative');

    const read = await backgroundGameSimulation.readLiveGame(gameId);
    expect(read.gameState.aggressiveness.home).toEqual({ level: 'conservative', fixed: true });

    await backgroundGameSimulation.finishLiveGame(gameId);
    expect((await readLiveSituation(gameId)).coachLevels).toEqual({ home: 'conservative' });
  });

  it('does not change the snap number, so a snap already asked for is accepted', async () => {
    const { nextSnap } = await kickOff();
    await setLevel('aggressive');

    const { replayed, nextSnap: after } = await backgroundGameSimulation.executeLivePlay(
      gameId,
      'auto',
      undefined,
      nextSnap
    );

    expect(replayed).toBe(false);
    expect(after).toBe(nextSnap + 1);
  });

  it('answers appliesFromNextPlay by comparing the snap of the client with the saved one', async () => {
    const { nextSnap } = await kickOff();
    await backgroundGameSimulation.executeLivePlay(gameId, 'auto', undefined, nextSnap);

    expect((await setLevel('balanced', 'home', nextSnap)).appliesFromNextPlay).toBe(true);
    expect((await setLevel('balanced', 'home', nextSnap + 1)).appliesFromNextPlay).toBe(false);
    expect((await setLevel('balanced')).appliesFromNextPlay).toBe(false);
  });

  it('keeps the last of two quick changes', async () => {
    await kickOff();

    await Promise.all([setLevel('aggressive'), setLevel('conservative')]);
    await setLevel('balanced');

    expect((await readLiveSituation(gameId)).coachLevels).toEqual({ home: 'balanced' });
  });

  it('refuses a game with no kickoff', async () => {
    await expect(setLevel('aggressive')).rejects.toThrow('Game has not kicked off');
  });

  it('refuses a finished game', async () => {
    await kickOff();
    await backgroundGameSimulation.finishLiveGame(gameId);

    await expect(setLevel('aggressive')).rejects.toThrow('Game is over');
  });
});
