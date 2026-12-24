import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import DemoLayout from './layout';

import { DemoHeader } from '@game/components/demoHeader/demoHeader';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';
import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';

vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: 'barlow' }),
  Oswald: () => ({ variable: 'oswald' }),
}));
vi.mock('@game/components/demoHeader/demoHeader', () => ({ DemoHeader: () => null }));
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

describe('the demo layout', () => {
  const tree = elementsOf(DemoLayout({ children: null }));
  const has = (type: unknown) => tree.filter((element) => element.type === type);

  it('is the game shell with the origin capture, analytics and the demo header', () => {
    expect(tree[0]?.type).toBe('div');
    expect(tree[0]?.props).toMatchObject({ className: expect.stringContaining('game-shell') });
    expect(has(AccountOriginCapture)).toHaveLength(1);
    expect(has(PostHogProvider)).toHaveLength(1);
    expect(has(PostHogPageView)).toHaveLength(1);
    expect(has(DemoHeader)).toHaveLength(1);
  });

  it('mounts no session, play-session or league-identity provider', () => {
    const names = tree.map((element) =>
      typeof element.type === 'function' ? element.type.name : String(element.type)
    );

    expect(names).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/GameShell|AuthProvider|PlaySessionTracker|GameLeagueIdentity/),
      ])
    );
  });
});
