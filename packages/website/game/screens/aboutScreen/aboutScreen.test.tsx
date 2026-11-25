import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AboutScreen } from './aboutScreen';

vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const release = (version: string, items: string[] = ['Fixes and improvements']) => ({
  version,
  deployedAt: '2026-11-25T14:03:00Z',
  items,
});
const six = ['1.6.0', '1.5.0', '1.4.1', '1.4.0', '1.3.0', '1.2.0'].map((version) =>
  release(version)
);

describe('AboutScreen', () => {
  it('shows the five newest of six releases, in the given order', () => {
    render(<AboutScreen releases={six} />);

    const shown = screen.getAllByRole('listitem', { name: /^\d+\.\d+\.\d+$/ });
    expect(shown.map((item) => item.getAttribute('aria-label'))).toEqual([
      '1.6.0',
      '1.5.0',
      '1.4.1',
      '1.4.0',
      '1.3.0',
    ]);
  });

  it('shows what a player reads and nothing from the pull request', () => {
    render(
      <AboutScreen releases={[release('1.5.0', ['League leaders', 'Fixes and improvements'])]} />
    );

    expect(screen.getByText('League leaders')).toBeInTheDocument();
    expect(screen.getByText('Fixes and improvements')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/RED-\d+|#\d+|[0-9a-f]{7}\b/);
  });

  it('shows fewer than five as they are', () => {
    render(<AboutScreen releases={six.slice(0, 2)} />);

    expect(screen.getAllByRole('listitem', { name: /^\d+\.\d+\.\d+$/ })).toHaveLength(2);
  });

  it('shows no section, heading, Version line or error with none', () => {
    render(<AboutScreen releases={[]} />);

    expect(screen.queryByRole('heading', { name: "What's new" })).not.toBeInTheDocument();
    expect(screen.queryByText('Version:')).not.toBeInTheDocument();
    expect(screen.queryByText(/error|unavailable|could not/i)).not.toBeInTheDocument();
  });

  it('reads the Version line from the latest release and never 1.0.0', () => {
    render(<AboutScreen releases={six} />);

    expect(screen.getByText('Version:').nextSibling).toHaveTextContent(/^1\.6\.0$/);
    expect(screen.queryByText('1.0.0')).not.toBeInTheDocument();
  });

  it("puts What's new after Technical Details and before the Back button", () => {
    render(<AboutScreen releases={six} />);

    const technical = screen.getByText('Technical Details');
    const whatsNew = screen.getByRole('heading', { name: "What's new" });
    const back = screen.getAllByRole('link', { name: 'Back to Home' })[1]!;
    expect(
      technical.compareDocumentPosition(whatsNew) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(whatsNew.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the rest of the page', () => {
    render(<AboutScreen releases={[]} />);

    expect(screen.getByText('About the Game')).toBeInTheDocument();
    expect(screen.getByText('Built with:')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Back to Home' })).toHaveLength(2);
  });
});
