import { describe, expect, it } from 'vitest';

import { readStatusRequest } from './statusRequestSchema';

describe("the bot's status request", () => {
  it('takes the handle as X shows it, and a blank note as none', () => {
    expect(readStatusRequest({ handle: '@BearsSofrencia', status: 'dm_sent', note: '  ' })).toEqual(
      { ok: true, request: { handle: 'bearssofrencia', status: 'dm_sent', note: null } }
    );
  });

  it('keeps a note of up to 500 characters, trimmed', () => {
    const note = 'x'.repeat(500);
    expect(
      readStatusRequest({ handle: 'rnb', status: 'replied', note: ` ${note} ` })
    ).toMatchObject({ ok: true, request: { note } });
  });

  it('names the first field that breaks its rule', () => {
    expect(readStatusRequest({ handle: 'no spaces', status: 'dm_sent' })).toEqual({
      ok: false,
      field: 'handle',
    });
    expect(readStatusRequest({ handle: 'rnb', status: 'done' })).toEqual({
      ok: false,
      field: 'status',
    });
    expect(readStatusRequest({ handle: 'rnb', status: 'replied', note: 'x'.repeat(501) })).toEqual({
      ok: false,
      field: 'note',
    });
    expect(readStatusRequest({ status: 'replied' })).toEqual({ ok: false, field: 'handle' });
  });

  it('refuses anything but an object', () => {
    for (const body of [null, 'dm_sent', 3, ['rnb']]) {
      expect(readStatusRequest(body)).toEqual({ ok: false, field: 'body' });
    }
  });
});
