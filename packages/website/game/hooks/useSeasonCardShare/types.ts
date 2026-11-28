import type { SeasonCardFormat } from '@endzone/shared/types/seasonCard';

import type { ActionResult } from '@game/server/actions/types';

export interface SeasonCardRef {
  id: string;
  year: number;
}

export interface SeasonCardShare {
  /** Empty until the page runs in the browser, which knows the address it is on. */
  shareUrl: string;
  copyLink: () => Promise<'copied' | 'refused'>;
  trackDownload: (format: SeasonCardFormat) => void;
  deleteCard: () => Promise<ActionResult<{ deleted: true }>>;
  isDeleting: boolean;
}
