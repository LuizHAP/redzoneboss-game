import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';

const TABS = [
  { to: gamePaths.dashboard, label: 'HQ', alsoActiveOn: [gamePaths.news, gamePaths.job] },
  { to: gamePaths.roster, label: 'Roster' },
  { to: gamePaths.schedule, label: 'Schedule' },
  { to: gamePaths.standings, label: 'Standings' },
  { to: gamePaths.market, label: 'Market' },
] as const;

const RENEWALS_TAB = { to: gamePaths.renewals, label: 'Renewals' } as const;
const DRAFT_TAB = { to: gamePaths.draft, label: 'Draft' } as const;

const TAB_CLASS =
  'inline-flex h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground sm:h-full';

function isUnder(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

function isActiveTab(
  pathname: string,
  tab: { to: string; alsoActiveOn?: readonly string[] }
): boolean {
  return (
    isUnder(pathname, tab.to) || tab.alsoActiveOn?.some((path) => isUnder(pathname, path)) === true
  );
}

export function CareerTabs({
  showDraft = false,
  showRenewals = false,
}: {
  showDraft?: boolean;
  showRenewals?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Career"
      className="-mx-4 min-w-0 overflow-x-auto px-4 sm:mx-0 sm:ml-auto sm:px-0"
    >
      <ul className="flex h-full w-max gap-1">
        {[...TABS, ...(showRenewals ? [RENEWALS_TAB] : []), ...(showDraft ? [DRAFT_TAB] : [])].map(
          (tab) => {
            const active = isActiveTab(pathname, tab);
            return (
              <li key={tab.to}>
                <Link
                  href={tab.to}
                  className={TAB_CLASS}
                  data-status={active ? 'active' : undefined}
                  aria-current={active ? 'page' : undefined}
                >
                  {tab.label}
                </Link>
              </li>
            );
          }
        )}
      </ul>
    </nav>
  );
}
