import type { RenewalOfferPanelProps } from './types';
import { useRenewalOffer } from './useRenewalOffer';

import { CapImpactTable } from '@game/components/market/capImpactTable/capImpactTable';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { factorText } from '@game/lib/renewals/renewalOutcome';
import { cn } from '@game/lib/utils';

const YEARS = [1, 2, 3, 4, 5];
const FIELD =
  'min-h-11 w-full rounded-md border border-input bg-background px-3 font-display text-lg font-semibold tabular-nums disabled:opacity-60';
const TONE = {
  good: 'text-green-600 dark:text-green-400',
  mid: 'text-amber-600 dark:text-amber-400',
  bad: 'text-red-600 dark:text-red-400',
};
const BANNER = {
  good: 'border-green-500/40 bg-green-500/10',
  mid: 'border-amber-500/40 bg-amber-500/10',
  bad: 'border-red-500/40 bg-red-500/10',
};

export function RenewalOfferPanel(props: RenewalOfferPanelProps) {
  const { page, row } = props;
  const offer = useRenewalOffer(props);
  const salary = offer.salary ?? 0;
  const spaceAfter = page.space - (offer.renewed ? 0 : salary);
  const payrollAfter = page.payroll + (offer.renewed ? 0 : salary);
  const result =
    offer.outcome?.kind === 'result' && !offer.outcome.result.accepted
      ? offer.outcome.result
      : null;

  return (
    <section
      aria-label="Offer panel"
      data-testid="renewal-offer-panel"
      className="min-w-0 flex-[1_1_360px] overflow-hidden rounded-lg border bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase leading-tight">{row.name}</h2>
          <p className="text-[13px] text-muted-foreground">
            {row.position} · age {row.age} · now {formatMoney(row.salary)} · asks{' '}
            {formatMoney(row.askSalary)} for {formatYears(row.askYears)}
          </p>
        </div>
        <OvrChip rating={row.overall} size="lg" />
      </div>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {offer.banner !== null && (
          <div
            role="status"
            className={cn('rounded-lg border px-3.5 py-3', BANNER[offer.banner.tone])}
          >
            <div
              className={cn(
                'font-display text-base font-bold uppercase tracking-wide',
                TONE[offer.banner.tone]
              )}
            >
              {offer.banner.title}
            </div>
            <p className="mt-1 text-sm">{offer.banner.text}</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
            Salary per year ($M)
            <input
              inputMode="decimal"
              className={FIELD}
              value={offer.salaryText}
              disabled={offer.renewed}
              onChange={(event) => offer.setSalaryText(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
            Years
            <select
              className={FIELD}
              value={offer.years}
              disabled={offer.renewed}
              onChange={(event) => offer.setYears(Number(event.target.value))}
            >
              {YEARS.map((years) => (
                <option key={years} value={years}>
                  {formatYears(years)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <CapImpactTable
            rows={[
              {
                label: `${page.year} cap space`,
                before: formatMoney(page.space),
                after: formatMoney(spaceAfter),
                tone: spaceAfter < 0 ? 'bad' : 'neutral',
              },
              {
                label: 'Payroll',
                before: formatMoney(page.payroll),
                after: formatMoney(payrollAfter),
                tone: payrollAfter > page.cap ? 'bad' : 'neutral',
              },
              {
                label: 'Above floor by',
                before: formatMoney(page.payroll - page.floor),
                after: formatMoney(payrollAfter - page.floor),
              },
            ]}
          />
        </div>
        {result?.interest !== undefined && result.factors !== undefined && (
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              His interest · {result.interest}
            </div>
            <ul className="mt-2 flex flex-col gap-1 text-[13px]">
              {result.factors.map((factor) => (
                <li key={factor.tag} className="flex gap-2.5">
                  <span className={cn('min-w-14 font-bold capitalize', TONE[factor.tone])}>
                    {factor.tag}
                  </span>
                  <span className="text-muted-foreground">{factorText(factor, row, salary)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex justify-end">
          <Button
            className="min-h-11 font-bold"
            disabled={offer.blocked || offer.sending}
            onClick={() => void offer.send()}
          >
            {offer.renewed ? 'Renewed' : 'Offer renewal'}
          </Button>
        </div>
      </div>
    </section>
  );
}
