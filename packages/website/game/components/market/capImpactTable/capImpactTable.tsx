import type { CapImpactTableProps, ImpactTone } from './types';

import { cn } from '@game/lib/utils';

const TONES: Record<ImpactTone, string> = {
  good: 'text-green-600 dark:text-green-400',
  bad: 'text-red-600 dark:text-red-400',
  neutral: '',
};

export function CapImpactTable({ rows }: CapImpactTableProps) {
  return (
    <table className="w-full border-collapse overflow-hidden text-sm tabular-nums">
      <thead>
        <tr className="bg-muted text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
          <th scope="col" className="px-3 py-2 text-left">
            Cap impact
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            Before
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            After
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-t">
            <th scope="row" className="px-3 py-2 text-left font-normal text-muted-foreground">
              {row.label}
            </th>
            <td className="px-3 py-2 text-right">{row.before}</td>
            <td className={cn('px-3 py-2 text-right font-bold', TONES[row.tone ?? 'neutral'])}>
              {row.after}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
