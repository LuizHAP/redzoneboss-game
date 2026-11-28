import type { HubRecord, HubSeasonResult, HubTeam } from '@endzone/shared/types/hub';
import type { RenewalLeaving } from '@endzone/shared/types/renewal';

import type { OwnSeasonCard } from '@game/server/data/seasonCard/types';

export interface SeasonCompleteViewProps {
  result: HubSeasonResult;
  team: HubTeam;
  record: HubRecord;
  leaving?: RenewalLeaving[];
  /** Undefined where the page read no card; null when the season has none yet. */
  seasonCard?: OwnSeasonCard | null | undefined;
}
