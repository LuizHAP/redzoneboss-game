import 'server-only';

import type { ClosedWeek } from '@endzone/league/services/leagues/types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import type { AnalyticsPerson } from '@game/server/analytics/types';

export function sendLeagueWeekClosed(
  person: AnalyticsPerson,
  groupId: string,
  closes: ClosedWeek[]
): void {
  for (const close of closes) {
    captureServerEvent(person, 'league_week_closed', {
      group_id: groupId,
      week: close.week,
      via: close.via,
      humans: close.humans,
      humans_ready: close.humansReady,
      ai_played: close.aiTeamIds.length,
    });
  }
}
