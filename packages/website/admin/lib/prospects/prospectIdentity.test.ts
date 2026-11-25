import { describe, expect, it } from 'vitest';

import { normalizeProspectUrl, prospectSlug } from './prospectIdentity';

describe('normalizeProspectUrl', () => {
  it.each([
    ['https://www.Reddit.com/r/Football_GM/', 'reddit.com/r/Football_GM'],
    ['http://reddit.com/r/Football_GM?utm_source=x#top', 'reddit.com/r/Football_GM'],
    ['https://example.com/a?b=2&a=1&fbclid=z', 'example.com/a?a=1&b=2'],
  ])('turns %s into %s', (raw, key) => {
    expect(normalizeProspectUrl(raw)).toBe(key);
  });

  it('gives the same key to links that differ only in noise', () => {
    expect(normalizeProspectUrl('https://www.x.com/a/?ref=1')).toBe(
      normalizeProspectUrl('http://x.com/a')
    );
  });

  it.each(['', 'not a link', 'ftp://example.com/a', 'javascript:alert(1)'])('refuses %j', (raw) => {
    expect(normalizeProspectUrl(raw)).toBeNull();
  });
});

describe('prospectSlug', () => {
  it('writes a slug of the channel and the name, without accents', () => {
    expect(prospectSlug('podcast', 'NFL de Buteco')).toBe('podcast-nfl-de-buteco');
    expect(prospectSlug('discord', 'Gênero & Cia!')).toBe('discord-genero-cia');
  });

  it('keeps it within 60 characters and without a trailing dash', () => {
    const slug = prospectSlug('forum', 'a'.repeat(100));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
  });
});
