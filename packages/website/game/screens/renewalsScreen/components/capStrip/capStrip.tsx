import type { RenewalsPage } from '@endzone/shared/types/renewal';

import { formatMoney } from '@game/lib/market/formatMoney';

const LABEL = 'text-xs font-semibold uppercase tracking-wider text-muted-foreground';

export function CapStrip({ page }: { page: RenewalsPage }) {
  const stats = [
    {
      label: `${page.year} payroll`,
      value: formatMoney(page.payroll),
      hint: 'contracts that continue plus renewals',
    },
    {
      label: `${page.year} cap space`,
      value: formatMoney(page.space),
      hint: `of the ${formatMoney(page.cap)} cap`,
    },
    {
      label: 'Contracts ending',
      value: String(page.rows.length),
      hint: 'players the coach decides on',
    },
    {
      label: 'Renewed',
      value: `${page.renewedCount} of ${page.rows.length}`,
      hint: `${page.leavingCount} will leave if you do nothing`,
    },
  ];
  return (
    <section
      aria-label="Next season's cap"
      className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4 rounded-lg border bg-card p-4"
    >
      {stats.map((stat) => (
        <div key={stat.label}>
          <div className={LABEL}>{stat.label}</div>
          <div className="font-display text-3xl font-bold leading-tight tabular-nums">
            {stat.value}
          </div>
          <div className="text-xs text-muted-foreground">{stat.hint}</div>
        </div>
      ))}
    </section>
  );
}
