import type { renderLiveGame } from './liveGameHarness';

export type LiveSpeed = 'fast' | 'detailed';

export type LiveGameHarness = ReturnType<typeof renderLiveGame>;
