import type { NewsPage } from '@endzone/shared/types/news';

import type { NewsViewSource } from '@/lib/analytics/eventProperties';

export interface NewsScreenProps {
  news: NewsPage | null;
  source: NewsViewSource;
}
