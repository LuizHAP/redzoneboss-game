import { afterEach, describe, expect, it, vi } from 'vitest';

import { gameDateLabel } from './gameDateLabel';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('gameDateLabel', () => {
  it.each(['America/Sao_Paulo', 'Asia/Tokyo', 'UTC'])('reads the stored day in %s', (zone) => {
    vi.stubEnv('TZ', zone);

    expect(gameDateLabel('2026-09-14T00:00:00.000Z')).toBe('Mon Sep 14');
  });

  it('reads a date with no time part as the same day', () => {
    vi.stubEnv('TZ', 'America/Sao_Paulo');

    expect(gameDateLabel('2026-09-14')).toBe('Mon Sep 14');
  });
});
