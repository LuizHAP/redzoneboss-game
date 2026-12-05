import { DEMO_MAX_SNAPS } from './demoGameLimits';
import { demoSituationOf } from './demoSituationOf';
import { inertDatabase } from './inertDatabase';
import { openDemoWorker } from './openDemoWorker';
import type {
  DemoFinished,
  DemoFinishInput,
  DemoKickedOff,
  DemoKickoffInput,
  DemoPlayed,
  DemoSnapInput,
} from './types';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulation/backgroundGameSimulationFacade';
import type { LiveRosters } from '../backgroundGameSimulation/liveGameStore/types';
import { PlayExecutionService } from '../backgroundGameSimulation/playExecutionService';

export class DemoGameFacade extends BackgroundGameSimulationFacade {
  constructor(private readonly rosters: LiveRosters) {
    const db = inertDatabase();
    super(new PlayExecutionService(new DrizzlePlayerRepository(db)), db);
  }

  async playOpeningKickoff(input: DemoKickoffInput): Promise<DemoKickedOff> {
    const snap = input.snap ?? input.situation.playCount;
    const worker = openDemoWorker(input.gameId, this.rosters, input.situation);
    this.seedForChange(worker, snap);
    const { kickoff } = await this.playLiveOpeningKickoff(worker, input.receivingTeam);
    return {
      kickoff,
      gameState: this.formatLiveGameState(worker),
      nextSnap: snap + 1,
      week: [],
      replayed: false,
      situation: demoSituationOf(worker),
    };
  }

  async playOneSnap(input: DemoSnapInput): Promise<DemoPlayed> {
    const snap = input.snap ?? input.situation.playCount;
    const worker = openDemoWorker(input.gameId, this.rosters, input.situation);
    this.seedForChange(worker, snap);
    const { play, followUps } = await this.playLivePlay(
      worker,
      input.playType,
      input.tacticalDecision
    );
    return {
      ...this.formatLivePlayResponse(worker, play, followUps, []),
      week: [],
      nextSnap: snap + 1,
      replayed: false,
      firstOfGame: worker.playCount === 1,
      situation: demoSituationOf(worker),
    };
  }

  async finishQuarter(input: DemoFinishInput): Promise<DemoFinished> {
    let snap = input.snap ?? input.situation.playCount;
    const worker = openDemoWorker(input.gameId, this.rosters, input.situation);
    const finishedNow = !worker.isCompleted;
    const allowed = input.maxPlays ?? DEMO_MAX_SNAPS - input.situation.playCount;
    for (let played = 0; played < allowed && !worker.isCompleted; played++) {
      this.seedForChange(worker, snap);
      try {
        await this.playLivePlay(worker, 'auto');
      } catch (error) {
        if (!(error instanceof Error) || error.message !== 'Game is over') throw error;
        break;
      }
      snap++;
    }
    return {
      gameState: this.formatLiveGameState(worker),
      nextSnap: snap,
      finishedNow,
      injuries: [],
      boxScore: null,
      situation: demoSituationOf(worker),
    };
  }
}
