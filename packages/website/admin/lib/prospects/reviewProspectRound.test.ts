import { describe, expect, it } from 'vitest';

import { reviewProspectRound } from './reviewProspectRound';
import type { KnownProspects } from './types';

const NOBODY: KnownProspects = { handles: new Set(), refs: new Map() };

function account(overrides: Record<string, unknown> = {}) {
  return {
    handle: '@Exemplo_Pod',
    name: 'Exemplo Podcast',
    kind: 'podcast',
    followers: 4200,
    followersVerified: true,
    engagement: '30 por post',
    lastPost: '2026-10-20',
    why: 'Fala de draft toda semana',
    score: 5,
    band: '1k-10k',
    ref: 'exemplo-pod',
    review: false,
    notes: '',
    dm: 'Oi!',
    followUp: 'Oi de novo!',
    ...overrides,
  };
}

const roundOf = (...prospects: unknown[]) => JSON.stringify({ round: '2026-10-26', prospects });

describe('reviewing a round', () => {
  it('cleans a new account: handle without @ and lowercased, empty text as null', () => {
    const review = reviewProspectRound(roundOf(account()), NOBODY);

    expect(review).toMatchObject({ ok: true, round: '2026-10-26' });
    const [entry] = review.ok ? review.entries : [];
    expect(entry).toMatchObject({
      kind: 'new',
      handle: 'exemplo_pod',
      prospect: { handle: 'exemplo_pod', ref: 'exemplo-pod', notes: null, lastPost: '2026-10-20' },
    });
  });

  it('marks a stored handle as existing, whatever its other fields', () => {
    const known = { handles: new Set(['exemplo_pod']), refs: new Map() };

    const review = reviewProspectRound(roundOf(account({ score: 9 })), known);

    expect(review.ok && review.entries).toEqual([{ kind: 'existing', handle: 'exemplo_pod' }]);
  });

  it('refuses a link another prospect holds, and the same handle or link twice in a round', () => {
    const known = { handles: new Set<string>(), refs: new Map([['taken', 'outro']]) };

    const review = reviewProspectRound(
      roundOf(
        account({ handle: 'um', ref: 'taken' }),
        account({ handle: 'dois', ref: 'livre' }),
        account({ handle: 'Dois', ref: 'outro-link' }),
        account({ handle: 'tres', ref: 'livre' })
      ),
      known
    );

    expect(review.ok && review.entries.map(({ kind, handle }) => [kind, handle])).toEqual([
      ['invalid', 'um'],
      ['new', 'dois'],
      ['invalid', 'dois'],
      ['invalid', 'tres'],
    ]);
  });

  it.each([
    [{ kind: 'blog' }, 'Tipo desconhecido'],
    [{ band: '5k' }, 'Faixa desconhecida'],
    [{ handle: 'nome com espaço' }, 'Handle fora da regra do X'],
    [{ ref: 'Com_Maiuscula' }, 'Link fora da regra (a-z, 0-9 e hífen)'],
  ])('says why an account is invalid: %o', (overrides, reason) => {
    const review = reviewProspectRound(roundOf(account(overrides)), NOBODY);

    expect(review.ok && review.entries[0]).toMatchObject({ kind: 'invalid', reason });
  });

  it('keeps unknown followers and an empty link as null', () => {
    const review = reviewProspectRound(
      roundOf(account({ followers: null, lastPost: null, ref: '', review: true, dm: '' })),
      NOBODY
    );

    expect(review.ok && review.entries[0]).toMatchObject({
      kind: 'new',
      prospect: { followers: null, lastPost: null, ref: null, review: true, dm: null },
    });
  });

  it.each([
    ['{ not json', 'not_json'],
    ['{"round":"2026-10-26"}', 'not_a_round'],
    [JSON.stringify({ prospects: Array.from({ length: 101 }, () => ({})) }), 'too_many'],
  ])('refuses text that is not a round: %s', (text, error) => {
    expect(reviewProspectRound(text, NOBODY)).toEqual({ ok: false, error });
  });

  it('takes the parsed body of a request as well as text', () => {
    const review = reviewProspectRound({ prospects: [account()] }, NOBODY);

    expect(review).toMatchObject({ ok: true, round: null, entries: [{ kind: 'new' }] });
  });
});

function elsewhere(overrides: Record<string, unknown> = {}) {
  return {
    channel: 'discord',
    name: 'GM Games',
    kind: 'community',
    url: 'https://discord.com/servers/general-manager-games-665602768400023563',
    language: 'en',
    sourceUrl: 'https://discord.com/servers',
    why: 'Público de Football GM',
    score: 4,
    ...overrides,
  };
}

describe('reviewing a prospect found off X', () => {
  it('makes a slug handle and a link key, with an unknown band when none is given', () => {
    const review = reviewProspectRound(roundOf(elsewhere()), NOBODY);

    const [entry] = review.ok ? review.entries : [];
    expect(entry).toMatchObject({
      kind: 'new',
      handle: 'discord-gm-games',
      prospect: {
        channel: 'discord',
        band: 'unknown',
        language: 'en',
        urlKey: 'discord.com/servers/general-manager-games-665602768400023563',
        ref: null,
      },
    });
  });

  it('keeps taking an X account with no channel, as the bot posts it', () => {
    const review = reviewProspectRound(roundOf(account()), NOBODY);

    const [entry] = review.ok ? review.entries : [];
    expect(entry).toMatchObject({ kind: 'new', prospect: { channel: 'x', url: null } });
  });

  it('marks a stored link key or slug as existing, even with another spelling of the link', () => {
    const known = {
      handles: new Set<string>(),
      urlKeys: new Set(['discord.com/servers/general-manager-games-665602768400023563']),
      refs: new Map<string, string>(),
    };

    const review = reviewProspectRound(
      roundOf(
        elsewhere({
          url: 'http://www.discord.com/servers/general-manager-games-665602768400023563/?utm_source=x',
        })
      ),
      known
    );

    expect(review.ok && review.entries).toEqual([{ kind: 'existing', handle: 'discord-gm-games' }]);
  });

  it('refuses the same link twice in a round, and bad fields with the reason', () => {
    const review = reviewProspectRound(
      roundOf(
        elsewhere(),
        elsewhere({ name: 'Outro nome' }),
        elsewhere({ name: 'Sem link', url: 'não é link' }),
        elsewhere({ name: 'Canal ruim', channel: 'telegram' }),
        elsewhere({ name: 'Nota ruim', url: 'https://example.com/a', score: 9 })
      ),
      NOBODY
    );

    expect(review.ok && review.entries.map((entry) => entry.kind)).toEqual([
      'new',
      'invalid',
      'invalid',
      'invalid',
      'invalid',
    ]);
    expect(review.ok && review.entries[1]).toMatchObject({ reason: 'Repetido na rodada' });
    expect(review.ok && review.entries[2]).toMatchObject({
      handle: 'Sem link',
      reason: 'Link inválido',
    });
    expect(review.ok && review.entries[3]).toMatchObject({ reason: 'Canal desconhecido' });
  });
});
