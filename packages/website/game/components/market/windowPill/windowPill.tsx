import type { WindowPillProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';

export function WindowPill({ window }: WindowPillProps) {
  return window === 'closed' ? (
    <JobPill tone="mid">Window closed</JobPill>
  ) : (
    <JobPill tone="good">Free agency open</JobPill>
  );
}
