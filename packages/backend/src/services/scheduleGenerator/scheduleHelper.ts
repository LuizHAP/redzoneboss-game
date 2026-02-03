import { v4 as uuidv4 } from 'uuid';

import type { TeamsByDivision } from './types';

import type { NewGame } from '@/db/schema/games';
import type { Conference, Division } from '@/repositories/team/ITeamRepository';

/**
 * Group teams by conference and division
 */
export function groupTeamsByDivision(
  teams: Array<{
    id: string;
    abbreviation: string;
    conference: Conference;
    division: Division;
    stadiumId: string;
  }>
): TeamsByDivision {
  const grouped: TeamsByDivision = {
    AFC: { North: [], South: [], East: [], West: [] },
    NFC: { North: [], South: [], East: [], West: [] },
  };

  for (const team of teams) {
    const conf = team.conference;
    const div = team.division;
    grouped[conf][div].push(team);
  }

  return grouped;
}

/**
 * Proper Fisher-Yates shuffle
 */
function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * Generate schedule (256 games for 16-game season)
 * Each team plays 16 games: 8 home, 8 away
 */
export function createNFLSchedule(
  teamsByDivision: TeamsByDivision,
  seasonId: string,
  startDate?: string
): NewGame[] {
  // Try multiple times to get a complete schedule (sometimes shuffling doesn't work perfectly)
  for (let attempt = 0; attempt < 10; attempt++) {
    const generatedGames: NewGame[] = [];

    // Get all teams
    const allTeams: Array<{
      id: string;
      abbreviation: string;
      conference: Conference;
      division: Division;
      stadiumId: string;
    }> = [];
    for (const conf of ['AFC', 'NFC'] as const) {
      for (const div of ['North', 'South', 'East', 'West'] as const) {
        allTeams.push(...teamsByDivision[conf][div]);
      }
    }

    // Create home and away game slots
    // Each team needs 8 home games and 8 away games
    const homeSlots: typeof allTeams = [];
    const awaySlots: typeof allTeams = [];

    for (const team of allTeams) {
      for (let i = 0; i < 8; i++) {
        homeSlots.push(team);
        awaySlots.push(team);
      }
    }

    // Properly shuffle both lists
    const shuffledHome = shuffle(homeSlots);
    let shuffledAway = shuffle(awaySlots);

    let week = 1;

    // Track which away slots have been used
    const usedAwaySlots = new Set<number>();

    // Pair up home and away slots
    for (let i = 0; i < 256; i++) {
      const homeTeam = shuffledHome[i]!;
      let awayTeam: (typeof allTeams)[0] | null = null;
      let awayIndex = -1;

      // Find an unused away slot with a different team
      for (let j = 0; j < 256; j++) {
        if (usedAwaySlots.has(j)) continue;
        if (shuffledAway[j]!.id !== homeTeam.id) {
          awayTeam = shuffledAway[j]!;
          awayIndex = j;
          break;
        }
      }

      // Skip if we can't find a valid opponent
      if (awayTeam === null) break;

      usedAwaySlots.add(awayIndex);

      const baseDate = startDate ? new Date(startDate) : new Date();
      const gameDate = new Date(baseDate);
      gameDate.setDate(gameDate.getDate() + (week - 1) * 7);
      week = (week % 17) + 1;

      const now = new Date().toISOString();

      generatedGames.push({
        id: uuidv4(),
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        stadiumId: homeTeam.stadiumId,
        seasonId,
        scheduledDate: gameDate.toISOString(),
        week,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        quarter: 0,
        timeRemaining: '15:00',
        possession: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    // If we got all 256 games, return them
    if (generatedGames.length === 256) {
      return generatedGames;
    }
  }

  // If we couldn't get 256 games after multiple attempts, return what we have
  // (this should rarely happen)
  throw new Error('Failed to generate complete schedule after multiple attempts');
}
