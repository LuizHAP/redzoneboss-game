import type { HubRecord, HubTeam } from '@endzone/shared/types/hub';

import { recordLabel } from './recordLabel';

import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';

export function seasonFinishLine(team: HubTeam, record: HubRecord, conference: string): string {
  const position = record.divisionPosition;
  const standing =
    position === null
      ? ''
      : `, ${position}${getOrdinalSuffix(position)} in the ${conference} ${team.division}`;
  return `${team.city} finished ${recordLabel(record)}${standing}.`;
}
