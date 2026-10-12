import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';

export interface PartnerSelectProps {
  id: string;
  label: string;
  options: Record<string, string>;
  disabled: boolean;
  error: FieldError | undefined;
  registration: UseFormRegisterReturn;
}
