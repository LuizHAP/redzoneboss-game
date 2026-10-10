import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GameButton } from './gameButton';

let open = false;
let hasSession = false;

vi.mock('@/lib/gameAvailability', () => ({
  isGameOpen: () => Promise.resolve(open),
}));

vi.mock('@/lib/readGameSession', () => ({
  readGameSession: () => Promise.resolve(hasSession),
}));

type LinkElement = ReactElement<{ href: string; children: string }>;

describe('GameButton', () => {
  beforeEach(() => {
    open = false;
    hasSession = false;
  });

  it('shows nothing while the game is closed', async () => {
    hasSession = true;

    await expect(GameButton({ lang: 'pt-BR' })).resolves.toBeNull();
  });

  it('links to the game with the label for the session while the game is open', async () => {
    open = true;
    hasSession = true;

    const button = (await GameButton({ lang: 'pt-BR' })) as ReactElement<{ children: LinkElement }>;
    const link = button.props.children;

    expect(link.props.href).toBe('/jogar');
    expect(link.props.children).toBe('Continuar');
  });
});
