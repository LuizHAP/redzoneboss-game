import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';

const single = vi.fn();
const select = vi.fn(() => ({ single }));
const insert = vi.fn((_row: Record<string, unknown>) => ({ select }));
const from = vi.fn(() => ({ insert }));

vi.mock('@/lib/supabase/api', () => ({ createApiClient: () => ({ from }) }));
vi.mock('@/lib/rateLimit', () => ({
  getClientIdentifier: () => '203.0.113.7',
  checkRateLimit: () => ({ success: true, remaining: 4, resetTime: Date.now() + 60_000 }),
}));

function signup(body: Record<string, unknown>) {
  return POST(
    new NextRequest('http://localhost/api/signup', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ana Souza', email: 'ana@example.test', website: '', ...body }),
      headers: { 'accept-language': 'pt-BR', 'user-agent': 'test' },
    })
  );
}

function insertedRow(): Record<string, unknown> {
  return insert.mock.calls[0]?.[0] ?? {};
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  single.mockResolvedValue({ data: { id: 'row-1' }, error: null });
});

describe('POST /api/signup', () => {
  it('records the partner that brought the sign-up', async () => {
    const response = await signup({ ref: 'quarta-pra-uma', utmSource: 'x', utmMedium: 'podcast' });

    expect(response.status).toBe(200);
    expect(insertedRow()).toMatchObject({
      source: 'quarta-pra-uma',
      utm_medium: 'podcast',
      utm_campaign: null,
      utm_content: null,
    });
  });

  it('records the UTM source and campaign without a partner', async () => {
    await signup({ utmSource: 'x', utmMedium: 'social', utmCampaign: 'beta-2026' });

    expect(insertedRow()).toMatchObject({
      source: 'x',
      utm_medium: 'social',
      utm_campaign: 'beta-2026',
    });
  });

  it.each([{}, { ref: 'Bad Ref!' }, { utmSource: 'x'.repeat(101) }])(
    'keeps website when the campaign is missing or invalid (%j)',
    async (campaign) => {
      await signup(campaign);

      expect(insertedRow()).toMatchObject({ source: 'website', utm_medium: null });
    }
  );

  it('still answers a repeated email as signed up', async () => {
    single.mockResolvedValue({ data: null, error: { code: '23505' } });

    const response = await signup({ ref: 'quarta-pra-uma' });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true });
  });

  it('stores nothing when the bot trap is filled', async () => {
    const response = await signup({ website: 'spam' });

    expect(response.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
  });
});
