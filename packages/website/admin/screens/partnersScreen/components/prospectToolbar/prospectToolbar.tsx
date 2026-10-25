import type { ProspectFilter } from '@admin/lib/prospects/filterProspects';
import { STATUS_LABELS } from '@admin/lib/prospects/prospectLabels';
import { PROSPECT_STATUSES } from '@admin/lib/prospects/prospectValues';

interface ProspectToolbarProps {
  search: string;
  onSearch: (search: string) => void;
  filter: ProspectFilter;
  onFilter: (filter: ProspectFilter) => void;
}

const FIELD =
  'min-h-10 rounded-lg border border-admin-field bg-admin-page px-3 text-sm text-admin-ink';

export function ProspectToolbar({ search, onSearch, filter, onFilter }: ProspectToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="busca-prospecto" className="sr-only">
        Buscar conta ou link
      </label>
      <input
        id="busca-prospecto"
        type="search"
        value={search}
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Buscar conta ou link"
        className={`${FIELD} w-56 max-w-full placeholder:text-admin-faint`}
      />
      <label htmlFor="status-prospecto" className="sr-only">
        Status
      </label>
      <select
        id="status-prospecto"
        value={filter}
        onChange={(event) => onFilter(event.target.value as ProspectFilter)}
        className={FIELD}
      >
        <option value="all">Todos os status</option>
        {PROSPECT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>
    </div>
  );
}
