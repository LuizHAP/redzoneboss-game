import { Link } from '@tanstack/react-router';

import type { HqLinkProps } from './types';

export function HqLink({ to, label }: HqLinkProps) {
  return (
    <Link to={to} className="text-xs font-semibold text-primary hover:underline">
      {label}
      <span aria-hidden="true"> →</span>
    </Link>
  );
}
