import type { SimulationEvent } from '@endzone/shared/types/simulation';

import { periodLabel } from './periodLabel';
import type { SavedPlay } from './readLiveGame';
import type { TeamInfo } from './types';

import { fieldPositionLabel } from '@game/lib/fieldPositionLabel';

const FOLLOW_UPS = new Set(['kickoff', 'extra_point', 'two_point_conversion']);

/** The play-by-play of a reopened game, rebuilt from its saved plays as the live log writes it. */
export function savedPlayLog(
  gameId: string,
  plays: SavedPlay[],
  homeTeam: TeamInfo,
  awayTeam: TeamInfo
): SimulationEvent[] {
  return plays.map((play) => {
    const quarter = periodLabel(play.quarter);
    const abbreviation = (play.teamId === homeTeam.id ? homeTeam : awayTeam).abbreviation;
    const isTurnover = play.result === 'interception' || play.result === 'fumble';
    const common = {
      playType: play.playType,
      result: play.result,
      isScoring: play.isScoring,
      offenseTeamId: play.teamId,
    };
    // A saved kickoff carries a 1st and 10, which the log would show and count as a snap
    const details = FOLLOW_UPS.has(play.playType)
      ? { ...common, ...(play.playType === 'kickoff' ? { returnYards: play.yardsGained } : {}) }
      : {
          ...common,
          yardsGained: play.yardsGained,
          down: play.down,
          distance: play.distance,
          yardLine: play.yardLine,
          fieldPosition: fieldPositionLabel(play.yardLine),
        };
    return {
      timestamp: Date.now(),
      gameId,
      quarter: play.quarter,
      time: FOLLOW_UPS.has(play.playType)
        ? `${quarter} ${play.time}`
        : `${quarter} ${play.time} ${abbreviation}`,
      eventType: play.isScoring ? 'scoring' : isTurnover ? 'turnover' : 'play',
      description: play.description,
      details,
    };
  });
}
