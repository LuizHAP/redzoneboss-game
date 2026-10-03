import { teamIds } from './players';

import type { NewSeason, NewTeamStats } from '@/db/schema/schema';

/**
 * Generate historical seasons data
 */
export function generateSeasons(): NewSeason[] {
  const currentYear = new Date().getFullYear();
  const seasons: NewSeason[] = [];

  // Generate seasons for the past 5 years plus current season only
  for (let year = currentYear - 4; year <= currentYear; year++) {
    let status: 'upcoming' | 'preseason' | 'regular' | 'playoffs' | 'completed';

    if (year < currentYear) {
      status = 'completed';
    } else if (year === currentYear) {
      status = 'regular'; // Current season in progress
    } else {
      status = 'upcoming';
    }

    seasons.push({
      id: `season-${year}`,
      year,
      name: `${year} NFL Season`,
      status,
      startDate: `${year}-09-07`,
      endDate: `${year + 1}-02-09`,
      currentWeek: status === 'completed' ? 18 : status === 'regular' ? 1 : 0,
      totalWeeks: 18,
    });
  }

  return seasons;
}

/**
 * Generate random team stats for historical seasons
 */
export function generateTeamStats(seasonId: string, isCompleted: boolean): NewTeamStats[] {
  const stats: NewTeamStats[] = [];

  for (const teamId of teamIds) {
    // recordGameResult increments these rows, so a season still being played starts empty.
    if (!isCompleted) {
      stats.push({
        teamId,
        seasonId,
        wins: 0,
        losses: 0,
        ties: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        divisionRank: null,
        conferenceRank: null,
      });
      continue;
    }

    // Generate realistic win/loss records
    const totalGames = 17;
    const wins = Math.floor(Math.random() * (totalGames + 1));
    const losses = totalGames - wins;
    const ties = Math.random() > 0.95 ? 1 : 0; // Rare ties

    // Adjust for ties
    const actualLosses = ties > 0 ? losses - 1 : losses;

    const pointsFor = Math.floor(Math.random() * 200) + 200; // 200-400 points
    const pointsAgainst = Math.floor(Math.random() * 200) + 200;

    stats.push({
      teamId,
      seasonId,
      wins,
      losses: Math.max(0, actualLosses),
      ties,
      pointsFor,
      pointsAgainst,
      divisionRank: null, // Will be calculated based on division standings
      conferenceRank: null,
    });
  }

  return stats;
}

/**
 * Pre-generated seasons for seeding
 */
export const seasonsData = generateSeasons();
