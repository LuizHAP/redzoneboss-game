import { INVITE_FILTERS, type InviteFilter } from '@admin/lib/inviteFilters';

interface InviteToolbarProps {
  search: string;
  onSearch: (search: string) => void;
  filter: InviteFilter;
  onFilter: (filter: InviteFilter) => void;
}

export function InviteToolbar({ search, onSearch, filter, onFilter }: InviteToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="busca" className="sr-only">
        Buscar email
      </label>
      <input
        id="busca"
        type="search"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Buscar email"
        className="min-h-10 w-60 max-w-full rounded-lg border border-admin-field bg-admin-page px-3 text-sm text-admin-ink placeholder:text-admin-faint"
      />
      {INVITE_FILTERS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={filter === id}
          onClick={() => onFilter(id)}
          className={`min-h-10 rounded-lg border px-3.5 text-[13px] font-semibold ${
            filter === id
              ? 'border-admin-ink bg-admin-ink text-admin-sidebar'
              : 'border-admin-field text-admin-soft hover:text-white'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
