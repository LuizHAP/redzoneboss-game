import { LEADER_CATEGORIES } from '@endzone/shared/types/playerPage';
import {
  createLoader,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from 'nuqs/server';

export const STANDINGS_TABS = [
  'standings',
  'rankings',
  'players',
  'games',
  'compare',
  'team-stats',
] as const;
export type StandingsTab = (typeof STANDINGS_TABS)[number];

export const GAME_STATUS_FILTERS = [
  'all',
  'scheduled',
  'in_progress',
  'completed',
  'postponed',
] as const;

// In the link, so a reload keeps it: no week in the link means the current one
export const ALL_WEEKS = 'all';

export const GAMES_PER_PAGE = 10;

// What the standings page reads on the server; changing one of them reads the page again.
export const standingsSearchParams = {
  tab: parseAsStringLiteral(STANDINGS_TABS).withDefault('standings'),
  teamId: parseAsString.withDefault(''),
  game: parseAsString.withDefault(''),
  status: parseAsStringLiteral(GAME_STATUS_FILTERS).withDefault('completed'),
  week: parseAsString.withDefault(''),
  offset: parseAsInteger.withDefault(0),
  team1: parseAsString.withDefault(''),
  team2: parseAsString.withDefault(''),
  subTab: parseAsStringLiteral(LEADER_CATEGORIES).withDefault('passingYards'),
};

export type StandingsSearch = inferParserType<typeof standingsSearchParams>;

export const loadStandingsSearchParams = createLoader(standingsSearchParams);
