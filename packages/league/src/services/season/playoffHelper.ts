import type { NewGame } from '@endzone/database/schema/games';
import { v4 as uuidv4 } from 'uuid';

import type { TeamWithStats } from '../../repositories/season/iSeasonRepository';

/**
 * Playoff seeding result for a single conference
 */
export interface ConferenceSeeding {
  seeding: Array<TeamWithStats & { seed: number; type: 'division_winner' | 'wild_card' }>;
  divisionWinners: TeamWithStats[];
  wildCards: TeamWithStats[];
}

/**
 * Complete playoff seeding for both conferences
 */
export interface PlayoffSeeding {
  seasonId: string;
  afc: ConferenceSeeding;
  nfc: ConferenceSeeding;
}

/**
 * Playoff helper functions for seeding calculations
 * Extracted from PlayoffService to maintain 150-line limit
 */

/**
 * Sort teams by win percentage, then point differential
 * @param a - First team
 * @param b - Second team
 * @returns Sort order (-1 if a > b, 1 if a < b, 0 if equal)
 */
export function sortByRecord(a: TeamWithStats, b: TeamWithStats): number {
  const aWins = a.wins ?? 0;
  const bWins = b.wins ?? 0;
  if (bWins !== aWins) return bWins - aWins;

  const aPointDiff = (a.pointsFor ?? 0) - (a.pointsAgainst ?? 0);
  const bPointDiff = (b.pointsFor ?? 0) - (b.pointsAgainst ?? 0);
  return bPointDiff - aPointDiff;
}

/**
 * Get division winners from conference teams
 * @param conferenceTeams - Teams in the conference
 * @returns Division winners sorted by record
 */
export function getDivisionWinners(conferenceTeams: TeamWithStats[]): TeamWithStats[] {
  const divisions = ['North', 'South', 'East', 'West'] as const;
  return divisions
    .map((division) => {
      const divisionTeams = conferenceTeams.filter((t) => t.division === division);
      return divisionTeams.sort(sortByRecord)[0];
    })
    .filter((t): t is TeamWithStats => t !== undefined)
    .sort(sortByRecord);
}

/**
 * Get wild card teams from conference teams
 * @param conferenceTeams - Teams in the conference
 * @param divisionWinners - Division winners (excluded from wild card consideration)
 * @returns Top 3 wild card teams sorted by record
 */
export function getWildCards(
  conferenceTeams: TeamWithStats[],
  divisionWinners: TeamWithStats[]
): TeamWithStats[] {
  const winnerIds = new Set(divisionWinners.map((t) => t.teamId));
  return conferenceTeams
    .filter((t) => !winnerIds.has(t.teamId))
    .sort(sortByRecord)
    .slice(0, 3);
}

/**
 * Create seeded playoff standings
 * @param divisionWinners - Division winners (seeds 1-4)
 * @param wildCards - Wild card teams (seeds 5-7)
 * @returns Seeded teams with seed numbers and types
 */
export function createSeeding(
  divisionWinners: TeamWithStats[],
  wildCards: TeamWithStats[]
): Array<TeamWithStats & { seed: number; type: 'division_winner' | 'wild_card' }> {
  return [
    ...divisionWinners.map((team, index) => ({
      ...team,
      seed: index + 1,
      type: 'division_winner' as const,
    })),
    ...wildCards.map((team, index) => ({
      ...team,
      seed: 5 + index,
      type: 'wild_card' as const,
    })),
  ].sort((a, b) => a.seed - b.seed);
}

/**
 * Generate Wild Card round games
 * Creates matchups: #2 vs #7, #3 vs #6, #4 vs #5 for each conference
 * @param seasonId - Season ID
 * @param seeding - Playoff seeding for both conferences
 * @returns Array of playoff games to create
 */
export function generateWildCardGames(seasonId: string, seeding: PlayoffSeeding): NewGame[] {
  const games: NewGame[] = [];
  const now = new Date().toISOString();
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + 7); // Start playoffs next week

  // Wild Card Round matchups: #2 vs #7, #3 vs #6, #4 vs #5
  const wildCardMatchups = [
    { home: 1, away: 5 }, // #2 vs #7 (index 1 vs 6)
    { home: 2, away: 4 }, // #3 vs #6 (index 2 vs 5)
    { home: 3, away: 3 }, // #4 vs #5 (index 3 vs 4)
  ];

  const conferences = [
    { name: 'AFC' as const, seeding: seeding.afc.seeding },
    { name: 'NFC' as const, seeding: seeding.nfc.seeding },
  ];

  for (const conference of conferences) {
    for (const matchup of wildCardMatchups) {
      const homeTeam = conference.seeding[matchup.home];
      const awayTeam = conference.seeding[matchup.away];

      if (homeTeam !== undefined && awayTeam !== undefined) {
        games.push({
          id: uuidv4(),
          seasonId,
          week: 18,
          scheduledDate: baseDate.toISOString(),
          homeTeamId: homeTeam.teamId,
          awayTeamId: awayTeam.teamId,
          stadiumId: homeTeam.stadiumId ?? null,
          status: 'scheduled',
          homeScore: 0,
          awayScore: 0,
          quarter: 0,
          timeRemaining: '15:00',
          createdAt: now,
          updatedAt: now,
        });
      }
    }
  }

  return games;
}
