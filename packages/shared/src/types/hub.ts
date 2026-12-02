import type { DraftBlockData } from './draft';
import type { JobStanding } from './job';
import type { LeagueWeekView } from './leagues';
import type { MarketBlock } from './market';
import type { HubNewsItem } from './news';
import type { PressView } from './press';
import type { RenewalsBlock } from './renewal';
import type { PlayoffFinish, PlayoffRound } from './season';
import type { TradeProposalsBlock } from './trade';

export interface HubTeamSummary {
  id: string;
  city: string;
  name: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl: string | null;
}

export interface HubTeam extends HubTeamSummary {
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  stadium: { name: string; capacity: number } | null;
}

export interface HubSeason {
  id: string;
  year: number;
  status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';
  currentWeek: number;
  totalWeeks: number;
}

export interface HubRecord {
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  divisionPosition: number | null;
}

export interface HubGameSide {
  team: HubTeamSummary;
  record: { wins: number; losses: number; ties: number };
  score: number;
  seed: number | null;
}

export interface HubKickoff {
  /** Eastern Time calendar date, `YYYY-MM-DD`. */
  date: string;
  /** Eastern Time, `4:25 PM`. */
  time: string;
}

export interface HubLiveClock {
  quarter: number | 'OT';
  clock: string;
}

export interface HubMatchup {
  /** `NFC North` when both teams share a division. */
  division: string | null;
  stadium: string | null;
}

export interface HubGame {
  id: string;
  week: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'postponed';
  scheduledDate: string;
  kickoff: HubKickoff;
  live: HubLiveClock | null;
  matchup: HubMatchup;
  home: HubGameSide;
  away: HubGameSide;
  playoffRound: PlayoffRound | null;
}

export type HubWeekCardState = 'gameDay' | 'inProgress' | 'weekDone' | 'noGames' | 'seasonComplete';

export type HubOffWeekReason = 'bye' | 'awaitingPlayoffs' | 'missedPlayoffs' | 'eliminated';

export interface HubAdvance {
  week: number;
  label: string;
}

/** What a team out of the playoffs, or resting on its bye, may do with the round. */
export interface HubPlayoffChoices {
  simulateRest: boolean;
  watch: boolean;
}

export interface HubWeekCard {
  state: HubWeekCardState;
  game: HubGame | null;
  nextGame: HubGame | null;
  strength: { home: number; away: number } | null;
  offWeek: HubOffWeekReason | null;
  advance: HubAdvance | null;
  /** Only while the player's team has no game left in the current playoff round. */
  playoffChoices?: HubPlayoffChoices;
}

export interface HubPlayoffSeed {
  seed: number;
  team: HubTeamSummary;
  wins: number;
  losses: number;
  ties: number;
  finish: PlayoffFinish | null;
}

export interface HubPlayoffs {
  round: PlayoffRound;
  seeds: Record<'AFC' | 'NFC', HubPlayoffSeed[]>;
  teamSeed: number | null;
  teamFinish: PlayoffFinish | null;
}

export interface HubDivisionWinner {
  team: HubTeamSummary;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
}

export interface HubSeasonResult {
  year: number;
  champion: HubTeamSummary;
  superBowl: HubGame;
  teamFinish: PlayoffFinish | 'missed';
  teamSeed: number | null;
  teamRun: HubGame[];
  conferenceChampions: HubTeamSummary[];
  divisionWinners: HubDivisionWinner[];
  nextYear: number;
}

export interface HubStandingRow {
  team: HubTeamSummary;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  winPercentage: number;
  pointDifferential: number;
  position: number;
}

export interface HubTopPlayer {
  id: string;
  firstName: string;
  lastName: string;
  position: string;
  number: number;
  overall: number;
}

export interface HubRoster {
  count: number;
  averageOverall: number;
  topPlayers: HubTopPlayer[];
  payroll: number;
  salaryCap: number;
  salaryFloor: number;
}

export interface HubOffseasonPlayer extends HubTopPlayer {
  age: number;
}

export interface HubRetirement {
  player: HubOffseasonPlayer;
  seasons: number;
  replacedBy: HubOffseasonPlayer;
  slot: string;
}

export interface HubRatingChange {
  player: HubOffseasonPlayer;
  before: number;
  after: number;
}

export interface HubOffseasonSummary {
  year: number;
  retirements: HubRetirement[];
  risers: HubRatingChange[];
  fallers: HubRatingChange[];
}

export type HubRecapOffReason = 'bye' | 'firstRoundBye' | 'eliminated' | 'outOfPlayoffs';

/** The week (or playoff round) just closed, opened once in the Central after advancing. */
export interface HubWeekRecap {
  week: number;
  playoffRound: PlayoffRound | null;
  teamGame: HubGame | null;
  offReason: HubRecapOffReason | null;
  games: HubGame[];
  /** The week's importance 3 news, for the recap to put first */
  highlights: HubNewsItem[];
}

export interface HubSnapshot {
  /** Set by the site's read when the player plays a friends league */
  league?: LeagueWeekView | null;
  team: HubTeam;
  season: HubSeason | null;
  record: HubRecord;
  weekCard: HubWeekCard | null;
  weekGames: HubGame[];
  results: HubGame[];
  upcoming: HubGame[];
  division: HubStandingRow[];
  roster: HubRoster;
  playoffs: HubPlayoffs | null;
  seasonResult: HubSeasonResult | null;
  offseason: HubOffseasonSummary | null;
  recap: HubWeekRecap | null;
  /** The latest news of the league, the most important first, at most five */
  news: HubNewsItem[];
  /** The coach's job: trust, status and goal */
  job: JobStanding;
  /** The pending press question, or the latest answered one; null before the first */
  press: PressView | null;
  /** The cap space, the window and the free agent pool, for the Central's market block */
  market: MarketBlock;
  /** The year's draft, until week 1 is played; null when there is none */
  draft: DraftBlockData | null;
  /** The contracts of the coach's team that end, while the season is complete; null otherwise */
  renewals: RenewalsBlock | null;
  /** The AI's trade proposals waiting for the coach, while trades are open; null otherwise */
  tradeProposals: TradeProposalsBlock | null;
}
