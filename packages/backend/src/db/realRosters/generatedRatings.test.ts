import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { generatedRatings } from './generatedRatings';

const REFERENCE_MIGRATION = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../../supabase/migrations/20261007122718_reference_data.sql'
);

function ratingsInReferenceMigration(): Map<string, number[]> {
  const sql = fs.readFileSync(REFERENCE_MIGRATION, 'utf8');
  const statement = sql.slice(sql.indexOf('INSERT INTO "players"'));
  const header = statement.slice(statement.indexOf('(') + 1, statement.indexOf(')')).split(', ');
  const position = header.indexOf('"position"');
  const rating = header.indexOf('"overall_rating"');
  const ratings = new Map<string, number[]>();
  for (const line of statement.split('\n').filter((row) => row.startsWith("  ('player-"))) {
    const values = line
      .trim()
      .replace(/^\(|\),?$/g, '')
      .split(', ');
    const key = values[position]!.replaceAll("'", '');
    ratings.set(key, [...(ratings.get(key) ?? []), Number(values[rating])]);
  }
  for (const values of ratings.values()) values.sort((a, b) => b - a);
  return ratings;
}

describe('generatedRatings', () => {
  it('gives each position the ratings of the roster the simulation was tuned on', () => {
    expect(Object.fromEntries(generatedRatings())).toEqual(
      Object.fromEntries(ratingsInReferenceMigration())
    );
  });

  it('holds 96 QBs, 192 WRs and 32 long snappers, best first', () => {
    const ratings = generatedRatings();

    expect([
      ratings.get('QB')?.length,
      ratings.get('WR')?.length,
      ratings.get('LS')?.length,
    ]).toEqual([96, 192, 32]);
    expect(ratings.get('QB')).toEqual([...ratings.get('QB')!].sort((a, b) => b - a));
  });

  it('leaves Math.random as it found it', () => {
    const original = Math.random;

    generatedRatings();

    expect(Math.random).toBe(original);
  });
});
