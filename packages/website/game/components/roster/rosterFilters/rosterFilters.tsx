import { Search, SortAsc, SortDesc, X } from 'lucide-react';

import type { RosterFiltersProps } from './types';

import { Button } from '@game/components/ui/button/button';
import { Input } from '@game/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@game/components/ui/select/select';
import {
  ALL_POSITIONS,
  POSITION_GROUPS,
  defaultFilters,
  type SortField,
} from '@game/lib/roster/rosterFilterOptions';

const LABEL = 'text-xs font-semibold text-muted-foreground';

export function RosterFilters({
  filters,
  onFiltersChange,
  playerCount,
  totalCount,
}: RosterFiltersProps) {
  const hasActiveFilters = filters.search || filters.positionGroup || filters.position;
  const availablePositions =
    filters.positionGroup && filters.positionGroup !== 'All Positions'
      ? POSITION_GROUPS[filters.positionGroup]
      : ALL_POSITIONS;

  return (
    <div
      className="flex flex-wrap items-end gap-3 border-b px-4 py-3"
      data-testid="roster-filters"
      data-tutorial-target="roster-filters"
    >
      <div className="flex min-w-[200px] flex-1 flex-col gap-1 sm:max-w-xs">
        <label htmlFor="player-search" className={LABEL}>
          Search
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="player-search"
            placeholder="Search players..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
            className="pl-9"
            data-testid="player-search-input"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className={LABEL}>Position group</span>
        <Select
          value={filters.positionGroup || 'All Positions'}
          onValueChange={(value) =>
            onFiltersChange({
              ...filters,
              positionGroup: value as keyof typeof POSITION_GROUPS,
              position: '',
            })
          }
        >
          <SelectTrigger
            className="w-[150px]"
            data-testid="position-group-select"
            aria-label="Position group"
          >
            <SelectValue placeholder="Position Group" />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(POSITION_GROUPS).map((group) => (
              <SelectItem key={group} value={group}>
                {group}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className={LABEL}>Position</span>
        <Select
          value={filters.position || 'all'}
          onValueChange={(value) =>
            onFiltersChange({ ...filters, position: value === 'all' ? '' : value })
          }
        >
          <SelectTrigger className="w-[110px]" data-testid="position-select" aria-label="Position">
            <SelectValue placeholder="Position" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {availablePositions.map((pos) => (
              <SelectItem key={pos} value={pos}>
                {pos}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <span className={LABEL}>Sort by</span>
        <div className="flex gap-2">
          <Select
            value={filters.sortField}
            onValueChange={(value) =>
              onFiltersChange({ ...filters, sortField: value as SortField })
            }
          >
            <SelectTrigger
              className="w-[130px]"
              data-testid="sort-field-select"
              aria-label="Sort by"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="position">Position</SelectItem>
              <SelectItem value="rating">Rating</SelectItem>
              <SelectItem value="salary">Salary</SelectItem>
              <SelectItem value="age">Age</SelectItem>
              <SelectItem value="experience">Experience</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            onClick={() =>
              onFiltersChange({
                ...filters,
                sortDirection: filters.sortDirection === 'asc' ? 'desc' : 'asc',
              })
            }
            title={filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'}
            aria-label={filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'}
            data-testid="sort-direction-button"
          >
            {filters.sortDirection === 'asc' ? (
              <SortAsc className="h-4 w-4" />
            ) : (
              <SortDesc className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
        <span>
          Showing <span className="font-semibold text-foreground">{playerCount}</span> of{' '}
          <span className="font-semibold text-foreground">{totalCount}</span> players
        </span>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFiltersChange(defaultFilters)}
            className="h-8 px-2 text-xs"
          >
            <X className="mr-1 h-3 w-3" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
