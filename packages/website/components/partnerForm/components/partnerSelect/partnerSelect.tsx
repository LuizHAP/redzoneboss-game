import type { PartnerSelectProps } from './types';

import { cn } from '@/lib/utils';

export function PartnerSelect({
  id,
  label,
  options,
  disabled,
  error,
  registration,
}: PartnerSelectProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-[0.1em] text-site-muted">
        {label}
      </label>
      <select
        id={id}
        disabled={disabled}
        defaultValue=""
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
        className={cn(
          'h-12 rounded-lg border bg-site-field px-3 font-site text-base text-white outline-none focus:border-site-amber disabled:opacity-70',
          error !== undefined ? 'border-site-error-edge' : 'border-site-edge'
        )}
        {...registration}
      >
        <option value="" disabled>
          Escolha
        </option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      {error !== undefined && (
        <p id={errorId} className="m-0 text-sm text-site-error">
          {error.message}
        </p>
      )}
    </div>
  );
}
