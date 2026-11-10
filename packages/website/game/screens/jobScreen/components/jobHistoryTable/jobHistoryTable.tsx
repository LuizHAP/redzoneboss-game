import type { JobHistoryTableProps } from './types';

import { jobFactorText } from '@game/lib/job/jobFactorText';
import { TEXT_CLASS, deltaTone, signed } from '@game/lib/job/jobTones';
import { cn } from '@game/lib/utils';

function Delta({ value }: { value: number }) {
  return (
    <td className={cn('px-2 py-2.5 text-right font-bold', TEXT_CLASS[deltaTone(value)])}>
      {signed(value)}
    </td>
  );
}

export function JobHistoryTable({ history }: JobHistoryTableProps) {
  const rows = [...history].reverse();
  return (
    <section
      aria-label="What moved the numbers"
      className="overflow-hidden rounded-lg border bg-card"
    >
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider">What moved the numbers</h2>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No games yet. The table fills after the first game of your team.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-[13px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-2.5 font-bold">Week</th>
                <th className="px-2 py-2.5 font-bold">Game</th>
                <th className="px-2 py-2.5 text-right font-bold">Owner</th>
                <th className="px-2 py-2.5 text-right font-bold">Fans</th>
                <th className="px-2 py-2.5 text-right font-bold">Locker room</th>
                <th className="px-4 py-2.5 font-bold">Why</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.week} className="border-t">
                  <td className="px-4 py-2.5 text-muted-foreground">{row.week}</td>
                  <td className="whitespace-nowrap px-2 py-2.5 font-semibold">{row.game}</td>
                  <Delta value={row.deltas.owner} />
                  <Delta value={row.deltas.fans} />
                  <Delta value={row.deltas.lockerRoom} />
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {row.factors.map(jobFactorText).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
