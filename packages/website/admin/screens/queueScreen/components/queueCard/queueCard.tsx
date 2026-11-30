'use client';

import { useState, useTransition } from 'react';

import type { QueueCardProps } from '../../types';
import { ProspectLinkBlock } from './components/prospectLinkBlock/prospectLinkBlock';

import { CHANNEL_LABELS, KIND_LABELS, STATUS_LABELS } from '@admin/lib/prospects/prospectLabels';
import { approveProspect } from '@admin/server/actions/approveProspect';
import { discardProspect } from '@admin/server/actions/discardProspect';
import { eraseProspect } from '@admin/server/actions/eraseProspect';
import { markProspectContacted } from '@admin/server/actions/markProspectContacted';
import { saveProspectDraft } from '@admin/server/actions/saveProspectDraft';
import type { AdminActionResult } from '@admin/server/actions/types';

const BUTTON = 'min-h-9 rounded-md border border-admin-field px-3 text-[13px] text-admin-ink';
const DAY = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

export function QueueCard({ row }: QueueCardProps) {
  const [draft, setDraft] = useState(row.dm ?? '');
  const [reason, setReason] = useState('');
  const [discarding, setDiscarding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const approved = row.status === 'approved';

  function run(action: () => Promise<AdminActionResult<null>>, done: string) {
    startTransition(async () => {
      const result = await action();
      setMessage(result.ok ? done : (result.message ?? 'Não deu para fazer isso.'));
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setMessage('Mensagem copiada.');
    } catch {
      setMessage('Não deu para copiar; selecione o texto e copie.');
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-admin-line bg-admin-surface p-[22px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="break-words text-lg font-semibold">{row.name}</h3>
          <span className="text-xs text-admin-muted">
            {CHANNEL_LABELS[row.channel]} · {KIND_LABELS[row.kind]}
            {row.language !== null && ` · ${row.language.toUpperCase()}`} · nota {row.score} ·{' '}
            {STATUS_LABELS[row.status]}
          </span>
        </div>
        {row.url !== null && (
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-site-amber hover:text-[#fde68a]"
          >
            Abrir o canal
          </a>
        )}
      </div>
      {row.lastContactAt !== null && (
        <p role="note" className="text-sm text-[#fbbf24]">
          Já contatado em {DAY.format(new Date(row.lastContactAt))}. Confira antes de escrever de
          novo.
        </p>
      )}
      {row.why !== null && <p className="text-sm text-admin-soft">Por que: {row.why}</p>}
      {row.notes !== null && <p className="text-sm text-admin-muted">Abordagem: {row.notes}</p>}
      <label
        htmlFor={`dm-${row.id}`}
        className="text-[13px] font-semibold uppercase tracking-wider text-admin-muted"
      >
        Mensagem
      </label>
      <textarea
        id={`dm-${row.id}`}
        rows={4}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className="w-full resize-y rounded-[10px] border border-admin-field bg-admin-well p-3 text-[14px] text-[#e8dede]"
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={BUTTON}
          disabled={pending}
          onClick={() => run(() => saveProspectDraft({ id: row.id, dm: draft }), 'Mensagem salva.')}
        >
          Salvar mensagem
        </button>
        <button
          type="button"
          className={BUTTON}
          disabled={draft.trim() === ''}
          onClick={() => void copy()}
        >
          Copiar mensagem
        </button>
        {!approved && (
          <button
            type="button"
            className={BUTTON}
            disabled={pending}
            onClick={() => run(() => approveProspect({ id: row.id }), 'Aprovado.')}
          >
            Aprovar
          </button>
        )}
        {approved && (
          <button
            type="button"
            className={BUTTON}
            disabled={pending}
            onClick={() =>
              run(() => markProspectContacted({ id: row.id }), 'Marcado como contatado.')
            }
          >
            Marcar como contatado
          </button>
        )}
        <button
          type="button"
          className={BUTTON}
          aria-expanded={discarding}
          onClick={() => setDiscarding(!discarding)}
        >
          Descartar
        </button>
        <button
          type="button"
          className={BUTTON}
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(`Apagar os dados de ${row.name}? Fica só o registro de não contatar.`)
            ) {
              run(() => eraseProspect({ id: row.id }), 'Dados apagados.');
            }
          }}
        >
          Apagar dados
        </button>
      </div>
      <ProspectLinkBlock row={row} />
      {discarding && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`why-${row.id}`} className="sr-only">
            Motivo de descartar {row.name}
          </label>
          <input
            id={`why-${row.id}`}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Motivo"
            className="min-h-9 flex-1 rounded-md border border-admin-field bg-admin-page px-2 text-[13px] text-admin-ink"
          />
          <button
            type="button"
            className={BUTTON}
            disabled={pending || reason.trim() === ''}
            onClick={() => run(() => discardProspect({ id: row.id, reason }), 'Descartado.')}
          >
            Confirmar descarte
          </button>
        </div>
      )}
      {message !== null && (
        <p role="status" className="text-xs text-admin-soft">
          {message}
        </p>
      )}
    </li>
  );
}
