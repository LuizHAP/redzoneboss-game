import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '@endzone/league/services/backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '@endzone/league/services/backgroundGameSimulation/playExecutionService';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { kickoff } from './kickoff';
import { playSnap } from './playSnap';

import { getDatabase } from '@game/server/db/database';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';

vi.mock('@game/server/liveGame/liveGameFacade', () => ({
  liveGameFacade: () => {
    const db = getDatabase();
    const facade = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );
    const executeLivePlay = facade.executeLivePlay.bind(facade);
    facade.executeLivePlay = async (...args) => {
      const played = await executeLivePlay(...args);
      const { aggressiveness: _level, ...play } = played.play;
      return { ...played, play };
    };
    return facade;
  },
}));

describe('play_called for a play that carries no level', () => {
  let gameId: string;

  beforeEach(async () => {
    const db = await openServerTestDatabase();
    const player = await teamPlayerForTest(db);
    ({ gameId } = await teamGameForTest(db, player));
  });

  it('still fires, with no aggressiveness property', async () => {
    const kicked = await kickoff({ gameId, receivingTeam: 'home', snap: 0 });
    if (!kicked.ok) throw new Error('refused');
    const played = await playSnap({ gameId, playType: 'auto', snap: kicked.data.nextSnap });
    if (!played.ok) throw new Error('refused');

    expect(played.data.play.aggressiveness).toBeUndefined();
    const sent = serverEventsForTest('play_called');
    expect(sent).toHaveLength(1);
    expect(sent[0]?.properties).toEqual({
      game_id: gameId,
      week: expect.any(Number),
      play_type: played.data.play.playType,
      first_of_game: true,
    });
  }, 120_000);
});
