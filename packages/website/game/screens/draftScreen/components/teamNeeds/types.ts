import type { DraftNeed } from '@endzone/shared/types/draft';
import type { RosterNeed } from '@endzone/shared/types/rosterNeeds';

export interface TeamNeedsProps {
  needs: DraftNeed[];
  rosterNeeds: RosterNeed[];
}
