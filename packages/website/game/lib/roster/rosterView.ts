import { ALL_POSITIONS, POSITION_GROUPS, type RosterFiltersState } from './rosterFilterOptions';
import type { Player, PositionGroup, RosterData, RosterTab } from './types';

export function playersForTab(roster: RosterData, tab: RosterTab): Player[] {
  switch (tab) {
    case 'active':
      return roster.active;
    case 'inactive':
      return roster.inactive;
    case 'injured_reserve':
      return roster.injuredReserve;
    case 'practice_squad':
      return roster.practiceSquad;
    default:
      return roster.all;
  }
}

function matchesSearch(player: Player, search: string): boolean {
  const query = search.toLowerCase();
  return (
    `${player.firstName} ${player.lastName}`.toLowerCase().includes(query) ||
    player.position.toLowerCase().includes(query) ||
    player.number.toString().includes(query)
  );
}

function compare(a: Player, b: Player, field: RosterFiltersState['sortField']): number {
  switch (field) {
    case 'name':
      return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`);
    case 'position':
      return a.position.localeCompare(b.position);
    case 'rating':
      return b.overallRating - a.overallRating;
    case 'salary':
      return b.salary - a.salary;
    case 'age':
      return a.age - b.age;
    case 'experience':
      return b.experience - a.experience;
  }
}

export function filterRoster(players: Player[], filters: RosterFiltersState): Player[] {
  const group =
    filters.positionGroup && filters.positionGroup !== 'All Positions'
      ? (POSITION_GROUPS[filters.positionGroup] as readonly string[])
      : null;
  return players
    .filter((p) => !filters.search || matchesSearch(p, filters.search))
    .filter((p) => group === null || group.includes(p.position))
    .filter((p) => !filters.position || p.position === filters.position)
    .sort((a, b) => {
      const order = compare(a, b, filters.sortField);
      return filters.sortDirection === 'asc' ? order : -order;
    });
}

const POSITION_ORDER: readonly string[] = ALL_POSITIONS;

function positionRank(position: string): number {
  const rank = POSITION_ORDER.indexOf(position);
  return rank === -1 ? POSITION_ORDER.length : rank;
}

// Groups follow the offense-defense-special teams order, keeping each group's players as sorted.
export function groupByPosition(players: Player[]): PositionGroup[] {
  const groups = new Map<string, Player[]>();
  for (const player of players) {
    groups.set(player.position, [...(groups.get(player.position) ?? []), player]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => positionRank(a) - positionRank(b) || a.localeCompare(b))
    .map(([position, grouped]) => ({ position, players: grouped }));
}
