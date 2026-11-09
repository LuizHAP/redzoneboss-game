import type { NewsViewSource } from '@/lib/analytics/eventProperties';

export interface NewsViewTrackerProps {
  source: NewsViewSource;
  count: number;
}
