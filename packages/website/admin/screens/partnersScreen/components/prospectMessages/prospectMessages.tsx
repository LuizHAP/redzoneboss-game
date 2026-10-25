'use client';

import { useState } from 'react';

import type { ProspectRow } from '@admin/lib/prospects/types';

function MessageCard({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  }

  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-admin-line bg-admin-surface p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-admin-muted">
          {title}
        </span>
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-8 rounded-md border border-admin-field px-2.5 text-xs text-admin-ink"
        >
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <p className="whitespace-pre-line text-[13px] leading-relaxed text-[#e8dede]">{text}</p>
    </div>
  );
}

/** The DM, the follow-up and the notes of one prospect, each ready to copy. */
export function ProspectMessages({ row }: { row: ProspectRow }) {
  const notes = [row.why, row.notes].filter((text) => text !== null).join('\n\n');
  const cards = [
    { title: 'Primeira DM', text: row.dm },
    { title: 'Follow-up', text: row.followUp },
    { title: 'Observações', text: notes === '' ? null : notes },
  ].filter((card): card is { title: string; text: string } => card.text !== null);

  if (cards.length === 0) {
    return <p className="text-sm text-admin-muted">O bot não mandou mensagens para esta conta.</p>;
  }
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3">
      {cards.map((card) => (
        <MessageCard key={card.title} {...card} />
      ))}
    </div>
  );
}
