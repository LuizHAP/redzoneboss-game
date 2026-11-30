import { describe, expect, it } from 'vitest';

import { isGroupId } from './isGroupId';

describe('isGroupId', () => {
  it('accepts a uuid in either case and nothing else', () => {
    expect(isGroupId('2f8c1d7e-0000-4000-8000-000000000001')).toBe(true);
    expect(isGroupId('2F8C1D7E-0000-4000-8000-000000000001')).toBe(true);
    expect(isGroupId('not-a-uuid')).toBe(false);
    expect(isGroupId('')).toBe(false);
    expect(isGroupId('2f8c1d7e-0000-4000-8000-000000000001 ')).toBe(false);
  });
});
