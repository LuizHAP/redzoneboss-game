import type { Play } from '@endzone/database/schema/schema';
import type { GameInjury } from '@endzone/shared/types/injury';

import type { BackgroundGameWorker, LiveInjuryView } from './types';

const FOLLOW_UP_TYPES = new Set(['kickoff', 'extra_point', 'two_point_conversion']);

function viewOf(
  worker: Pick<BackgroundGameWorker, 'homeTeamId'>,
  injury: GameInjury
): LiveInjuryView {
  return {
    playerId: injury.playerId,
    playerName: injury.playerName,
    side: injury.teamId === worker.homeTeamId ? 'home' : 'away',
    teamId: injury.teamId,
    position: injury.position,
    injury: injury.name,
    weeks: injury.weeks,
    starter: injury.starter,
  };
}

// What a request drew: the game's injuries from the number it started with.
export function injuryViewsOf(worker: BackgroundGameWorker, from: number): LiveInjuryView[] {
  return (worker.injuries ?? []).slice(from).map((injury) => viewOf(worker, injury));
}

// Where each injury sits in the saved plays: after the snap it came on, or after the kickoffs and
// tries that followed that snap when a returned kickoff hurt him.
export function injuriesAfterPlays(
  worker: Pick<BackgroundGameWorker, 'homeTeamId' | 'injuries'>,
  saved: Pick<Play, 'playType'>[]
): Array<LiveInjuryView & { afterPlay: number }> {
  const snapRows = saved.flatMap((play, index) =>
    FOLLOW_UP_TYPES.has(play.playType) ? [] : [index]
  );
  return (worker.injuries ?? []).map((injury) => {
    const snap = snapRows[injury.playCount] ?? saved.length - 1;
    const nextSnap = snapRows[injury.playCount + 1];
    const afterPlay = injury.afterKickoff === true ? (nextSnap ?? saved.length) - 1 : snap;
    return { ...viewOf(worker, injury), afterPlay: Math.max(0, afterPlay) };
  });
}
