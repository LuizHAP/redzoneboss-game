import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from './route';

const insert = vi.fn();
const from = vi.fn(() => ({ insert }));
const rateLimit = { success: true, remaining: 4, resetTime: Date.now() + 60_000 };

vi.mock('@/lib/supabase/api', () => ({ createApiClient: () => ({ from }) }));
vi.mock('@/lib/rateLimit', () => ({
  getClientIdentifier: () => '203.0.113.7',
  checkRateLimit: () => rateLimit,
}));

const VALID = {
  name: 'Ana Souza',
  email: 'ana@example.test',
  profileUrl: 'https://x.com/quartapraum',
  platform: 'podcast',
  audience: '1k-10k',
  message: 'Tenho um podcast semanal.',
  consent: true,
  website: '',
};

function apply(body: Record<string, unknown>) {
  return POST(
    new NextRequest('http://localhost/api/partners', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'user-agent': 'test' },
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  rateLimit.success = true;
  insert.mockResolvedValue({ error: null });
});

describe('POST /api/partners', () => {
  it('stores a valid application with the origin of the visit', async () => {
    const response = await apply({ ...VALID, ref: 'quarta-pra-uma' });

    expect(response.status).toBe(200);
    expect(from).toHaveBeenCalledWith('partner_applications');
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Ana Souza',
        email: 'ana@example.test',
        profile_url: 'https://x.com/quartapraum',
        platform: 'podcast',
        audience: '1k-10k',
        message: 'Tenho um podcast semanal.',
        source: 'quarta-pra-uma',
        ip_address: '203.0.113.7',
        user_agent: 'test',
        consented_at: expect.any(String),
      })
    );
  });

  it('answers a repeated email as received without a second row', async () => {
    insert.mockResolvedValue({ error: { code: '23505' } });

    const response = await apply(VALID);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
  });

  it('stores nothing when the bot trap is filled', async () => {
    const response = await apply({ ...VALID, website: 'spam' });

    expect(response.status).toBe(200);
    expect(insert).not.toHaveBeenCalled();
  });

  it.each([
    ['consent', { consent: false }, 'Marque a autorização para enviar.'],
    ['email', { email: 'not-an-email' }, 'Digite um email válido.'],
    [
      'profileUrl',
      { profileUrl: 'ftp://perfil' },
      'Digite o link do seu perfil, começando com https://.',
    ],
    ['platform', { platform: 'orkut' }, 'Escolha a plataforma.'],
    ['audience', { audience: 'muita' }, 'Escolha o tamanho da audiência.'],
    ['message', { message: 'x'.repeat(1001) }, 'A mensagem deve ter até 1000 caracteres.'],
  ])('refuses an invalid %s in Portuguese', async (field, change, message) => {
    const response = await apply({ ...VALID, ...change });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ details: [{ field, message }] });
    expect(insert).not.toHaveBeenCalled();
  });

  it('refuses too many requests', async () => {
    rateLimit.success = false;

    const response = await apply(VALID);

    expect(response.status).toBe(429);
    expect(insert).not.toHaveBeenCalled();
  });

  it('says when the application could not be saved', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    insert.mockResolvedValue({ error: { code: '500', message: 'down' } });

    const response = await apply(VALID);

    expect(response.status).toBe(500);
  });
});
