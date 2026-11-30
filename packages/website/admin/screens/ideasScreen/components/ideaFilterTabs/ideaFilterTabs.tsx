import { IDEA_MODERATIONS } from '@endzone/shared/constants/ideas';
import Link from 'next/link';

import type { IdeaFilterTabsProps } from './types';

import { ADMIN_PATHS } from '@admin/lib/adminPaths';
import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';
import { DEFAULT_IDEA_FILTER } from '@admin/lib/ideas/ideaFilters';

function hrefOf(filter: string): string {
  return filter === DEFAULT_IDEA_FILTER
    ? ADMIN_PATHS.ideas
    : `${ADMIN_PATHS.ideas}?filter=${filter}`;
}

export function IdeaFilterTabs({ filter, counts }: IdeaFilterTabsProps) {
  return (
    <div role="tablist" aria-label="Filtro" className="flex flex-wrap gap-2">
      {IDEA_MODERATIONS.map((tab) => {
        const current = tab === filter;
        return (
          <Link
            key={tab}
            href={hrefOf(tab)}
            role="tab"
            aria-selected={current}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 text-sm font-semibold ${
              current ? 'border-primary bg-primary/10' : 'border-admin-field bg-admin-surface'
            }`}
          >
            <span>{adminIdeaMessages.filters[tab]}</span>
            <span
              className={`min-w-[22px] rounded-full px-[7px] py-px text-center text-xs font-bold ${
                current ? 'bg-primary text-white' : 'bg-admin-rule text-admin-soft'
              }`}
            >
              {counts[tab]}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
