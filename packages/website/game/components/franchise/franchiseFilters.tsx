import { Search, X } from 'lucide-react';
import * as React from 'react';

import { Button } from '@game/components/ui/button/button';
import { Input } from '@game/components/ui/input/input';
import { Label } from '@game/components/ui/label/label';
import { cn } from '@game/lib/utils';

type Conference = 'AFC' | 'NFC' | 'all';
type Division = 'North' | 'South' | 'East' | 'West' | 'all';

interface FranchiseFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedConference: Conference;
  onConferenceChange: (conference: Conference) => void;
  selectedDivision: Division;
  onDivisionChange: (division: Division) => void;
  totalCount: number;
  filteredCount: number;
}

const conferences: { value: Conference; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'AFC', label: 'AFC' },
  { value: 'NFC', label: 'NFC' },
];

const divisions: { value: Division; label: string }[] = [
  { value: 'all', label: 'All Divisions' },
  { value: 'North', label: 'North' },
  { value: 'South', label: 'South' },
  { value: 'East', label: 'East' },
  { value: 'West', label: 'West' },
];

/**
 * FranchiseFilters provides search and filtering controls for the franchise selection UI.
 * Includes:
 * - Text search for team names/cities
 * - Conference filter (AFC/NFC)
 * - Division filter (North/South/East/West)
 */
const FranchiseFilters: React.FC<FranchiseFiltersProps> = ({
  searchQuery,
  onSearchChange,
  selectedConference,
  onConferenceChange,
  selectedDivision,
  onDivisionChange,
  totalCount,
  filteredCount,
}) => {
  return (
    <div className="space-y-4" data-testid="franchise-filters">
      {/* Search Input */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
          <Search className="h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
        </div>
        <Input
          type="text"
          placeholder="Search teams by name or city..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 sm:pl-10"
          data-testid="search-input"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter Buttons Row */}
      <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-4">
        {/* Conference Filter */}
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground shrink-0">Conference:</Label>
          <div className="flex gap-1" data-testid="conference-filter">
            {conferences.map(({ value, label }) => (
              <Button
                key={value}
                size="sm"
                variant={selectedConference === value ? 'default' : 'outline'}
                onClick={() => onConferenceChange(value)}
                className={cn(
                  'min-w-[40px] sm:min-w-[50px] text-xs sm:text-sm',
                  selectedConference === value && value === 'AFC' && 'bg-red-600 hover:bg-red-700',
                  selectedConference === value && value === 'NFC' && 'bg-blue-600 hover:bg-blue-700'
                )}
                data-testid={`conference-${value}`}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Division Filter */}
        <div className="flex items-center gap-2">
          <Label className="text-sm text-muted-foreground shrink-0">Division:</Label>
          <div className="flex flex-wrap gap-1" data-testid="division-filter">
            {divisions.map(({ value, label }) => (
              <Button
                key={value}
                size="sm"
                variant={selectedDivision === value ? 'default' : 'outline'}
                onClick={() => onDivisionChange(value)}
                className="text-xs sm:text-sm"
                data-testid={`division-${value}`}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Results Count */}
        <div className="sm:ml-auto text-xs sm:text-sm text-muted-foreground">
          {filteredCount === totalCount ? (
            <span>{totalCount} teams</span>
          ) : (
            <span>
              Showing {filteredCount} of {totalCount} teams
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export { FranchiseFilters, type FranchiseFiltersProps, type Conference, type Division };
