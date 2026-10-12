import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';

import { cn } from '@/lib/utils';

interface SignupFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email' | 'url';
  placeholder: string;
  disabled: boolean;
  error: FieldError | undefined;
  registration: UseFormRegisterReturn;
}

export function SignupField({
  id,
  label,
  type,
  placeholder,
  disabled,
  error,
  registration,
}: SignupFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-semibold tracking-[0.1em] text-site-muted">
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        aria-invalid={error !== undefined}
        aria-describedby={error !== undefined ? errorId : undefined}
        className={cn(
          'h-12 rounded-lg border bg-site-field px-3.5 font-site text-base text-white outline-none transition-colors placeholder:text-site-placeholder focus:border-site-amber disabled:opacity-70',
          error !== undefined ? 'border-site-error-edge' : 'border-site-edge'
        )}
        {...registration}
      />
      {error !== undefined && (
        <p id={errorId} className="m-0 text-sm text-site-error">
          {error.message}
        </p>
      )}
    </div>
  );
}
