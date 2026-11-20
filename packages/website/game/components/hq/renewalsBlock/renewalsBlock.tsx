import type { RenewalsBlockProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { HqLink } from '@game/components/hq/hqLink/hqLink';
import { JobPill } from '@game/components/job/jobPill/jobPill';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { gamePaths } from '@game/navigation/gamePaths';

const LABEL = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';

export function RenewalsBlock({ renewals, year }: RenewalsBlockProps) {
  const done = renewals.leaving === 0;
  const stats = [
    {
      label: 'Renewed',
      value: `${renewals.renewed} of ${renewals.total}`,
      hint: 'contracts ending this season',
    },
    {
      label: `${year} cap space`,
      value: formatMoney(renewals.space),
      hint: 'after the renewals made',
    },
    {
      label: 'Will leave',
      value: String(renewals.leaving),
      hint: 'go to free agency if not renewed',
    },
  ];
  return (
    <HqBlock
      title="Renewals"
      headerAction={
        <div className="flex items-center gap-3">
          <JobPill tone={done ? 'good' : 'mid'}>
            {done ? 'All renewed' : `${renewals.leaving} to renew`}
          </JobPill>
          <HqLink to={gamePaths.renewals} label="Open renewals" feature="central.renewals" />
        </div>
      }
      bodyClassName="p-0"
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4 p-4">
        {stats.map((stat) => (
          <div key={stat.label}>
            <div className={LABEL}>{stat.label}</div>
            <div className="font-display text-3xl font-bold leading-tight tabular-nums">
              {stat.value}
            </div>
            <div className="text-xs text-muted-foreground">{stat.hint}</div>
          </div>
        ))}
      </div>
      {renewals.topLeaving !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-3">
          <span className={LABEL}>Best player leaving</span>
          <span className="font-display text-base font-semibold">
            {renewals.topLeaving.name} · {renewals.topLeaving.position} ·{' '}
            {renewals.topLeaving.overall}
          </span>
          <span className="ml-auto text-[13px] text-muted-foreground">
            asks {formatMoney(renewals.topLeaving.askSalary)} for{' '}
            {formatYears(renewals.topLeaving.askYears)}
          </span>
        </div>
      )}
    </HqBlock>
  );
}
