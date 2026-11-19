import type { BoardProspect, DraftPageData, DraftPickView } from '@endzone/shared/types/draft';

export interface DraftScreenProps {
  page: DraftPageData;
  year: number;
}

export interface DraftHandlers {
  busy: boolean;
  error: string | null;
  onDraft: (prospect: BoardProspect) => void;
  onAuto: () => void;
  onPass: () => void;
  onSim: (mode: 'next' | 'to_my_pick' | 'to_end') => void;
}

export type { DraftPickView };
