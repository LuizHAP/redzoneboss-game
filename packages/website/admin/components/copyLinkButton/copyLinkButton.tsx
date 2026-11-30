'use client';

import { useState } from 'react';

import type { CopyLinkButtonProps } from './types';

const BUTTON = 'min-h-9 rounded-md border border-admin-field px-3 text-[13px] text-admin-ink';

export function CopyLinkButton({ link, alwaysShow = false }: CopyLinkButtonProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setRefused(false);
      setMessage('Link copiado.');
    } catch {
      setRefused(true);
      setMessage('Não deu para copiar; selecione o texto e copie.');
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button type="button" className={BUTTON} onClick={() => void copy()}>
        Copiar link
      </button>
      {(alwaysShow || refused) && (
        <code className="break-all text-xs text-admin-soft select-all">{link}</code>
      )}
      {message !== null && (
        <p role="status" className="text-xs text-admin-soft">
          {message}
        </p>
      )}
    </div>
  );
}
