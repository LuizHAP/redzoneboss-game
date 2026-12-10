import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import RootLayout from './layout';

import { MvdIdCapture } from '@/components/mvdIdCapture/mvdIdCapture';

vi.mock('next/font/google', () => ({ Geist: () => ({ className: 'geist', variable: 'v' }) }));
vi.mock('next-themes', () => ({ ThemeProvider: () => null }));
vi.mock('@/components/mvdIdCapture/mvdIdCapture', () => ({ MvdIdCapture: () => null }));

function elementsOf(node: ReactNode): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (node === null || typeof node !== 'object' || !('props' in node)) return [];
  const element = node as ReactElement<{ children?: ReactNode }>;
  return [element, ...elementsOf(element.props.children)];
}

describe('the root layout', () => {
  it('keeps the mamãe virei dev id from every area of the app', () => {
    const tree = elementsOf(RootLayout({ children: null }));

    expect(tree.filter((element) => element.type === MvdIdCapture)).toHaveLength(1);
  });
});
