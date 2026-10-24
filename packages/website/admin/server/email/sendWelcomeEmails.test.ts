import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NOT_CONFIGURED, sendWelcomeEmails } from './sendWelcomeEmails';

const SENDS = [
  { id: 'row-1', email: 'coach.golf@example.com' },
  { id: 'row-2', email: 'coach.hotel@example.com' },
];

const fetchMock = vi.fn<typeof fetch>();

function answer(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('sending the welcome emails', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('RESEND_API_KEY', 're_test');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('sends one batch, one email per address, from no-reply with no reply-to', async () => {
    fetchMock.mockResolvedValue(answer(200, { data: [{ id: 'rs-1' }, { id: 'rs-2' }] }));

    const outcomes = await sendWelcomeEmails(SENDS);

    expect(outcomes).toEqual([
      { id: 'row-1', providerId: 'rs-1', error: null },
      { id: 'row-2', providerId: 'rs-2', error: null },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails/batch');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer re_test' });
    const emails = JSON.parse(String(init?.body)) as Record<string, unknown>[];
    expect(emails).toHaveLength(2);
    expect(emails[0]).toMatchObject({
      from: 'Redzone Boss <no-reply@redzoneboss.com>',
      to: ['coach.golf@example.com'],
      subject: 'Seu acesso ao Redzone Boss está liberado',
      tags: [{ name: 'kind', value: 'welcome' }],
    });
    expect(emails[0]).not.toHaveProperty('reply_to');
    expect(emails[0]!.html).toContain('https://redzoneboss.com/play/signup');
  });

  it("fails every email with the service's message when it refuses the batch", async () => {
    fetchMock.mockResolvedValue(answer(429, { message: 'Too many requests' }));

    expect(await sendWelcomeEmails(SENDS)).toEqual([
      { id: 'row-1', providerId: null, error: 'Too many requests' },
      { id: 'row-2', providerId: null, error: 'Too many requests' },
    ]);
  });

  it('fails every email when the service cannot be reached', async () => {
    fetchMock.mockRejectedValue(new Error('fetch failed'));

    expect((await sendWelcomeEmails(SENDS)).map(({ error }) => error)).toEqual([
      'fetch failed',
      'fetch failed',
    ]);
  });

  it('sends nothing without the key', async () => {
    vi.stubEnv('RESEND_API_KEY', '');

    expect((await sendWelcomeEmails(SENDS)).map(({ error }) => error)).toEqual([
      NOT_CONFIGURED,
      NOT_CONFIGURED,
    ]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
