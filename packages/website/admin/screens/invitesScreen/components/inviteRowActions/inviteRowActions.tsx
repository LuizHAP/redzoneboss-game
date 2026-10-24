'use client';

import { useState, useTransition } from 'react';

import { formatAdminDate } from '@admin/lib/formatAdminDate';
import type { InviteRow } from '@admin/lib/types';
import { resendWelcome } from '@admin/server/actions/resendWelcome';
import { revokeInvite } from '@admin/server/actions/revokeInvite';

const QUIET = 'min-h-9 rounded-md px-3 text-[13px] disabled:opacity-50';

export function InviteRowActions({ row, gameOpen }: { row: InviteRow; gameOpen: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (row.revokedAt !== null) {
    return (
      <span className="text-xs text-admin-faint">Revogado em {formatAdminDate(row.revokedAt)}</span>
    );
  }

  function resend() {
    startTransition(async () => {
      const result = await resendWelcome({ email: row.email });
      setMessage(
        result.ok
          ? result.data.status === 'sent'
            ? 'Email reenviado.'
            : 'O email não saiu.'
          : (result.message ?? 'Não deu para reenviar.')
      );
    });
  }

  function revoke() {
    startTransition(async () => {
      const result = await revokeInvite({ email: row.email });
      setConfirming(false);
      setMessage(result.ok ? null : (result.message ?? 'Não deu para revogar.'));
    });
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <span className="text-xs text-admin-soft">
          Revogar o acesso de {row.email}?
          {gameOpen && ' Com o jogo aberto ao público, só vale quando ele fechar.'}
        </span>
        <div>
          <button
            type="button"
            onClick={revoke}
            disabled={pending}
            className={`${QUIET} bg-[#3a1010] font-semibold text-[#fca5a5]`}
          >
            Revogar acesso
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending}
            className={`${QUIET} ml-1.5 text-admin-soft`}
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div>
        <button
          type="button"
          onClick={resend}
          disabled={pending}
          className={`${QUIET} border border-admin-field text-admin-ink`}
        >
          Reenviar
        </button>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          disabled={pending}
          className={`${QUIET} ml-1.5 text-[#fca5a5]`}
        >
          Revogar
        </button>
      </div>
      {message !== null && (
        <span role="status" className="text-xs text-admin-muted">
          {message}
        </span>
      )}
    </div>
  );
}
