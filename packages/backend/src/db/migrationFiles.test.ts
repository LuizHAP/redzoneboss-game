import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../../supabase/migrations'
);

// The Supabase CLI applies `<14-digit timestamp>_<name>.sql` files in name order; anything else in
// the folder is skipped, which would silently leave a change out of every database.
describe('supabase/migrations', () => {
  const entries = fs.readdirSync(MIGRATIONS_DIR, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);

  it('holds only migrations the Supabase CLI applies, besides drizzle-kit meta folder', () => {
    expect(files.filter((name) => !/^\d{14}_[a-z0-9_]+\.sql$/.test(name))).toEqual([]);
    expect(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)).toEqual([
      'meta',
    ]);
  });

  it('gives every migration its own timestamp', () => {
    const timestamps = files.map((name) => name.slice(0, 14));
    expect(new Set(timestamps).size).toBe(timestamps.length);
  });

  it('has a single initial schema migration', () => {
    expect(files.filter((name) => name.endsWith('_initial_schema.sql'))).toHaveLength(1);
  });
});
