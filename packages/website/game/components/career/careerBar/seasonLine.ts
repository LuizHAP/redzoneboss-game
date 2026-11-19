import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type { DraftState } from '@endzone/shared/types/draft';
import type { HubRecord, HubSeason, HubWeekCard } from '@endzone/shared/types/hub';
import { roundOfWeek } from '@endzone/shared/utils/playoffWeeks';

import { phaseLabel } from './phaseLabel';

import { recordLabel } from '@game/lib/career/recordLabel';

function notStarted(season: HubSeason): boolean {
  return season.status === 'upcoming' || season.status === 'preseason';
}

export function seasonLine(
  season: HubSeason | null,
  weekCard: HubWeekCard | null,
  record: HubRecord,
  playoffSeed: { seed: number | null; conference: string } | null = null,
  draft: DraftState | undefined = undefined
): string {
  if (!season) return `${new Date().getFullYear()} Season · Not started`;
  const wlt = recordLabel(record);
  if (draft !== undefined && draft !== 'complete') {
    return `${season.year} Offseason · Draft in progress · ${wlt}`;
  }
  if (weekCard?.state === 'seasonComplete') {
    return `Season complete · ${season.year} Season · ${wlt}`;
  }
  if (weekCard?.state === 'noGames' && notStarted(season)) {
    return `${season.year} ${phaseLabel(season.status)} · Not started · ${wlt}`;
  }
  if (weekCard?.state === 'noGames') {
    const phase = season.status === 'completed' ? 'Season' : phaseLabel(season.status);
    const over = season.status === 'playoffs' ? 'Season over' : 'Complete';
    return `${season.year} ${phase} · ${over} · ${wlt}`;
  }
  if (season.status === 'playoffs') {
    const round = roundOfWeek(season.totalWeeks, season.currentWeek);
    const seed =
      playoffSeed?.seed == null ? '' : ` · ${playoffSeed.conference} #${playoffSeed.seed} seed`;
    return `${round === null ? 'Playoffs' : ROUND_NAMES[round]} · ${season.year} Season · ${wlt}${seed}`;
  }
  return `Week ${season.currentWeek} · ${season.year} ${phaseLabel(season.status)} · ${wlt}`;
}
