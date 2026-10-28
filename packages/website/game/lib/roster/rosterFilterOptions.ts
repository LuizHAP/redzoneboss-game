export const POSITION_GROUPS = {
  'All Positions': [],
  Offense: ['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT'],
  Defense: ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'],
  'Special Teams': ['K', 'P', 'LS'],
} as const;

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

export type SortField = 'name' | 'position' | 'rating' | 'salary' | 'age' | 'experience';
export type SortDirection = 'asc' | 'desc';

export interface RosterFiltersState {
  search: string;
  positionGroup: keyof typeof POSITION_GROUPS | '';
  position: string;
  sortField: SortField;
  sortDirection: SortDirection;
}

export const defaultFilters: RosterFiltersState = {
  search: '',
  positionGroup: '',
  position: '',
  sortField: 'position',
  sortDirection: 'asc',
};
