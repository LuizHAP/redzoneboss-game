import type { JobPage } from '@endzone/shared/types/job';
import type { PressView } from '@endzone/shared/types/press';

export interface JobScreenProps {
  page: JobPage;
  press: PressView | null;
}
