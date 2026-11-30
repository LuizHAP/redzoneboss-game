'use client';

import { useEffect, useId, useRef } from 'react';

import type { CopyFieldProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { useCopyToClipboard } from '@game/hooks/useCopyToClipboard/useCopyToClipboard';
import { cn } from '@game/lib/utils';

const FIELD_CLASS: Record<NonNullable<CopyFieldProps['variant']>, string> = {
  code: 'font-mono text-xl font-bold tracking-[4px]',
  link: 'truncate text-xs text-muted-foreground',
};

export function CopyField({ label, value, variant = 'code' }: CopyFieldProps) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const { state, copy } = useCopyToClipboard();

  useEffect(() => {
    if (state === 'refused') field.current?.select();
  }, [state]);

  return (
    <div className="mb-3">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          ref={field}
          readOnly
          value={value}
          className={cn(
            'h-11 min-w-0 flex-1 rounded-lg border bg-muted px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            FIELD_CLASS[variant]
          )}
        />
        <Button
          type="button"
          variant="outline"
          size="lg"
          aria-live="polite"
          className={cn(
            'px-4 font-bold',
            state === 'copied' &&
              'border-green-600 bg-green-600/10 text-green-700 dark:border-green-400 dark:text-green-400'
          )}
          onClick={() => void copy(value)}
        >
          {state === 'copied' ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
    </div>
  );
}
