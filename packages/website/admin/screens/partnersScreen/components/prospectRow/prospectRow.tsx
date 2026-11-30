'use client';

import { useState, useTransition } from 'react';

import { ProspectMessages } from '../prospectMessages/prospectMessages';
import { StatusAuthor } from './components/statusAuthor/statusAuthor';

import { CopyLinkButton } from '@admin/components/copyLinkButton/copyLinkButton';
import {
  BAND_LABELS,
  CHANNEL_LABELS,
  KIND_LABELS,
  STATUS_LABELS,
} from '@admin/lib/prospects/prospectLabels';
import { buildProspectLink } from '@admin/lib/prospects/prospectLink';
import { PROSPECT_STATUSES } from '@admin/lib/prospects/prospectValues';
import type { ProspectRow as Row, ProspectStatus } from '@admin/lib/prospects/types';
import { setProspectStatus } from '@admin/server/actions/setProspectStatus';

const COUNT = new Intl.NumberFormat('pt-BR');

function followersOf(row: Row): string {
  if (row.followers === null) return 'seguidores não verificados';
  const text = `${COUNT.format(row.followers)} seguidores`;
  return row.followersVerified ? text : `${text} (não verificado)`;
}

function signupsOf(count: number): string {
  if (count === 0) return 'nenhum cadastro';
  return count === 1 ? '1 cadastro' : `${count} cadastros`;
}

export function ProspectRow({ row }: { row: Row }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(row.status);
  const [shownStatus, setShownStatus] = useState(row.status);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The page reads the row again after a change; its status wins over the one picked here.
  if (row.status !== shownStatus) {
    setShownStatus(row.status);
    setStatus(row.status);
  }

  function change(next: ProspectStatus) {
    setStatus(next);
    startTransition(async () => {
      const result = await setProspectStatus({ id: row.id, status: next });
      if (!result.ok) {
        setStatus(row.status);
        setMessage(result.message ?? 'Não deu para mudar o status.');
      } else {
        setMessage(null);
      }
    });
  }

  return (
    <>
      <tr className="border-t border-admin-rule align-top">
        <td className="px-[22px] py-3.5">
          <div className="flex flex-col gap-0.5">
            <a
              href={row.channel === 'x' ? `https://x.com/${row.handle}` : (row.url ?? undefined)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-site-amber hover:text-[#fde68a]"
            >
              {row.channel === 'x' ? `@${row.handle}` : row.name}
            </a>
            <span className="text-admin-soft">{row.name}</span>
            <span className="text-xs text-admin-muted">
              {row.channel !== 'x' && `${CHANNEL_LABELS[row.channel]} · `}
              {KIND_LABELS[row.kind]}
              {row.review && ' · avaliar com o Luiz'}
            </span>
          </div>
        </td>
        <td className="px-3 py-3.5 font-display text-xl font-semibold">{row.score}</td>
        <td className="px-3 py-3.5">
          <div className="flex flex-col gap-0.5">
            <span>{followersOf(row)}</span>
            <span className="text-xs text-admin-muted">{BAND_LABELS[row.band]}</span>
          </div>
        </td>
        <td className="px-3 py-3.5">
          {row.ref === null ? (
            <span className="text-admin-faint">—</span>
          ) : (
            <div className="flex flex-col gap-0.5">
              <code className="text-[13px] text-[#e8dede]">{row.ref}</code>
              <span className="text-xs text-admin-muted">{signupsOf(row.signups)}</span>
              <CopyLinkButton link={buildProspectLink(row.ref, row.channel)} />
            </div>
          )}
        </td>
        <td className="px-3 py-2.5">
          <div className="flex flex-col gap-1">
            <label htmlFor={`status-${row.id}`} className="sr-only">
              Status de @{row.handle}
            </label>
            <select
              id={`status-${row.id}`}
              value={status}
              disabled={pending}
              onChange={(event) => change(event.target.value as ProspectStatus)}
              className="min-h-9 rounded-md border border-admin-field bg-admin-page px-2 text-[13px] text-admin-ink disabled:opacity-60"
            >
              {PROSPECT_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
            <StatusAuthor
              statusAt={row.statusAt}
              statusBy={row.statusBy}
              statusAdmin={row.statusAdmin}
              statusNote={row.statusNote}
            />
            {message !== null && (
              <span role="status" className="text-xs text-[#fca5a5]">
                {message}
              </span>
            )}
          </div>
        </td>
        <td className="px-[22px] py-2.5 text-right">
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="min-h-9 rounded-md border border-admin-field px-3 text-[13px] text-admin-ink"
          >
            {open ? 'Fechar' : 'Ver DM'}
          </button>
        </td>
      </tr>
      {open && (
        <tr className="bg-admin-sidebar">
          <td colSpan={6} className="px-[22px] pb-[18px] pt-1">
            <ProspectMessages row={row} />
          </td>
        </tr>
      )}
    </>
  );
}
