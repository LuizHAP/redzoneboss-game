'use client';

import { useEffect, useId, useRef } from 'react';

import type { ConfirmPanelProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { cn } from '@game/lib/utils';

export function ConfirmPanel({
  title,
  body,
  confirmLabel,
  tone,
  pending,
  onConfirm,
  onCancel,
}: ConfirmPanelProps) {
  const titleId = useId();
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.focus();
  }, []);

  useEffect(() => {
    const element = panel.current;
    if (element === null) return;
    const cancelOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pending) onCancel();
    };
    element.addEventListener('keydown', cancelOnEscape);
    return () => element.removeEventListener('keydown', cancelOnEscape);
  }, [pending, onCancel]);

  return (
    <section
      ref={panel}
      role="alertdialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="rounded-lg border border-amber-600 bg-amber-600/10 px-4 py-3.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-amber-400 dark:bg-amber-400/10"
    >
      <p id={titleId} className="mb-1 font-bold">
        {title}
      </p>
      <p className="mb-3 text-[13px] text-muted-foreground">{body}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="px-4 font-bold"
          disabled={pending}
          onClick={onCancel}
        >
          Cancelar
        </Button>
        <Button
          type="button"
          size="lg"
          className={cn(
            'px-4 font-bold',
            tone === 'danger' && 'bg-red-600 text-white hover:bg-red-700'
          )}
          disabled={pending}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </section>
  );
}
