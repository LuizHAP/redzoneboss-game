import type { JobFactorRowProps } from './types';

import { jobFactorText } from '@game/lib/job/jobFactorText';
import { TEXT_CLASS, deltaTone, signed } from '@game/lib/job/jobTones';
import { cn } from '@game/lib/utils';

export function JobFactorRow({ factor }: JobFactorRowProps) {
  return (
    <li className="flex items-baseline gap-3 border-t px-4 py-2 text-[13px]">
      <span className={cn('min-w-8 font-bold', TEXT_CLASS[deltaTone(factor.delta)])}>
        {signed(factor.delta)}
      </span>
      <span>
        {jobFactorText(factor)}
        <span className="text-muted-foreground"> · Week {factor.week}</span>
      </span>
    </li>
  );
}
