import type { JobStatus } from '@endzone/shared/types/job';

import type { JobViewSource } from '@/lib/analytics/eventProperties';

export interface JobViewTrackerProps {
  source: JobViewSource;
  status: JobStatus;
}
