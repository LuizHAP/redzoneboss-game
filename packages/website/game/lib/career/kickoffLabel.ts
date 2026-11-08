import type { HubKickoff } from '@endzone/shared/types/hub';

import { gameDateLabel } from './gameDateLabel';

export function kickoffDayTime(kickoff: HubKickoff): string {
  const day = new Date(kickoff.date)
    .toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
    .toUpperCase();
  return `${day} ${kickoff.time}`;
}

export function kickoffDateTime(kickoff: HubKickoff): string {
  return `${gameDateLabel(kickoff.date)} · ${kickoff.time}`;
}
