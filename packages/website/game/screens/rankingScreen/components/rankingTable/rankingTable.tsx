import type { RankingTableProps } from './types';
import { RankingChange } from '../rankingChange/rankingChange';
import { RankingCoach } from '../rankingCoach/rankingCoach';

import { cn } from '@game/lib/utils';

export function RankingTable({ rows, ownUserId }: RankingTableProps) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card text-card-foreground">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[340px] border-collapse text-sm">
          <caption className="sr-only">Coaches from 4th place down</caption>
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="w-12 px-3 py-2.5 font-bold sm:px-4">
                Pos
              </th>
              <th scope="col" className="w-16 px-2 py-2.5 font-bold sm:w-24">
                Change
              </th>
              <th scope="col" className="px-2 py-2.5 font-bold">
                Coach
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-bold sm:px-4">
                Points
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const own = row.userId === ownUserId;
              return (
                <tr
                  key={row.userId}
                  data-testid="ranking-row"
                  aria-current={own ? 'true' : undefined}
                  className={cn('border-t', own && 'bg-primary/10')}
                >
                  <td className="px-3 py-2.5 font-display text-[17px] font-bold sm:px-4">
                    {row.position}
                  </td>
                  <td className="px-2 py-2.5">
                    <RankingChange change={row.change} />
                  </td>
                  <td className="max-w-0 px-2 py-2.5">
                    <RankingCoach row={row} logoClassName="h-6 w-6" />
                  </td>
                  <td className="px-3 py-2.5 text-right font-display text-[17px] font-bold sm:px-4">
                    {row.points}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
