import type { ContractsTableProps } from './types';

import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import { formatMoney, formatYears } from '@game/lib/market/formatMoney';

const HEAD = 'px-2 py-2.5 font-semibold';

export function ContractsTable({
  id,
  title,
  note,
  contracts,
  column,
  empty,
  footer,
}: ContractsTableProps) {
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 id={id} className="font-display text-sm font-semibold uppercase tracking-wider">
          {title}
        </h2>
        {note !== undefined && <span className="text-[13px] text-muted-foreground">{note}</span>}
      </div>
      {contracts.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                <th scope="col" className={`${HEAD} px-4`}>
                  Player
                </th>
                <th scope="col" className={HEAD}>
                  OVR
                </th>
                <th scope="col" className={`${HEAD} text-right`}>
                  {column === 'age' ? 'Age' : 'Years'}
                </th>
                <th scope="col" className={`${HEAD} px-4 text-right`}>
                  Salary
                </th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((contract) => (
                <tr key={contract.playerId} className="border-t">
                  <td className="px-4 py-2.5">
                    <span className="font-semibold">{contract.name}</span>{' '}
                    <span className="text-xs text-muted-foreground">{contract.position}</span>
                  </td>
                  <td className="px-2 py-2.5">
                    <OvrChip rating={contract.overall} />
                  </td>
                  <td className="px-2 py-2.5 text-right tabular-nums">
                    {column === 'age' ? contract.age : formatYears(contract.yearsLeft)}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatMoney(contract.salary)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap justify-between gap-2 border-t px-4 py-3 text-[13px] text-muted-foreground">
        {footer}
      </div>
    </section>
  );
}
