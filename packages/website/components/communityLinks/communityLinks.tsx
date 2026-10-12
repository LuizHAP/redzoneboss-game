import type { CommunityLinksProps } from './types';

import { COMMUNITY_LINKS } from '@/lib/constants';
import { cn } from '@/lib/utils';

export function CommunityLinks({ links = COMMUNITY_LINKS, className }: CommunityLinksProps) {
  if (links.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-4', className)}>
      {links.map((link) => (
        <a
          key={link.href}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-site-amber underline underline-offset-2"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}
