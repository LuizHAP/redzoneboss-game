import { Link } from '@tanstack/react-router';

const TABS = [
  { to: '/dashboard', label: 'HQ' },
  { to: '/roster', label: 'Roster' },
  { to: '/schedule', label: 'Schedule' },
  { to: '/standings', label: 'Standings' },
] as const;

const TAB_CLASS =
  'inline-flex h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground sm:h-full';

export function CareerTabs() {
  return (
    <nav
      aria-label="Career"
      className="-mx-4 min-w-0 overflow-x-auto px-4 sm:mx-0 sm:ml-auto sm:px-0"
    >
      <ul className="flex h-full w-max gap-1">
        {TABS.map((tab) => (
          <li key={tab.to}>
            <Link to={tab.to} className={TAB_CLASS}>
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
