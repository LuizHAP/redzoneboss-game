import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CommunityLinks } from './communityLinks';

describe('CommunityLinks', () => {
  it('shows nothing while no community address is set', () => {
    expect(renderToString(<CommunityLinks links={[]} />)).toBe('');
  });

  it('links each community that has an address', () => {
    const html = renderToString(
      <CommunityLinks links={[{ label: 'Discord', href: 'https://discord.gg/exemplo' }]} />
    );

    expect(html).toContain('href="https://discord.gg/exemplo"');
    expect(html).toContain('Discord');
    expect(html).not.toContain('WhatsApp');
  });
});
