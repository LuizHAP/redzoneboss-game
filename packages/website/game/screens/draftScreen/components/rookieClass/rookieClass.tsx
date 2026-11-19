import type { DraftPickView } from '@endzone/shared/types/draft';

import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { Card } from '@game/components/ui/card/card';
import { gradeClass } from '@game/lib/draft/gradeClass';
import { slotLabel } from '@game/lib/draft/slotLabel';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';
import { cn } from '@game/lib/utils';

const TH = 'px-2 py-2.5 font-semibold';

export function RookieClass({
  picks,
  warning,
}: {
  picks: DraftPickView[];
  warning: number | null;
}) {
  const signed = picks.filter((pick) => pick.prospect !== null);
  return (
    <Card className="min-w-0 flex-[2_1_640px] overflow-hidden">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider">Your rookie class</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th scope="col" className={cn(TH, 'pl-4')}>
                Pick
              </th>
              <th scope="col" className={TH}>
                Player
              </th>
              <th scope="col" className={TH}>
                OVR
              </th>
              <th scope="col" className={TH}>
                Potential
              </th>
              <th scope="col" className={cn(TH, 'pr-4 text-right')}>
                Contract
              </th>
            </tr>
          </thead>
          <tbody>
            {signed.map((pick) => (
              <tr key={pick.overall} className="border-t">
                <td className="py-2.5 pl-4 pr-2 tabular-nums text-muted-foreground">
                  {slotLabel(pick)}
                </td>
                <td className="px-2 py-2.5">
                  <span className="font-semibold">{pick.prospect!.name}</span>{' '}
                  <span className="text-xs text-muted-foreground">{pick.prospect!.position}</span>
                </td>
                <td className="px-2 py-2.5">
                  <OvrChip rating={pick.prospect!.overall} />
                </td>
                <td className="px-2 py-2.5">
                  <span
                    className={cn(
                      'inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase',
                      gradeClass(pick.prospect!.potential)
                    )}
                  >
                    {pick.prospect!.potential}
                  </span>
                </td>
                <td className="py-2.5 pl-2 pr-4 text-right tabular-nums">
                  {formatMoney(pick.prospect!.salary)} · {formatYears(pick.prospect!.years)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t px-4 py-3 text-[13px] text-muted-foreground">
        Drafted, the real rating shows.
        {warning !== null && ` The roster has ${warning} players: cut down before week 1.`}
      </p>
    </Card>
  );
}
