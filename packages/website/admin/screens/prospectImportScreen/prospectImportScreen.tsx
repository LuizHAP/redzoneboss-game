'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';

import { RoundPreview } from './components/roundPreview/roundPreview';
import type { ProspectImportScreenProps } from './types';

import { ADMIN_PATHS } from '@admin/lib/adminPaths';
import { reviewProspectRound } from '@admin/lib/prospects/reviewProspectRound';
import { importProspects } from '@admin/server/actions/importProspects';

function addedText(count: number): string {
  if (count === 0) return 'Nenhuma conta nova entrou na pipeline.';
  return count === 1 ? '1 conta entrou na pipeline.' : `${count} contas entraram na pipeline.`;
}

export function ProspectImportScreen({ known }: ProspectImportScreenProps) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const stored = useMemo(
    () => ({ handles: new Set(known.handles), refs: new Map(known.refs) }),
    [known]
  );
  const review = text.trim() === '' ? null : reviewProspectRound(text, stored);
  const fresh =
    review?.ok === true ? review.entries.filter(({ kind }) => kind === 'new').length : 0;

  function confirm() {
    startTransition(async () => {
      const result = await importProspects({ text });
      if (result.ok) {
        setText('');
        setMessage(addedText(result.data.added.length));
      } else {
        setMessage(result.message ?? 'Não deu para adicionar a rodada.');
      }
    });
  }

  return (
    <main className="mx-auto flex max-w-[880px] flex-col gap-6 px-4 py-8 md:px-8">
      <Link href={ADMIN_PATHS.partners} className="text-sm text-site-amber hover:text-[#fde68a]">
        ← Parceiros
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[40px] font-bold uppercase leading-none tracking-wide">
          Colar rodada
        </h1>
        <p className="text-[15px] text-admin-muted">
          Cole o bloco JSON do fim da rodada do Grok, ou a tabela (Markdown) ou o CSV de prospectos
          de outros canais. Quem já está na pipeline fica como está.
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <label
          htmlFor="rodada"
          className="text-[13px] font-semibold uppercase tracking-wider text-admin-muted"
        >
          JSON da rodada
        </label>
        <textarea
          id="rodada"
          rows={9}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setMessage(null);
          }}
          className="w-full resize-y rounded-[10px] border border-admin-field bg-admin-well p-3.5 font-mono text-[13px] leading-normal text-[#e8dede]"
        />
      </div>
      {review !== null && <RoundPreview review={review} />}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={confirm}
          disabled={pending || fresh === 0}
          className="min-h-11 rounded-lg border-b-[3px] border-site-amber bg-site-red px-5 text-sm font-bold uppercase tracking-widest text-white disabled:opacity-50"
        >
          {fresh === 1 ? 'Adicionar 1 à pipeline' : `Adicionar ${fresh} à pipeline`}
        </button>
        <span className="text-[13px] text-admin-muted">
          O bot também pode mandar a rodada sozinho para{' '}
          <code className="text-[#e8dede]">/api/admin/prospects</code>.
        </span>
      </div>
      {message !== null && (
        <p role="status" className="text-sm text-admin-soft">
          {message}
        </p>
      )}
    </main>
  );
}
