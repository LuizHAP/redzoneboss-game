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
 * Generate schedule (256 games for 16-game season)
 * Each team plays 16 games: 8 home, 8 away
 * Each team plays exactly once per week (except bye week)
 */
export function createNFLSchedule(
  teamsByDivision: TeamsByDivision,
  seasonId: string,
  startDate?: string
): NewGame[] {
  const games: NewGame[] = [];
  const matchups = new Set<string>(); // Track "teamId-teamId" to avoid duplicates
  const homeGamesCount = new Map<string, number>(); // teamId -> home games
  const awayGamesCount = new Map<string, number>(); // teamId -> away games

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

  // For each week 1-17
  for (let week = 1; week <= 17; week++) {
    // Select 16 teams to play (16 get bye, rotate each week)
    const weekOffset = (week - 1) % 32; // Rotate starting position
    const activeTeams: string[] = [];
    for (let i = 0; i < 16; i++) {
      activeTeams.push(allTeams[(weekOffset + i) % 32]!.id);
    }

    // Shuffle active teams for random matchups
    shuffleArray(activeTeams);

    // Create 8 matchups
    for (let i = 0; i < 8; i++) {
      let homeTeam = activeTeams[i * 2]!;
      let awayTeam = activeTeams[i * 2 + 1]!;

      // Check home/away balance and flip if needed
      const homeCount = homeGamesCount.get(homeTeam) || 0;
      const awayCount = awayGamesCount.get(awayTeam) || 0;

      // If home team already has 8 home games and away team has fewer than 8 away games, flip
      if (homeCount >= 8 && awayCount < 8) {
        [homeTeam, awayTeam] = [awayTeam, homeTeam];
      }

      // Skip duplicate matchups (teams play twice max - once home, once away)
      const matchupKey = [homeTeam, awayTeam].sort().join('-');
      if (matchups.has(matchupKey)) {
        continue; // Skip if already played
      }
      matchups.add(matchupKey);

      // Update home/away counts
      homeGamesCount.set(homeTeam, (homeGamesCount.get(homeTeam) || 0) + 1);
      awayGamesCount.set(awayTeam, (awayGamesCount.get(awayTeam) || 0) + 1);

      const baseDate = startDate ? new Date(startDate) : new Date();
      const gameDate = new Date(baseDate);
      gameDate.setDate(gameDate.getDate() + (week - 1) * 7);

      const now = new Date().toISOString();

      // Find the home team object to get stadium ID
      const homeTeamObj = allTeams.find((t) => t.id === homeTeam);
      if (!homeTeamObj) {
        throw new Error(`Home team not found: ${homeTeam}`);
      }

      games.push({
        id: uuidv4(),
        seasonId,
        week,
        homeTeamId: homeTeam,
        awayTeamId: awayTeam,
        stadiumId: homeTeamObj.stadiumId,
        status: 'scheduled',
        scheduledDate: gameDate.toISOString(),
        homeScore: 0,
        awayScore: 0,
        quarter: 0,
        timeRemaining: '15:00',
        possession: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return games;
}

/**
 * Fisher-Yates shuffle (in-place)
 */
function shuffleArray<T>(array: T[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i]!, array[j]!] = [array[j]!, array[i]!];
  }
}
