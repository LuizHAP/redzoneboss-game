import { InviteRowActions } from '../inviteRowActions/inviteRowActions';

import { StateChip } from '@admin/components/stateChip/stateChip';
import { formatAdminDate } from '@admin/lib/formatAdminDate';
import type { InviteRow } from '@admin/lib/types';
import { WELCOME_LABELS } from '@admin/lib/welcomeLabels';

const HEADINGS = ['Convidado em', 'Boas-vindas', 'Conta', 'Franquia', 'Jogos', 'Último acesso'];

export function InviteTable({ rows, gameOpen }: { rows: InviteRow[]; gameOpen: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-admin-muted">
            <th scope="col" className="px-5 py-3 font-semibold">
              Email
            </th>
            {HEADINGS.map((heading) => (
              <th
                key={heading}
                scope="col"
                className={`px-3 py-3 font-semibold ${heading === 'Jogos' ? 'text-right' : ''}`}
              >
                {heading}
              </th>
            ))}
            <th scope="col" className="px-5 py-3 text-right font-semibold">
              Ações
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const welcome = WELCOME_LABELS[row.welcome?.status ?? 'none'];
            return (
              <tr key={row.email} className="border-t border-admin-rule">
                <td className="px-5 py-3.5 font-medium">
                  <span className={row.revokedAt === null ? '' : 'text-admin-muted line-through'}>
                    {row.email}
                  </span>
                  {row.revokedAt !== null && (
                    <span className="ml-2">
                      <StateChip tone="bad">Revogado</StateChip>
                    </span>
                  )}
                </td>
                <td className="px-3 py-3.5 text-admin-soft">
                  {formatAdminDate(row.invitedAt)}
                  <span className="block text-xs text-admin-faint">
                    {row.invitedBy ?? 'fora do painel'}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <StateChip
                    tone={welcome.tone}
                    {...(row.welcome?.error == null ? {} : { title: row.welcome.error })}
                  >
                    {welcome.label}
                  </StateChip>
                </td>
                <td className="px-3 py-3.5">
                  <StateChip tone={row.hasAccount ? 'info' : 'neutral'}>
                    {row.hasAccount ? 'Criada' : 'Ainda não'}
                  </StateChip>
                </td>
                <td className="px-3 py-3.5 text-admin-soft">
                  {row.franchise ?? (row.hasAccount ? 'Sem franquia' : '—')}
                </td>
                <td className="px-3 py-3.5 text-right tabular-nums">
                  {row.hasAccount ? row.gamesPlayed : '—'}
                </td>
                <td className="px-3 py-3.5 text-admin-soft">{formatAdminDate(row.lastAccessAt)}</td>
                <td className="whitespace-nowrap px-5 py-2.5 text-right">
                  <InviteRowActions row={row} gameOpen={gameOpen} />
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr className="border-t border-admin-rule">
              <td colSpan={8} className="px-5 py-8 text-center text-admin-muted">
                Nenhum convidado aqui.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
