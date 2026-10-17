import type { positions } from '@endzone/database/schema/players';
import type { NewPlayer } from '@endzone/database/schema/schema';

import { playerGeneratorService } from '@/services/playerGenerator/playerGenerator';

type Position = (typeof positions)[number];

/**
 * Player data generation utilities and sample NFL player data
 */

// Common college names for player generation
const colleges = [
  'Alabama',
  'Ohio State',
  'Georgia',
  'Michigan',
  'LSU',
  'Clemson',
  'Notre Dame',
  'Texas',
  'Oklahoma',
  'Penn State',
  'Oregon',
  'USC',
  'Florida',
  'Miami',
  'Auburn',
  'Wisconsin',
  'Iowa',
  'Stanford',
  'UCLA',
  'Nebraska',
  'Tennessee',
  'Texas A&M',
  'Florida State',
  'North Carolina',
  'Virginia Tech',
  'Pittsburgh',
  'Louisville',
  'Kentucky',
  'South Carolina',
  'Arkansas',
  'Colorado',
  'Arizona State',
  'Washington',
  'Utah',
  'Baylor',
  'TCU',
  'Oklahoma State',
  'Mississippi State',
];

// Sample first names
export const firstNames = [
  'Patrick',
  'Josh',
  'Lamar',
  'Dak',
  'Justin',
  'Joe',
  'Jalen',
  'Trevor',
  'Tua',
  'Kirk',
  'Derek',
  'Matthew',
  'Russell',
  'Aaron',
  'Deshaun',
  'Baker',
  'Daniel',
  'Sam',
  'Drew',
  'Mac',
  'Zach',
  'Marcus',
  'Kyler',
  'Gardner',
  'Bryce',
  'CJ',
  'Caleb',
  'Drake',
  'James',
  'Michael',
  'Chris',
  'David',
  'John',
  'Robert',
  'William',
  'Anthony',
  'Brandon',
  'Tyler',
  'Austin',
  'Jordan',
  'Kevin',
  'Brian',
  'Eric',
  'Jason',
  'Ryan',
  'Nick',
  'Justin',
  'Scott',
  'Mark',
  'Timothy',
  'Derrick',
  'Henry',
  'Cooper',
  'Tyreek',
  'Davante',
  'Stefon',
  'AJ',
  'DK',
  'CeeDee',
  'Jaylen',
  'Amon-Ra',
  'Garrett',
  "Ja'Marr",
  'Tee',
  'Travis',
  'George',
  'Mark',
  'Dalton',
  'TJ',
  'Nick',
  'Maxx',
  'Myles',
  'Aaron',
  'Micah',
  'Fred',
  'Roquan',
  'Devin',
  'Patrick',
  'Jaire',
  'Sauce',
  'Trevon',
  'Darious',
  'Derwin',
  'Minkah',
  'Justin',
  'Evan',
  'Pat',
  'Harrison',
  'Quentin',
  'Cameron',
  'Leonard',
  'Vita',
];

// Sample last names
export const lastNames = [
  'Mahomes',
  'Allen',
  'Jackson',
  'Prescott',
  'Herbert',
  'Burrow',
  'Hurts',
  'Lawrence',
  'Tagovailoa',
  'Cousins',
  'Carr',
  'Stafford',
  'Wilson',
  'Rodgers',
  'Watson',
  'Mayfield',
  'Jones',
  'Darnold',
  'Lock',
  'Jones',
  'Wilson',
  'Mariota',
  'Murray',
  'Minshew',
  'Young',
  'Stroud',
  'Williams',
  'Maye',
  'Smith',
  'Johnson',
  'Williams',
  'Brown',
  'Davis',
  'Miller',
  'Wilson',
  'Moore',
  'Taylor',
  'Anderson',
  'Thomas',
  'Jackson',
  'White',
  'Harris',
  'Martin',
  'Thompson',
  'Garcia',
  'Martinez',
  'Robinson',
  'Clark',
  'Lewis',
  'Henry',
  'Kupp',
  'Hill',
  'Adams',
  'Diggs',
  'Brown',
  'Metcalf',
  'Lamb',
  'Waddle',
  'St.Brown',
  'Wilson',
  'Chase',
  'Higgins',
  'Kelce',
  'Kittle',
  'Andrews',
  'Schultz',
  'Watt',
  'Bosa',
  'Crosby',
  'Garrett',
  'Donald',
  'Parsons',
  'Warner',
  'Smith',
  'Lloyd',
  'White',
  'Surtain',
  'Gardner',
  'Diggs',
  'Williams',
  'James',
  'Fitzpatrick',
  'Simmons',
  'McPherson',
  'Tucker',
  'Butker',
  'Nelson',
  'Heyward',
  'Vea',
];

/**
 * Generate a unique player ID
 */
function generatePlayerId(teamId: string, index: number): string {
  return `player-${teamId.replace('team-', '')}-${String(index).padStart(3, '0')}`;
}

/**
 * Get a random item from an array
 */
function randomFrom<T>(arr: T[]): T {
  if (arr.length === 0) throw new Error('randomFrom requires non-empty array');
  const item = arr[Math.floor(Math.random() * arr.length)];
  return item as T;
}

