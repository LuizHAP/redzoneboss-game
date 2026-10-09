import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

import { isPresent } from '@/lib/isPresent';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function hasEnvVars() {
  return (
    isPresent(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isPresent(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  );
}
