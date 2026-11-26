// @vitest-environment jsdom
import { prerender } from 'react-dom/static';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HighlightsSection } from './highlightsSection';

import { forgetLatestReleases } from '@game/server/data/releases/getLatestReleases';

vi.mock('next/server', () => ({ connection: () => Promise.resolve() }));

// The body the release step writes for a deploy that adds a marked spec
// (recordReleaseHighlights.test.ts in @endzone/tools asserts the same text).
const BODY = `## Deploy

- Version: v1.5.0
- Deployed: 2026-11-25T14:03:00Z
- Commit: [abc](https://github.com/endzone-manager/endzone-simulator/commit/abc)
- Address: https://redzone-xxxx.vercel.app
- Compare: [v1.4.0...v1.5.0](https://github.com/endzone-manager/endzone-simulator/compare/v1.4.0...v1.5.0)

## Changes

- #2 feat: Leaders

## For players

- League leaders

## Home highlights

- Líderes da liga abrem o jogador — Clique em um nome no ranking da liga.
`;

const fetchMock = vi.fn();

beforeEach(() => {
  forgetLatestReleases();
  vi.stubEnv('GITHUB_RELEASES_TOKEN', 'token');
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify([{ tag_name: 'v1.5.0', draft: false, body: BODY }]), {
      status: 200,
    })
  );
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the home after a deploy', () => {
  it('shows the highlight the release step wrote, with its version and date', async () => {
    const { prelude } = await prerender(<HighlightsSection />);
    document.body.innerHTML = await new Response(prelude).text();

    const section = document.querySelector('section#novidades') as HTMLElement;
    expect(section.querySelector('h3')?.textContent).toBe('Líderes da liga abrem o jogador');
    expect(section.querySelector('p')?.textContent).toBe('Clique em um nome no ranking da liga.');
    expect(section.textContent).toContain('v1.5.0');
    expect(section.textContent).toContain('25 nov 2026');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
