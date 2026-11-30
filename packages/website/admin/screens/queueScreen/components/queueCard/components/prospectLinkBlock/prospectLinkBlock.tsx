'use client';

import { useState, useTransition } from 'react';

import type { ProspectLinkBlockProps } from './types';

import { CopyLinkButton } from '@admin/components/copyLinkButton/copyLinkButton';
import { buildProspectLink } from '@admin/lib/prospects/prospectLink';
import { createProspectLink } from '@admin/server/actions/createProspectLink';

const BUTTON = 'min-h-9 rounded-md border border-admin-field px-3 text-[13px] text-admin-ink';

export function ProspectLinkBlock({ row }: ProspectLinkBlockProps) {
  const [made, setMade] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ref = row.ref ?? made;

  if (row.status !== 'approved' || row.channel === 'x') return null;

  function make() {
    startTransition(async () => {
      const result = await createProspectLink({ id: row.id });
      if (result.ok) {
        setMade(result.data.ref);
        setMessage('Link gerado.');
      } else {
        setMessage(result.message ?? 'Não deu para gerar o link.');
      }
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {ref === null ? (
        <button type="button" className={BUTTON} disabled={pending} onClick={make}>
          Gerar link
        </button>
      ) : (
        <CopyLinkButton link={buildProspectLink(ref, row.channel)} alwaysShow />
      )}
      {message !== null && (
        <p role="status" className="text-xs text-admin-soft">
          {message}
        </p>
      )}
    </div>
  );
}
