import { describe, expect, it } from 'vitest';

import { footprintPerUnit } from './careerFootprint';

const BEFORE = [
  { table: 'careers', rows: 0, bytes: 16_384 },
  { table: 'career_players', rows: 0, bytes: 32_768 },
  { table: 'games', rows: 256, bytes: 100_000 },
  { table: 'teams', rows: 32, bytes: 50_000 },
];
const AFTER = [
  { table: 'careers', rows: 20, bytes: 24_576 },
  { table: 'career_players', rows: 50_720, bytes: 12_032_768 },
  { table: 'games', rows: 5_376, bytes: 2_100_000 },
  { table: 'teams', rows: 32, bytes: 50_000 },
];

describe('footprintPerUnit', () => {
  it('divides each table delta by the number of careers, largest first, and leaves unchanged tables out', () => {
    const footprint = footprintPerUnit(BEFORE, AFTER, 20);

    expect(footprint.tables).toEqual([
      { table: 'career_players', rowsPerCareer: 2_536, bytesPerCareer: 600_000 },
      { table: 'games', rowsPerCareer: 256, bytesPerCareer: 100_000 },
      { table: 'careers', rowsPerCareer: 1, bytesPerCareer: 409.6 },
    ]);
  });

  it('adds the totals and the megabytes per 1,000 careers', () => {
    const footprint = footprintPerUnit(BEFORE, AFTER, 20);

    expect(footprint.rowsPerCareer).toBe(2_793);
    expect(footprint.bytesPerCareer).toBeCloseTo(700_409.6);
    expect(footprint.megabytesPer1000Careers).toBeCloseTo(700.4096);
  });

  it('treats a table missing before as empty', () => {
    const footprint = footprintPerUnit([], [{ table: 'press', rows: 2, bytes: 8_192 }], 2);

    expect(footprint.tables).toEqual([{ table: 'press', rowsPerCareer: 1, bytesPerCareer: 4_096 }]);
  });
});
