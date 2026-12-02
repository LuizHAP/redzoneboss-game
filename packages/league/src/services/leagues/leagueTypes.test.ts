import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const source = readFileSync(resolve(__dirname, '../../../../shared/src/types/leagues.ts'), 'utf8');

describe('league types', () => {
  it('declare no email, user id or other private field', () => {
    for (const name of [
      'email',
      'userId',
      'user_id',
      'displayName',
      'phoneNumber',
      'dateOfBirth',
    ]) {
      expect(source, name).not.toMatch(new RegExp(`\\b${name}\\b`, 'i'));
    }
  });

  it('name members by username only', () => {
    expect(source).toMatch(/username: string/);
  });
});
