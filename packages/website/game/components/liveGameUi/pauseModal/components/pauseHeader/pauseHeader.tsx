import { X } from 'lucide-react';

import type { PauseHeaderProps } from '../../types';

export function PauseHeader({ stadium, onClose }: PauseHeaderProps) {
  return (
    <header className="flex items-start justify-between gap-3 border-b border-broadcast-line px-3.5 py-3.5 min-[560px]:px-5 min-[560px]:py-[18px]">
      <div className="min-w-0">
        <h2 id="pause-title" className="font-display text-2xl font-semibold tracking-wide">
          Pausa
        </h2>
        {stadium && (
          <p className="mt-0.5 text-[13px] text-broadcast-muted">
            {stadium.name} · {stadium.city}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-label="Voltar ao jogo"
        onClick={onClose}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-broadcast-line text-broadcast-ink hover:border-broadcast-amber"
      >
        <X className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
    </header>
  );
}
