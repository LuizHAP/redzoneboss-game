import type { HubRecord, HubSeason, HubWeekCard } from '@endzone/shared/types/hub';

import { phaseLabel } from './phaseLabel';

import { recordLabel } from '@game/lib/career/recordLabel';

export function seasonLine(
  season: HubSeason | null,
  weekCard: HubWeekCard | null,
  record: HubRecord
): string {
  if (!season) return `${new Date().getFullYear()} Season · Not started`;
  const wlt = recordLabel(record);
  if (weekCard?.state === 'noGames') {
    const phase = season.status === 'completed' ? 'Season' : phaseLabel(season.status);
    const over = season.status === 'playoffs' ? 'Season over' : 'Complete';
    return `${season.year} ${phase} · ${over} · ${wlt}`;
  }
  return `Week ${season.currentWeek} · ${season.year} ${phaseLabel(season.status)} · ${wlt}`;
}
