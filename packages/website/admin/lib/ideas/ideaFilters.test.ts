import { describe, expect, it } from 'vitest';

import { parseIdeaFilter } from './ideaFilters';

describe('parseIdeaFilter', () => {
  it('defaults to pending', () => {
    expect(parseIdeaFilter(undefined)).toBe('pending');
  });

  it.each(['pending', 'approved', 'declined'] as const)('reads %s', (filter) => {
    expect(parseIdeaFilter(filter)).toBe(filter);
  });

  it('falls back to pending for an unknown or repeated value', () => {
    expect(parseIdeaFilter('hidden')).toBe('pending');
    expect(parseIdeaFilter(['approved', 'declined'])).toBe('pending');
  });
});
