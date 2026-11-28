import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SeasonCardRoute, { generateMetadata } from './page';

import type { PublicSeasonCard } from '@game/server/data/seasonCard/types';

const ID = 'k3Vx9_aB-0zQwErTyUiq2L';
const OWNER = '7a1c2b3a-0000-4000-8000-0000000000cc';
const CARD: PublicSeasonCard = {
  id: ID,
  ownerId: OWNER,
  facts: {
    username: 'mestre_do_blitz',
    year: 2026,
    wins: 12,
    losses: 4,
    ties: 1,
    pointsFor: 410,
    pointsAgainst: 320,
    finish: 'champion',
    city: 'Orange County',
    rankingPosition: 12,
  },
};

// What a careless read would carry along: the page must show none of it.
const STORED = { ...CARD, ownerEmail: 'owner@example.test' } as PublicSeasonCard;

let card: PublicSeasonCard | null = STORED;
let session: string | null = null;
let open = true;

vi.mock('@game/server/data/seasonCard/readPublicSeasonCard', () => ({
  readPublicSeasonCard: async () => card,
}));
vi.mock('@game/server/session/readSessionUserId', () => ({
  readSessionUserId: async () => session,
}));
vi.mock('@/lib/gameAvailability', () => ({ isGameOpen: async () => open }));
vi.mock('@game/server/actions/seasonCard/deleteSeasonCard', () => ({
  deleteSeasonCard: vi.fn(),
}));
vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: '__variable_barlow' }),
  Oswald: () => ({ variable: '__variable_oswald' }),
}));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const props = () => ({ params: Promise.resolve({ cardId: ID }) });
const html = async () => renderToStaticMarkup(await SeasonCardRoute(props()));

beforeEach(() => {
  card = STORED;
  session = null;
  open = true;
});

describe("a season card's preview tags", () => {
  it('describe the card for a link preview and keep the page out of search', async () => {
    const alt = 'Card da temporada 2026 de mestre_do_blitz: Campeão';

    expect(await generateMetadata(props())).toEqual({
      title: 'mestre_do_blitz · Temporada 2026 · Redzone Boss',
      description: 'Campeão, campanha 12-4-1. Um card de Redzone Boss.',
      alternates: { canonical: `/card/${ID}` },
      robots: { index: false, follow: false },
      openGraph: {
        type: 'website',
        locale: 'pt_BR',
        siteName: 'Redzone Boss',
        url: `https://redzoneboss.com/card/${ID}`,
        title: 'mestre_do_blitz · Temporada 2026 · Redzone Boss',
        description: 'Campeão, campanha 12-4-1. Um card de Redzone Boss.',
        images: [
          { url: `/card/${ID}/image/square`, width: 1080, height: 1080, type: 'image/png', alt },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: 'mestre_do_blitz · Temporada 2026 · Redzone Boss',
        description: 'Campeão, campanha 12-4-1. Um card de Redzone Boss.',
        images: [`/card/${ID}/image/square`],
      },
    });
  });

  it('answer not-found for a card that is gone', async () => {
    card = null;

    await expect(generateMetadata(props())).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe("a season card's page for a visitor", () => {
  it('shows the card, its line and the invitation to play', async () => {
    const page = await html();

    expect(page).toContain(`src="/card/${ID}/image/square"`);
    expect(page).toContain('alt="Card da temporada 2026 de mestre_do_blitz: Campeão"');
    expect(page).toContain('mestre_do_blitz fechou a temporada 2026: Campeão, 12-4-1');
    expect(page).toContain(
      'href="/play?utm_source=card&amp;utm_medium=share&amp;utm_campaign=season-2026"'
    );
    expect(page).toContain('Jogar');
    expect(page).toContain('Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times.');
    expect(page).toContain('href="/privacy"');
  });

  it('sends "Jogar" to the home while the game is closed, with the same tags', async () => {
    open = false;

    expect(await html()).toContain(
      'href="/?utm_source=card&amp;utm_medium=share&amp;utm_campaign=season-2026"'
    );
  });

  it("never shows the owner's account id or an email", async () => {
    const page = await html();

    expect(page).not.toContain(OWNER);
    expect(page).not.toContain('@example.test');
  });

  it('answers not-found for a card that is gone', async () => {
    card = null;

    await expect(html()).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe("a season card's page for its owner", () => {
  const ownerParts = ['Você entrou como mestre_do_blitz', 'SÓ VOCÊ VÊ ISTO', 'Apagar card'];

  it('shows who is signed in and the controls only the owner sees', async () => {
    session = OWNER;

    const page = await html();

    for (const part of ownerParts) {
      expect(page).toContain(part);
    }
  });

  it.each([
    ['another coach', '7a1c2b3a-0000-4000-8000-0000000000dd'],
    ['a visitor', null],
  ])('shows %s none of them', async (_label, account) => {
    session = account;

    const page = await html();

    for (const part of ownerParts) {
      expect(page).not.toContain(part);
    }
  });
});
