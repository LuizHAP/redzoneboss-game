import type { BoardProspect } from '@endzone/shared/types/draft';
import type { RosterNeed } from '@endzone/shared/types/rosterNeeds';

export interface BigBoardProps {
  board: BoardProspect[];
  needs: RosterNeed[];
  canDraft: boolean;
  busy: boolean;
  onDraft: (prospect: BoardProspect) => void;
}
