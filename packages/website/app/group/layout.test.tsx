import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import GroupLayout from './layout';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';
import { PostHogProvider } from '@/components/postHogProvider/postHogProvider';

vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: 'barlow' }),
  Oswald: () => ({ variable: 'oswald' }),
}));
vi.mock('@/components/postHogProvider/postHogProvider', () => ({
  PostHogPageView: () => null,
  PostHogProvider: () => null,
}));
vi.mock('@/components/accountOriginCapture/accountOriginCapture', () => ({
  AccountOriginCapture: () => null,
}));

type Parent = ReactElement<{ children?: ReactNode }>;

function elementsOf(node: ReactNode): Parent[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (node === null || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as Parent;
  return [element, ...elementsOf(element.props.children)];
}

describe('the group invite layout', () => {
  const page = <p>the invite</p>;
  const tree = elementsOf(GroupLayout({ children: page }));

  it("keeps the first visit's origin of a visitor who lands on an invite", () => {
    expect(tree.filter((element) => element.type === AccountOriginCapture)).toHaveLength(1);
  });

  it('measures the page inside PostHog', () => {
    const provider = tree.find((element) => element.type === PostHogProvider);

    expect(provider).toBeDefined();
    expect(elementsOf(provider!.props.children)).toContain(page);
  });
});
