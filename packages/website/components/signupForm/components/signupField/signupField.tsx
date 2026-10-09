import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';

import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';

interface SignupFieldProps {
  id: string;
  label: string;
  type: 'text' | 'email';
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
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        className="h-11"
        {...registration}
      />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error.message}</p>}
    </div>
  );
}
