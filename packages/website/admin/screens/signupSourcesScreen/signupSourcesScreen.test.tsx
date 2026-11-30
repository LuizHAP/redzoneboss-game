import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SignupSourcesScreen } from './signupSourcesScreen';

import type { SignupSourceRow } from '@admin/lib/prospects/types';

function row(over: Partial<SignupSourceRow> = {}): SignupSourceRow {
  return {
    source: 'x',
    signups: 2,
    lastAt: '2026-11-25T12:00:00.000Z',
    prospectHandle: null,
    prospectName: null,
    prospectChannel: null,
    ...over,
  };
}

function cells(source: string): string[] {
  const line = screen.getByText(source).closest('tr')!;
  return within(line)
    .getAllByRole('cell')
    .map((cell) => cell.textContent ?? '');
}

describe('the sign-ups by link screen', () => {
  it('shows the name and the channel for a prospect off X', () => {
    render(
      <SignupSourcesScreen
        rows={[
          row({
            source: 'reddit-r-football-gm',
            prospectHandle: 'reddit-r-football-gm',
            prospectName: 'r/Football GM',
            prospectChannel: 'reddit',
          }),
        ]}
      />
    );

    expect(cells('reddit-r-football-gm')[1]).toBe('r/Football GM · Reddit');
  });

  it('keeps @handle for an X prospect', () => {
    render(
      <SignupSourcesScreen
        rows={[
          row({
            source: 'marcus-rovere',
            prospectHandle: 'marcus',
            prospectName: 'Marcus',
            prospectChannel: 'x',
          }),
        ]}
      />
    );

    expect(cells('marcus-rovere')[1]).toBe('@marcus');
  });

  it('shows a dash when the source has no prospect', () => {
    render(<SignupSourcesScreen rows={[row()]} />);

    expect(cells('x')[1]).toBe('—');
  });

  it('shows 0 and a dash for a prospect with no sign-up', () => {
    render(
      <SignupSourcesScreen
        rows={[
          row({
            source: 'forum-a',
            signups: 0,
            lastAt: null,
            prospectHandle: 'forum-a',
            prospectName: 'Fórum A',
            prospectChannel: 'forum',
          }),
        ]}
      />
    );

    const [, , count, last] = cells('forum-a');
    expect(count).toBe('0');
    expect(last).toBe('—');
  });

  it('says so when there is nothing to list', () => {
    render(<SignupSourcesScreen rows={[]} />);

    expect(screen.getByText(/Nenhum cadastro veio por link/)).toBeVisible();
  });
});
