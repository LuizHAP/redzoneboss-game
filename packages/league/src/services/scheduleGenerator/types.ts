/**
 * Types and error classes for ScheduleGeneratorService
 */

import type { Conference, Division } from '../../repositories/team/iTeamRepository';

/**
 * Options for schedule generation
 */
export interface ScheduleGeneratorOptions {
  /** Season ID to generate schedule for */
  seasonId: string;
  /** Optional start date for the season (defaults to current date) */
  startDate?: string;
}

/**
 * Result of schedule generation
 */
export interface ScheduleResult {
  /** Total number of games generated */
  gamesGenerated: number;
  /** Number of teams scheduled */
  teamsScheduled: number;
  /** Number of weeks in the season */
  weeks: number;
}

/**
 * Error thrown when season is not found
 */
export class SeasonNotFoundError extends Error {
  constructor(seasonId: string) {
    super(`Season with ID '${seasonId}' not found`);
    this.name = 'SeasonNotFoundError';
  }
}

/**
 * Error thrown when team count is invalid (not 32 teams)
 */
export class InvalidTeamsError extends Error {
  constructor(actualCount: number) {
    super(`Expected 32 teams to generate schedule, found ${actualCount}`);
    this.name = 'InvalidTeamsError';
  }
}

/**
 * Team grouping by conference and division
 */
export type TeamsByDivision = Record<
  Conference,
  Record<
    Division,
    Array<{
      id: string;
      abbreviation: string;
      conference: Conference;
      division: Division;
      stadiumId: string;
    }>
  >
>;
