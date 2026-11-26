'use client';

import Link from 'next/link';

import type { HqLinkProps } from './types';

import { cn } from '@game/lib/utils';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function HqLink({ to, label, feature, className }: HqLinkProps) {
  return (
    <Link
      href={to}
      onClick={() => trackEvent('feature_used', { feature })}
      className={cn('text-xs font-semibold text-primary hover:underline', className)}
    >
      {label}
      <span aria-hidden="true"> →</span>
    </Link>
  );
}
