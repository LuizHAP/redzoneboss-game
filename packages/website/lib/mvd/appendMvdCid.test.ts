import { describe, expect, it } from 'vitest';

import { appendMvdCid } from './appendMvdCid';

const ID = 'AbCd1234EfGh5678';

describe('carrying the id on a game address', () => {
  it('adds it to an address with no query', () => {
    expect(appendMvdCid('/play/login', ID)).toBe(`/play/login?mvd_cid=${ID}`);
  });

  it('keeps the address query and adds the id after it', () => {
    expect(appendMvdCid('/play/username?returnUrl=%2Fplay%2Froster', ID)).toBe(
      `/play/username?returnUrl=%2Fplay%2Froster&mvd_cid=${ID}`
    );
  });

  it('replaces an id the address already had', () => {
    expect(appendMvdCid('/play/login?mvd_cid=ZzZz9999YyYy0000', ID)).toBe(
      `/play/login?mvd_cid=${ID}`
    );
  });

  it('keeps the hash', () => {
    expect(appendMvdCid('/play/about#whats-new', ID)).toBe(`/play/about?mvd_cid=${ID}#whats-new`);
  });
});
