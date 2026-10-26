import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type { HubSeason } from '@endzone/shared/types/hub';
import { nextRound, roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

export function advanceLabel(season: Pick<HubSeason, 'status' | 'totalWeeks'>, week: number) {
  if (season.status === 'regular') {
    return week >= season.totalWeeks ? 'Start the playoffs' : `Advance to week ${week + 1}`;
  }
  const round = roundOfWeek(season.totalWeeks, week);
  const next = round === null ? null : nextRound(round);
  return next === null ? 'Finish the season' : `Advance to the ${ROUND_NAMES[next]}`;
}
