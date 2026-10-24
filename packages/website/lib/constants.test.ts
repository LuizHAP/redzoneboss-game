import { afterEach, describe, expect, it, vi } from 'vitest';

describe('the community links', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('name the WhatsApp address a group', async () => {
    vi.stubEnv('NEXT_PUBLIC_WHATSAPP_CHANNEL_URL', 'https://chat.whatsapp.com/exemplo');
    vi.stubEnv('NEXT_PUBLIC_DISCORD_URL', '');

    const { COMMUNITY_LINKS, WHATSAPP_GROUP_URL } = await import('./constants');

    expect(WHATSAPP_GROUP_URL).toBe('https://chat.whatsapp.com/exemplo');
    expect(COMMUNITY_LINKS).toEqual([
      { label: 'Grupo no WhatsApp', href: 'https://chat.whatsapp.com/exemplo' },
    ]);
  });
});
