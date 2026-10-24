// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { CommunitySection } from './communitySection';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));
vi.mock('posthog-js/react', () => ({ usePostHog: () => undefined }));

const GROUP = 'https://chat.whatsapp.com/exemplo';

function linksOf(whatsappUrl: string): HTMLAnchorElement[] {
  document.body.innerHTML = renderToString(<CommunitySection whatsappUrl={whatsappUrl} />);
  return [...document.querySelectorAll('a')];
}

describe('CommunitySection', () => {
  it('leads with a button into the WhatsApp group', () => {
    const [first] = linksOf(GROUP);

    expect(first?.textContent).toBe('ENTRAR NO GRUPO DO WHATSAPP');
    expect(first?.getAttribute('href')).toBe(GROUP);
    expect(first?.getAttribute('target')).toBe('_blank');
  });

  it('shows no WhatsApp button while the group has no address', () => {
    const links = linksOf('');

    expect(links.some((link) => link.textContent?.includes('WHATSAPP'))).toBe(false);
    expect(links[0]?.getAttribute('href')).toBe('mailto:redzonebossgame@gmail.com');
  });
});
