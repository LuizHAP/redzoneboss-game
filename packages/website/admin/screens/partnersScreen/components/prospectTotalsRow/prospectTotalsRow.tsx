import { COUNTED_STATUSES } from '@admin/lib/prospects/prospectTotals';
import type { ProspectStatus } from '@admin/lib/prospects/types';

const TITLES: Record<(typeof COUNTED_STATUSES)[number], string> = {
  new: 'Novos',
  dm_sent: 'DM enviada',
  follow_up: 'Follow-up',
  replied: 'Responderam',
  accepted: 'Aceitaram',
};

export function ProspectTotalsRow({ totals }: { totals: Record<ProspectStatus, number> }) {
  return (
    <section
      aria-label="Resumo"
      className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3"
    >
      {COUNTED_STATUSES.map((status) => (
        <div
          key={status}
          className="flex flex-col gap-1.5 rounded-xl border border-admin-line bg-admin-surface px-[18px] py-4"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-admin-muted">
            {TITLES[status]}
          </span>
          <span className="font-display text-4xl font-semibold leading-none">{totals[status]}</span>
        </div>
      ))}
    </section>
  );
}
