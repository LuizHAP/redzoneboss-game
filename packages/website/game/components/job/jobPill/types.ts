import type { ReactNode } from 'react';

import type { JobTone } from '@game/lib/job/types';

export interface JobPillProps {
  tone: JobTone;
  children: ReactNode;
}
