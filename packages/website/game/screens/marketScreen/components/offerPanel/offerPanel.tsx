import Link from 'next/link';

import { OfferBanner } from './components/offerBanner/offerBanner';
import type { OfferPanelProps, OfferTarget } from './types';
import { useOffer } from './useOffer';

import { CapImpactTable } from '@game/components/market/capImpactTable/capImpactTable';
import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { gamePaths } from '@game/navigation/gamePaths';

const YEARS = [1, 2, 3, 4, 5];
const FIELD =
  'min-h-11 w-full rounded-md border border-input bg-background px-3 font-display text-lg font-semibold tabular-nums disabled:opacity-60';

function OfferForm({ target, onClose }: { target: OfferTarget; onClose: () => void }) {
  const { agent } = target;
  const offer = useOffer(target);
  const salary = offer.salary ?? 0;
  const accepted = offer.outcome?.kind === 'accepted';
  const locked = offer.outcome !== null;
  const spaceAfter = target.space - salary;
  const payrollAfter = target.payroll + salary;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <DialogTitle className="font-display text-2xl font-bold uppercase leading-tight">
            {agent.name}
          </DialogTitle>
          <DialogDescription className="text-[13px]">
            {agent.position} · age {agent.age} · asking {formatMoney(agent.askSalary)} for{' '}
            {formatYears(agent.askYears)}
          </DialogDescription>
        </div>
        <OvrChip rating={agent.overall} size="lg" />
      </div>
      <div className="flex flex-col gap-4 px-4 pb-4">
        {offer.banner !== null && <OfferBanner banner={offer.banner} />}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
            Salary per year ($M)
            <input
              inputMode="decimal"
              className={FIELD}
              value={offer.salaryText}
              disabled={locked}
              onChange={(event) => offer.setSalaryText(event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground">
            Years
            <select
              className={FIELD}
              value={offer.years}
              disabled={locked}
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
                label: 'Cap space',
                before: formatMoney(target.space),
                after: formatMoney(spaceAfter),
                tone: spaceAfter < 0 ? 'bad' : 'neutral',
              },
              {
                label: 'Payroll',
                before: formatMoney(target.payroll),
                after: formatMoney(payrollAfter),
                tone: payrollAfter > target.cap ? 'bad' : 'neutral',
              },
              {
                label: 'Above floor by',
                before: formatMoney(target.payroll - target.floor),
                after: formatMoney(payrollAfter - target.floor),
              },
            ]}
          />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {accepted ? (
            <>
              <Button variant="outline" className="min-h-11" onClick={onClose}>
                Back to free agents
              </Button>
              <Button asChild className="min-h-11 font-bold">
                <Link href={gamePaths.roster}>Open Roster</Link>
              </Button>
            </>
          ) : locked ? (
            <>
              <Button variant="outline" className="min-h-11" onClick={onClose}>
                Close
              </Button>
              <Button className="min-h-11 font-bold" onClick={offer.reopen}>
                Change offer
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" className="min-h-11" onClick={onClose}>
                Cancel
              </Button>
              <Button
                className="min-h-11 font-bold"
                disabled={offer.blocked || offer.sending}
                onClick={() => void offer.send()}
              >
                Send offer
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function OfferPanel({ target, onClose }: OfferPanelProps) {
  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-[90dvh] max-w-xl gap-0 overflow-y-auto p-0"
        data-testid="offer-panel"
      >
        {target !== null && (
          <OfferForm key={target.agent.playerId} target={target} onClose={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}
