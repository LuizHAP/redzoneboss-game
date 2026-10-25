'use client';

import Link from 'next/link';

import type { HqLinkProps } from './types';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function HqLink({ to, label, feature }: HqLinkProps) {
  return (
    <Link
      href={to}
      onClick={() => trackEvent('feature_used', { feature })}
      className="text-xs font-semibold text-primary hover:underline"
    >
      {label}
      <span aria-hidden="true"> →</span>
    </Link>
  );
}
