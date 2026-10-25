'use client';

import { useState, useTransition } from 'react';

import { StateChip } from '@admin/components/stateChip/stateChip';
import { flagLabel } from '@admin/lib/flagLabels';
import { formatAdminDate } from '@admin/lib/formatAdminDate';
import type { FeatureFlagRow } from '@admin/lib/types';
import { setFeatureFlag } from '@admin/server/actions/setFeatureFlag';

export function FlagRow({ flag }: { flag: FeatureFlagRow }) {
  const label = flagLabel(flag.key);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(enabled: boolean) {
    startTransition(async () => {
      const result = await setFeatureFlag({ key: flag.key, enabled });
      setConfirming(false);
      setMessage(result.ok ? null : (result.message ?? 'Não deu para mudar a flag.'));
    });
  }

  function toggle() {
    if (flag.enabled && label.confirmOff !== undefined) {
      setConfirming(true);
    } else {
      change(!flag.enabled);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 p-[22px]">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-[22px] font-semibold uppercase tracking-wide">
              {label.title}
            </h2>
            <code className="rounded-md bg-[#241414] px-2 py-0.5 text-xs text-admin-soft">
              {flag.key}
            </code>
            <StateChip tone={flag.enabled ? 'good' : 'neutral'}>
              {flag.enabled ? 'Ligada' : 'Desligada'}
            </StateChip>
            {flag.connected !== undefined && (
              <StateChip tone={flag.connected ? 'info' : 'pending'}>
                {flag.connected ? 'Conectado na Supabase' : 'Sem conexão na Supabase'}
              </StateChip>
            )}
          </div>
          {label.description !== '' && (
            <p className="text-sm leading-normal text-admin-soft">{label.description}</p>
          )}
          {flag.enabled && flag.connected === false && (
            <p className="text-sm leading-normal text-[#fcd34d]">
              O botão não aparece enquanto o provedor não estiver conectado na Supabase.
            </p>
          )}
          <span className="text-[13px] text-admin-muted">
            Alterada em {formatAdminDate(flag.updatedAt)}
          </span>
          {message !== null && (
            <span role="status" className="text-[13px] text-[#fca5a5]">
              {message}
            </span>
          )}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={flag.enabled}
          aria-label={label.title}
          onClick={toggle}
          disabled={pending || confirming}
          className={`relative h-9 w-16 shrink-0 rounded-full border disabled:opacity-60 ${
            flag.enabled ? 'border-[#16a34a] bg-[#15803d]' : 'border-admin-field bg-[#241414]'
          }`}
        >
          <span
            aria-hidden
            className={`absolute top-[3px] size-7 rounded-full bg-white ${
              flag.enabled ? 'left-[31px]' : 'left-[3px]'
            }`}
          />
        </button>
      </div>

      {confirming && label.confirmOff !== undefined && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-line bg-admin-active px-[22px] py-4"
        >
          <p className="flex-[1_1_320px] text-sm leading-normal text-[#fde2e2]">
            {label.confirmOff.question}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={pending}
              className="min-h-10 rounded-lg border border-admin-field px-4 text-sm text-admin-ink disabled:opacity-60"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => change(false)}
              disabled={pending}
              className="min-h-10 rounded-lg border border-site-red bg-site-red px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {label.confirmOff.action}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
