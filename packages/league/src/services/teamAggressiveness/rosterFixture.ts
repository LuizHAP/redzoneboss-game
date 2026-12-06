import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

export interface RosterRatings {
  qb?: number;
  rb?: number;
  wr?: number;
  line?: number;
  te?: number;
  defense?: number;
}

const NEUTRAL = 82;
const OFFENSE_SLOTS = ['qb', 'rb1', 'wr1', 'wr2', 'te', 'lt', 'lg', 'c', 'rg', 'rt'] as const;
const DEFENSE_SLOTS = ['de1', 'de2', 'dt1', 'olb1', 'mlb', 'cb1', 'cb2', 'fs', 'ss'] as const;

function player(id: string, overallRating: number): SimulationPlayer {
  return {
    id,
    firstName: id,
    lastName: 'Test',
    position: id.toUpperCase(),
    overallRating,
    attributes: {} as SimulationPlayer['attributes'],
    fatigue: 0,
  };
}

function ratingOf(slot: string, ratings: RosterRatings): number {
  if (slot === 'qb') return ratings.qb ?? NEUTRAL;
  if (slot === 'rb1') return ratings.rb ?? NEUTRAL;
  if (slot === 'wr1' || slot === 'wr2') return ratings.wr ?? NEUTRAL;
  if (slot === 'te') return ratings.te ?? NEUTRAL;
  if (['lt', 'lg', 'c', 'rg', 'rt'].includes(slot)) return ratings.line ?? NEUTRAL;
  return ratings.defense ?? NEUTRAL;
}

export function rosterFixture(ratings: RosterRatings = {}): SimulationTeamRoster {
  const slots = [...OFFENSE_SLOTS, ...DEFENSE_SLOTS];
  const players = slots.map((slot) => player(slot, ratingOf(slot, ratings)));
  const ids = Object.fromEntries(slots.map((slot) => [slot, slot]));
  return {
    teamId: 'team',
    teamName: 'Team',
    teamCity: 'City',
    teamAbbreviation: 'TST',
    teamPrimaryColor: '#000000',
    teamSecondaryColor: '#ffffff',
    players,
    starters: {
      offense: ids as unknown as SimulationTeamRoster['starters']['offense'],
      defense: ids as unknown as SimulationTeamRoster['starters']['defense'],
      specialTeams: { k: 'k', p: 'p' },
    },
  };
}
