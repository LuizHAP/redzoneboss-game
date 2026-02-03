/**
 * Mock Database Helpers
 *
 * Provides utilities for mocking database operations in tests.
 */

import { vi } from 'vitest';

/**
 * Mock team data for testing
 */
export const mockTeams = [
  {
    id: 'team-1',
    name: 'Patriots',
    city: 'New England',
    abbreviation: 'NE',
    conference: 'AFC',
    division: 'East',
    logoUrl: '/logos/ne.png',
    primaryColor: '#002244',
    secondaryColor: '#C60C30',
    stadiumId: 'stadium-1',
  },
  {
    id: 'team-2',
    name: 'Cowboys',
    city: 'Dallas',
    abbreviation: 'DAL',
    conference: 'NFC',
    division: 'East',
    logoUrl: '/logos/dal.png',
    primaryColor: '#003594',
    secondaryColor: '#869397',
    stadiumId: 'stadium-2',
  },
];

/**
 * Mock stadium data for testing
 */
export const mockStadiums = [
  {
    id: 'stadium-1',
    name: 'Gillette Stadium',
    city: 'Foxborough',
    state: 'MA',
    capacity: 65878,
    surfaceType: 'FieldTurf',
    roofType: 'Open',
  },
  {
    id: 'stadium-2',
    name: 'AT&T Stadium',
    city: 'Arlington',
    state: 'TX',
    capacity: 80000,
    surfaceType: 'Matrix Turf',
    roofType: 'Retractable',
  },
];

/**
 * Mock player data for testing
 */
export const mockPlayers = [
  {
    id: 'player-1',
    firstName: 'Tom',
    lastName: 'Brady',
    position: 'QB',
    number: 12,
    age: 44,
    height: 76,
    weight: 225,
    college: 'Michigan',
    experience: 23,
    overallRating: 99,
    salary: 25000000,
    contractYears: 2,
    teamId: 'team-1',
  },
  {
    id: 'player-2',
    firstName: 'Dak',
    lastName: 'Prescott',
    position: 'QB',
    number: 4,
    age: 30,
    height: 74,
    weight: 238,
    college: 'Mississippi State',
    experience: 8,
    overallRating: 88,
    salary: 40000000,
    contractYears: 4,
    teamId: 'team-2',
  },
];

/**
 * Create a mock database instance
 */
export function createMockDatabase() {
  const mockDb = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    returning: vi.fn().mockReturnThis(),
    execute: vi.fn().mockResolvedValue([]),
  };

  return mockDb;
}

/**
 * Mock the database connection module.
 * Note: vi.mock is hoisted, so we cannot use it here with a closure over mockDb.
 * Callers must set up vi.mock('@/db/connection') at the top of their test file
 * and then use: (getDatabase as Mock).mockReturnValue(mockDb) in beforeEach.
 */
export function mockDatabaseConnection() {
  return createMockDatabase();
}
