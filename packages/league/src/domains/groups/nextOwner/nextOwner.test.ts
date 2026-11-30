import { describe, expect, it } from 'vitest';

import { nextOwner } from './nextOwner';

describe('nextOwner', () => {
  it('gives the seat to the member who joined first', () => {
    expect(
      nextOwner([
        { userId: 'b', joinedAt: '2026-11-02T10:00:00Z' },
        { userId: 'a', joinedAt: '2026-11-03T10:00:00Z' },
        { userId: 'c', joinedAt: '2026-11-01T10:00:00Z' },
      ])
    ).toBe('c');
  });

  it('breaks a tie by the smaller account id', () => {
    expect(
      nextOwner([
        { userId: 'b', joinedAt: '2026-11-02T10:00:00Z' },
        { userId: 'a', joinedAt: '2026-11-02T10:00:00Z' },
      ])
    ).toBe('a');
  });

  it('gives no one for an empty group', () => {
    expect(nextOwner([])).toBeNull();
  });
});
