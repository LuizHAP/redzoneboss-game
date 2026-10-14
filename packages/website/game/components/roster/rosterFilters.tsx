import { Search, Filter, SortAsc, SortDesc, X } from 'lucide-react';
import type React from 'react';

import { Button } from '@game/components/ui/button/button';
import { Input } from '@game/components/ui/input/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@game/components/ui/select/select';
import { useTeamTextColor } from '@game/lib/teamColor/useTeamTextColor';

// Position groups for filtering
export const POSITION_GROUPS = {
  'All Positions': [],
  Offense: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'],
  Defense: ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'],
  'Special Teams': ['K', 'P', 'LS'],
} as const;

// All positions for individual filtering
export const ALL_POSITIONS = [
  'QB',
  'RB',
  'FB',
  'WR',
  'TE',
  'LT',
  'LG',
  'C',
  'RG',
  'RT',
  'DE',
  'DT',
  'NT',
  'OLB',
  'ILB',
  'MLB',
  'CB',
  'FS',
  'SS',
  'K',
  'P',
  'LS',
] as const;

// Sort options
export type SortField = 'name' | 'position' | 'rating' | 'salary' | 'age' | 'experience';
export type SortDirection = 'asc' | 'desc';

export interface RosterFiltersState {
  search: string;
  positionGroup: keyof typeof POSITION_GROUPS | '';
  position: string;
  sortField: SortField;
  sortDirection: SortDirection;
}

interface RosterFiltersProps {
  filters: RosterFiltersState;
  onFiltersChange: (filters: RosterFiltersState) => void;
  teamPrimaryColor: string;
  playerCount: number;
  totalCount: number;
}

export const defaultFilters: RosterFiltersState = {
  search: '',
  positionGroup: '',
  position: '',
  sortField: 'position',
  sortDirection: 'asc',
};

export function RosterFilters({
  filters,
  onFiltersChange,
  teamPrimaryColor,
  playerCount,
  totalCount,
}: RosterFiltersProps) {
  const teamText = useTeamTextColor();
  const hasActiveFilters = filters.search || filters.positionGroup || filters.position;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFiltersChange({ ...filters, search: e.target.value });
  };

  const handlePositionGroupChange = (value: string) => {
    onFiltersChange({
      ...filters,
      positionGroup: value as keyof typeof POSITION_GROUPS | '',
      position: '', // Reset specific position when group changes
    });
  };

  const handlePositionChange = (value: string) => {
    onFiltersChange({ ...filters, position: value === 'all' ? '' : value });
  };

  const handleSortFieldChange = (value: string) => {
    onFiltersChange({ ...filters, sortField: value as SortField });
  };

  const toggleSortDirection = () => {
    onFiltersChange({
      ...filters,
      sortDirection: filters.sortDirection === 'asc' ? 'desc' : 'asc',
    });
  };

  const clearFilters = () => {
    onFiltersChange(defaultFilters);
  };

  // Get positions available based on selected group
  const availablePositions =
    filters.positionGroup && filters.positionGroup !== 'All Positions'
      ? POSITION_GROUPS[filters.positionGroup]
      : ALL_POSITIONS;

  return (
    <div className="space-y-4" data-testid="roster-filters">
      {/* Search and Count Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        {/* Search Input */}
        <div className="relative flex-1 w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search players..."
            value={filters.search}
            onChange={handleSearchChange}
            className="pl-9"
            data-testid="player-search-input"
          />
        </div>

        {/* Results Count */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>
            Showing{' '}
            <span className="font-medium" style={{ color: teamText(teamPrimaryColor) }}>
              {playerCount}
            </span>{' '}
            of <span className="font-medium">{totalCount}</span> players
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-7 px-2 text-xs">
              <X className="h-3 w-3 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Filter Controls Row */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Filter className="h-4 w-4" />
          <span>Filters:</span>
        </div>

        {/* Position Group Select */}
        <Select
          value={filters.positionGroup || 'All Positions'}
          onValueChange={handlePositionGroupChange}
        >
          <SelectTrigger className="w-[140px]" data-testid="position-group-select">
            <SelectValue placeholder="Position Group" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All Positions">All Positions</SelectItem>
            <SelectItem value="Offense">Offense</SelectItem>
            <SelectItem value="Defense">Defense</SelectItem>
            <SelectItem value="Special Teams">Special Teams</SelectItem>
          </SelectContent>
        </Select>

        {/* Specific Position Select */}
        <Select value={filters.position || 'all'} onValueChange={handlePositionChange}>
          <SelectTrigger className="w-[100px]" data-testid="position-select">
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

        {/* Divider */}
        <div className="hidden sm:block w-px h-6 bg-border" />

        {/* Sort Controls */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Sort:</span>
          <Select value={filters.sortField} onValueChange={handleSortFieldChange}>
            <SelectTrigger className="w-[120px]" data-testid="sort-field-select">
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
            onClick={toggleSortDirection}
            title={filters.sortDirection === 'asc' ? 'Ascending' : 'Descending'}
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
    </div>
  );
}

export default RosterFilters;
