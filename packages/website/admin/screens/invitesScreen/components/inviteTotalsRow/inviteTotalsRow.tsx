import type { InviteTotals } from '@admin/lib/inviteTotals';

function share(part: number, whole: number): string {
  return whole === 0 ? '0%' : `${Math.round((part / whole) * 100)}%`;
}

export function InviteTotalsRow({ totals }: { totals: InviteTotals }) {
  const cards = [
    { label: 'Convidados', value: totals.invited, hint: 'convites ativos' },
    {
      label: 'Contas criadas',
      value: totals.accounts,
      hint: `${share(totals.accounts, totals.invited)} dos convidados`,
    },
    { label: 'Jogaram', value: totals.played, hint: 'ao menos um jogo' },
    { label: 'Ativos na semana', value: totals.activeThisWeek, hint: 'jogaram nos últimos 7 dias' },
  ];

  return (
    <section
      aria-label="Resumo"
      className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="flex flex-col gap-2 rounded-xl border border-admin-line bg-admin-surface px-5 py-5"
        >
          <span className="text-[13px] font-semibold uppercase tracking-wider text-admin-muted">
            {card.label}
          </span>
          <span className="font-display text-[44px] font-semibold leading-none">{card.value}</span>
          <span className="text-[13px] text-admin-muted">{card.hint}</span>
        </div>
      ))}
    </section>
  );
}
