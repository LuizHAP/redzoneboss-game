import type { NewGame } from '@endzone/database/schema/games';
import { v4 as uuidv4 } from 'uuid';

import type { TeamsByDivision } from './types';
import type { Conference, Division } from '../../repositories/team/iTeamRepository';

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
 * Each team plays exactly once per week (except one bye week)
 */
export function createNFLSchedule(
  teamsByDivision: TeamsByDivision,
  seasonId: string,
  startDate?: string
): NewGame[] {
  const games: NewGame[] = [];
  const homeGamesCount = new Map<string, number>();
  const awayGamesCount = new Map<string, number>();
  const totalGamesCount = new Map<string, number>();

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

  // We need 256 games total
  // Each team plays 16 games (one bye week per team)
  // Distributed over 17 weeks: 256 games ÷ 17 weeks ≈ 15.05 games per week
  // So we need 15 or 16 games per week

  // For each week 1-17
  for (let week = 1; week <= 17; week++) {
    // Determine how many teams play this week
    // Each team gets one bye week over 17 weeks
    // Week 1-16: 16 games (32 teams play)
    // Week 17: 0 games (everyone already played 16 games)
    // This gives us: 16 weeks × 16 games = 256 games

    let teamsPlayingThisWeek: string[];

    if (week <= 16) {
      // Weeks 1-16: All teams play
      teamsPlayingThisWeek = allTeams.map((t) => t.id);
    } else {
      // Week 17: No teams play (everyone has already played 16 games)
      teamsPlayingThisWeek = [];
    }

    // Shuffle for randomness
    shuffleArray(teamsPlayingThisWeek);

    // Create matchups by pairing adjacent teams
    const numGames = teamsPlayingThisWeek.length / 2;
    for (let i = 0; i < numGames; i++) {
      const team1 = teamsPlayingThisWeek[i * 2]!;
      const team2 = teamsPlayingThisWeek[i * 2 + 1]!;

      // Determine home/away based on balance
      let homeTeam = team1;
      let awayTeam = team2;
      const homeCount1 = homeGamesCount.get(team1) ?? 0;
      const homeCount2 = homeGamesCount.get(team2) ?? 0;
      const awayCount1 = awayGamesCount.get(team1) ?? 0;
      const awayCount2 = awayGamesCount.get(team2) ?? 0;

      // Flip to balance home/away games
      // If team1 has more home games than team2, and team2 has fewer away games, flip
      if (homeCount1 > homeCount2 && awayCount2 < awayCount1) {
        homeTeam = team2;
        awayTeam = team1;
      }
      // Also flip if team1 already has 8+ home games and team2 has fewer than 8
      else if (homeCount1 >= 8 && homeCount2 < 8) {
        homeTeam = team2;
        awayTeam = team1;
      }
      // Or if team1 has way more home games (more than 2 difference)
      else if (homeCount1 >= homeCount2 + 2) {
        homeTeam = team2;
        awayTeam = team1;
      }

      const baseDate = startDate != null ? new Date(startDate) : new Date();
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

      // Update counts
      homeGamesCount.set(homeTeam, (homeGamesCount.get(homeTeam) ?? 0) + 1);
      awayGamesCount.set(awayTeam, (awayGamesCount.get(awayTeam) ?? 0) + 1);
      totalGamesCount.set(homeTeam, (totalGamesCount.get(homeTeam) ?? 0) + 1);
      totalGamesCount.set(awayTeam, (totalGamesCount.get(awayTeam) ?? 0) + 1);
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
    // Next's parser (SWC) rejects a non-null assertion as a destructuring target.
    const swapped = array[i]!;
    array[i] = array[j]!;
    array[j] = swapped;
  }
}
