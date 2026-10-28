import type { HubRecapOffReason, HubWeekRecap } from '@endzone/shared/types/hub';

import { gameResult } from '@game/lib/career/resultLabel';

import type { RecapOutcome } from '@/lib/analytics/eventProperties';

const GAME_OUTCOMES = { W: 'win', L: 'loss', T: 'tie' } as const;

const OFF_OUTCOMES: Record<HubRecapOffReason, RecapOutcome> = {
  bye: 'bye',
  firstRoundBye: 'first_round_bye',
  eliminated: 'eliminated',
  outOfPlayoffs: 'out_of_playoffs',
};

export function recapOutcome(recap: HubWeekRecap, teamId: string): RecapOutcome {
  if (recap.teamGame !== null) return GAME_OUTCOMES[gameResult(recap.teamGame, teamId).outcome];
  return OFF_OUTCOMES[recap.offReason ?? 'bye'];
}
