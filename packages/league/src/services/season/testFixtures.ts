import type { Season } from '@endzone/database/schema/seasons';

import type { TeamWithStats } from '../../repositories/season/iSeasonRepository';

/**
 * Test fixtures for PlayoffService tests
 * Extracted to keep test file under 200 lines
 */

export const mockSeason: Season = {
  id: 'season-1',
  year: 2024,
  careerId: null,
  name: '2024 Season',
  status: 'regular',
  startDate: '2024-09-01',
  endDate: '2025-02-01',
  currentWeek: 17,
  totalWeeks: 18,
  createdAt: '2024-09-01T00:00:00Z',
  updatedAt: '2024-09-01T00:00:00Z',
};

/**
 * Create a mock team with given properties
 */
export function createMockTeam(overrides: Partial<TeamWithStats> = {}): TeamWithStats {
  return {
    teamId: 'team-1',
    teamName: 'Test Team',
    teamCity: 'Test City',
    abbreviation: 'TST',
    conference: 'AFC',
    division: 'North',
    primaryColor: '#000000',
    secondaryColor: '#FFFFFF',
    logoUrl: null,
    stadiumId: 'stadium-1',
    wins: 10,
    losses: 6,
    ties: 0,
    pointsFor: 350,
    pointsAgainst: 300,
    ...overrides,
  };
}

/**
 * Create mock AFC teams with varying records
 */
export function createMockAFCTeams(count: number = 7): TeamWithStats[] {
  return Array.from({ length: count }, (_, i) => ({
    teamId: `afc${i + 1}`,
    teamName: `AFC ${i + 1}`,
    teamCity: `City ${i + 1}`,
    abbreviation: `AFC${i + 1}`,
    conference: 'AFC' as const,
    division: ['North', 'South', 'East', 'West'][i % 4] as 'North' | 'South' | 'East' | 'West',
    primaryColor: '#000000',
    secondaryColor: '#FFFFFF',
    logoUrl: null,
    stadiumId: `stadium-${i + 1}`,
    wins: 12 - i,
    losses: 4 + i,
    ties: 0,
    pointsFor: 400 - i * 10,
    pointsAgainst: 300 + i * 10,
  }));
}

/**
 * Create mock NFC teams with varying records
 */
export function createMockNFCTeams(count: number = 7): TeamWithStats[] {
  return Array.from({ length: count }, (_, i) => ({
    teamId: `nfc${i + 1}`,
    teamName: `NFC ${i + 1}`,
    teamCity: `City ${i + 7}`,
    abbreviation: `NFC${i + 1}`,
    conference: 'NFC' as const,
    division: ['North', 'South', 'East', 'West'][i % 4] as 'North' | 'South' | 'East' | 'West',
    primaryColor: '#000000',
    secondaryColor: '#FFFFFF',
    logoUrl: null,
    stadiumId: `stadium-${i + 8}`,
    wins: 12 - i,
    losses: 4 + i,
    ties: 0,
    pointsFor: 400 - i * 10,
    pointsAgainst: 300 + i * 10,
  }));
}

/**
 * Create complete mock teams for both conferences
 */
export function createMockTeams(): TeamWithStats[] {
  return [...createMockAFCTeams(7), ...createMockNFCTeams(7)];
}
