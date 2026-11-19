import type { DraftPageData } from '@endzone/shared/types/draft';

import type { DraftHandlers } from '../../types';

export interface ClockPanelProps {
  page: DraftPageData;
  handlers: DraftHandlers;
}
