import { formatAdminDate } from '@admin/lib/formatAdminDate';
import { CHANNEL_LABELS } from '@admin/lib/prospects/prospectLabels';
import type { SignupSourceRow } from '@admin/lib/prospects/types';

function prospectCell(row: SignupSourceRow): string {
  if (row.prospectHandle === null || row.prospectChannel === null) return '—';
  if (row.prospectChannel === 'x') return `@${row.prospectHandle}`;
  return `${row.prospectName} · ${CHANNEL_LABELS[row.prospectChannel]}`;
}

export function SignupSourcesScreen({ rows }: { rows: SignupSourceRow[] }) {
  return (
    <section
      aria-label="Cadastros por link"
      className="overflow-hidden rounded-xl border border-admin-line bg-admin-surface"
    >
      {rows.length === 0 ? (
        <p className="px-[22px] py-8 text-sm text-admin-muted">
          Nenhum cadastro veio por link de parceiro ou campanha ainda.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-admin-muted">
                <th scope="col" className="px-[22px] py-3 font-semibold">
                  Origem
                </th>
                <th scope="col" className="px-3 py-3 font-semibold">
                  Prospecto
                </th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">
                  Cadastros
                </th>
                <th scope="col" className="px-[22px] py-3 font-semibold">
                  Último
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.source} className="border-t border-admin-rule">
                  <td className="px-[22px] py-3.5">
                    <code className="text-[13px] text-[#e8dede]">{row.source}</code>
                  </td>
                  <td className="px-3 py-3.5 text-admin-soft">{prospectCell(row)}</td>
                  <td className="px-3 py-3.5 text-right font-display text-lg font-semibold tabular-nums">
                    {row.signups}
                  </td>
                  <td className="px-[22px] py-3.5 text-admin-soft">
                    {formatAdminDate(row.lastAt)}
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