/**
 * Get a random integer between min and max (inclusive)
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Position-specific attribute ranges for height, weight, and salary
 */
const positionAttributes: Record<
  Position,
  {
    heightMin: number;
    heightMax: number;
    weightMin: number;
    weightMax: number;
    salaryMin: number;
    salaryMax: number;
  }
> = {
  QB: {
    heightMin: 72,
    heightMax: 78,
    weightMin: 200,
    weightMax: 240,
    salaryMin: 1000000,
    salaryMax: 50000000,
  },
  RB: {
    heightMin: 68,
    heightMax: 74,
    weightMin: 190,
    weightMax: 230,
    salaryMin: 800000,
    salaryMax: 15000000,
  },
  FB: {
    heightMin: 70,
    heightMax: 74,
    weightMin: 240,
    weightMax: 260,
    salaryMin: 600000,
    salaryMax: 3000000,
  },
  WR: {
    heightMin: 68,
    heightMax: 76,
    weightMin: 170,
    weightMax: 220,
    salaryMin: 800000,
    salaryMax: 30000000,
  },
  TE: {
    heightMin: 74,
    heightMax: 80,
    weightMin: 240,
    weightMax: 270,
    salaryMin: 700000,
    salaryMax: 15000000,
  },
  LT: {
    heightMin: 76,
    heightMax: 80,
    weightMin: 300,
    weightMax: 340,
    salaryMin: 1000000,
    salaryMax: 25000000,
  },
  LG: {
    heightMin: 74,
    heightMax: 78,
    weightMin: 300,
    weightMax: 330,
    salaryMin: 800000,
    salaryMax: 18000000,
  },
  C: {
    heightMin: 74,
    heightMax: 78,
    weightMin: 290,
    weightMax: 320,
    salaryMin: 800000,
    salaryMax: 18000000,
  },
  RG: {
    heightMin: 74,
    heightMax: 78,
    weightMin: 300,
    weightMax: 330,
    salaryMin: 800000,
    salaryMax: 18000000,
  },
  RT: {
    heightMin: 76,
    heightMax: 80,
    weightMin: 300,
    weightMax: 340,
    salaryMin: 900000,
    salaryMax: 23000000,
  },
  DE: {
    heightMin: 74,
    heightMax: 80,
    weightMin: 250,
    weightMax: 290,
    salaryMin: 800000,
    salaryMax: 30000000,
  },
  DT: {
    heightMin: 74,
    heightMax: 78,
    weightMin: 290,
    weightMax: 340,
    salaryMin: 800000,
    salaryMax: 25000000,
  },
  NT: {
    heightMin: 72,
    heightMax: 76,
    weightMin: 320,
    weightMax: 360,
    salaryMin: 700000,
    salaryMax: 15000000,
  },
  OLB: {
    heightMin: 72,
    heightMax: 78,
    weightMin: 230,
    weightMax: 260,
    salaryMin: 700000,
    salaryMax: 25000000,
  },
  ILB: {
    heightMin: 72,
    heightMax: 76,
    weightMin: 230,
    weightMax: 255,
    salaryMin: 700000,
    salaryMax: 20000000,
  },
  MLB: {
    heightMin: 72,
    heightMax: 76,
    weightMin: 235,
    weightMax: 260,
    salaryMin: 700000,
    salaryMax: 20000000,
  },
  CB: {
    heightMin: 68,
    heightMax: 75,
    weightMin: 180,
    weightMax: 210,
    salaryMin: 800000,
    salaryMax: 22000000,
  },
  FS: {
    heightMin: 70,
    heightMax: 76,
    weightMin: 190,
    weightMax: 215,
    salaryMin: 700000,
    salaryMax: 18000000,
  },
  SS: {
    heightMin: 70,
    heightMax: 76,
    weightMin: 200,
    weightMax: 220,
    salaryMin: 700000,
    salaryMax: 16000000,
  },
  K: {
    heightMin: 68,
    heightMax: 74,
    weightMin: 180,
    weightMax: 210,
    salaryMin: 600000,
    salaryMax: 5000000,
  },
  P: {
    heightMin: 70,
    heightMax: 76,
    weightMin: 200,
    weightMax: 220,
    salaryMin: 500000,
    salaryMax: 4000000,
  },
  LS: {
    heightMin: 72,
    heightMax: 76,
    weightMin: 240,
    weightMax: 260,
    salaryMin: 500000,
    salaryMax: 1500000,
  },
};

/**
 * Standard roster positions and counts for each team (53-man roster)
 */
const rosterTemplate: { position: Position; count: number }[] = [
  { position: 'QB', count: 3 },
  { position: 'RB', count: 4 },
  { position: 'FB', count: 1 },
  { position: 'WR', count: 6 },
  { position: 'TE', count: 3 },
  { position: 'LT', count: 2 },
  { position: 'LG', count: 2 },
  { position: 'C', count: 2 },
  { position: 'RG', count: 2 },
  { position: 'RT', count: 2 },
  { position: 'DE', count: 4 },
  { position: 'DT', count: 3 },
  { position: 'NT', count: 1 },
  { position: 'OLB', count: 4 },
  { position: 'ILB', count: 2 },
  { position: 'MLB', count: 2 },
  { position: 'CB', count: 6 },
  { position: 'FS', count: 2 },
  { position: 'SS', count: 2 },
  { position: 'K', count: 1 },
  { position: 'P', count: 1 },
  { position: 'LS', count: 1 },
];

