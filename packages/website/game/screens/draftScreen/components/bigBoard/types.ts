import type { BoardProspect } from '@endzone/shared/types/draft';

export interface BigBoardProps {
  board: BoardProspect[];
  canDraft: boolean;
  busy: boolean;
  onDraft: (prospect: BoardProspect) => void;
}
