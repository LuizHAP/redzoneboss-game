import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import RankingLayout from './layout';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';

vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: 'barlow' }),
  Oswald: () => ({ variable: 'oswald' }),
}));
vi.mock('@game/components/rankingHeader/rankingHeader', () => ({ RankingHeader: () => null }));
vi.mock('@/components/gameLeagueIdentity/gameLeagueIdentity', () => ({
  GameLeagueIdentity: () => null,
}));
vi.mock('@/components/postHogProvider/postHogProvider', () => ({
  PostHogPageView: () => null,
  PostHogProvider: () => null,
}));
vi.mock('@/components/accountOriginCapture/accountOriginCapture', () => ({
  AccountOriginCapture: () => null,
}));

function elementsOf(node: ReactNode): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (node === null || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as ReactElement<{ children?: ReactNode }>;
  return [element, ...elementsOf(element.props.children)];
}

describe('the public ranking layout', () => {
  it("keeps the first visit's origin of a visitor who lands on the ranking", () => {
    const tree = elementsOf(RankingLayout({ children: null }));

    expect(tree.filter((element) => element.type === AccountOriginCapture)).toHaveLength(1);
  });
});