/**
 * Generate a single player for a team
 */
function generatePlayer(
  teamId: string,
  position: Position,
  playerIndex: number,
  jerseyNumber: number
): NewPlayer {
  const attrs = positionAttributes[position];
  const experience = randomInt(0, 15);
  const age = 22 + experience + randomInt(-1, 3);

  // Generate player with realistic attributes and calculated OVR
  // Madden-style distribution:
  // - Rookies (0-1 exp): 60-75 OVR
  // - Regular players (2-7 exp): 70-82 OVR
  // - Veterans (8+ exp): 75-88 OVR
  // - Elite players (5% chance for starters): 85-95 OVR
  let generatedPlayer;

  // 5% chance for first player in position group to be elite
  const isElite = playerIndex % 10 === 0 && Math.random() < 0.05;

  if (isElite) {
    generatedPlayer = playerGeneratorService.generateStarPlayer(position);
  } else if (experience <= 1 || age <= 23) {
    // Rookies and young players
    generatedPlayer = playerGeneratorService.generateRookiePlayer(position);
  } else if (experience >= 8 && age >= 29) {
    // Veterans
    generatedPlayer = playerGeneratorService.generateVeteranPlayer(position);
  } else {
    // Regular NFL players (most common)
    generatedPlayer = playerGeneratorService.generateRegularPlayer(position);
  }

  return {
    id: generatePlayerId(teamId, playerIndex),
    firstName: randomFrom(firstNames),
    lastName: randomFrom(lastNames),
    position,
    teamId,
    number: jerseyNumber,
    age,
    height: randomInt(attrs.heightMin, attrs.heightMax),
    weight: randomInt(attrs.weightMin, attrs.weightMax),
    college: randomFrom(colleges),
    experience,
    overallRating: generatedPlayer.overallRating, // Now calculated based on attributes!
    salary: randomInt(attrs.salaryMin, attrs.salaryMax),
    contractYears: randomInt(1, 5),
  };
}

/**
 * Get jersey number ranges for positions
 */
const jerseyRanges: Record<Position, number[]> = {
  QB: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
  RB: [
    20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43,
    44, 45, 46, 47, 48, 49,
  ],
  FB: [30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49],
  WR: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89],
  TE: [80, 81, 82, 83, 84, 85, 86, 87, 88, 89],
  LT: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79],
  LG: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79],
  C: [
    50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73,
    74, 75, 76, 77, 78, 79,
  ],
  RG: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79],
  RT: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79],
  DE: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99],
  DT: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99],
  NT: [90, 91, 92, 93, 94, 95, 96, 97, 98, 99],
  OLB: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59],
  ILB: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59],
  MLB: [50, 51, 52, 53, 54, 55, 56, 57, 58, 59],
  CB: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
  FS: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
  SS: [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
  K: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  P: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  LS: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59],
};

/**
 * Generate a full roster for a team
 */
export function generateTeamRoster(teamId: string): NewPlayer[] {
  const players: NewPlayer[] = [];
  let playerIndex = 1;
  const usedNumbers = new Set<number>();

  for (const { position, count } of rosterTemplate) {
    const availableNumbers = jerseyRanges[position].filter((n) => !usedNumbers.has(n));

    for (let i = 0; i < count; i++) {
      // Get an available jersey number
      const numIndex = Math.floor(Math.random() * availableNumbers.length);
      const jerseyNumber = availableNumbers.splice(numIndex, 1)[0] || playerIndex;
      usedNumbers.add(jerseyNumber);

      players.push(generatePlayer(teamId, position, playerIndex, jerseyNumber));
      playerIndex++;
    }
  }

  return players;
}

/**
 * Team IDs for player generation
 */
export const teamIds = [
  'team-buf',
  'team-mia',
  'team-nep',
  'team-nyj',
  'team-bal',
  'team-cin',
  'team-cle',
  'team-pit',
  'team-hou',
  'team-ind',
  'team-jax',
  'team-ten',
  'team-den',
  'team-kc',
  'team-lv',
  'team-lac',
  'team-dal',
  'team-nyg',
  'team-phi',
  'team-was',
  'team-chi',
  'team-det',
  'team-gb',
  'team-min',
  'team-atl',
  'team-car',
  'team-no',
  'team-tb',
  'team-ari',
  'team-lar',
  'team-sf',
  'team-sea',
];

/**
 * Generate all players for all teams
 */
export function generateAllPlayers(): NewPlayer[] {
  const allPlayers: NewPlayer[] = [];

  for (const teamId of teamIds) {
    allPlayers.push(...generateTeamRoster(teamId));
  }

  return allPlayers;
}
