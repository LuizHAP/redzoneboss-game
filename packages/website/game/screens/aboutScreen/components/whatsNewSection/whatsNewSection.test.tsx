import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WhatsNewSection } from './whatsNewSection';

const releases = [
  {
    version: '1.5.0',
    deployedAt: '2026-11-25T23:59:59Z',
    items: ['League leaders', '<b>bold</b>'],
  },
  { version: '1.4.1', deployedAt: '2026-11-20T10:00:00Z', items: ['Fixes and improvements'] },
];

describe('WhatsNewSection', () => {
  it('shows each version, its date and its items', () => {
    render(<WhatsNewSection releases={releases} />);

    const first = screen.getByRole('listitem', { name: '1.5.0' });
    expect(within(first).getByText('Nov 25, 2026')).toBeInTheDocument();
    expect(within(first).getByText('League leaders')).toBeInTheDocument();
    const second = screen.getByRole('listitem', { name: '1.4.1' });
    expect(within(second).getByText('Fixes and improvements')).toBeInTheDocument();
  });

  it('marks only the newest release with a Latest chip', () => {
    render(<WhatsNewSection releases={releases} />);

    const first = screen.getByRole('listitem', { name: '1.5.0' });
    const second = screen.getByRole('listitem', { name: '1.4.1' });
    expect(within(first).getByText('Latest')).toBeInTheDocument();
    expect(within(second).queryByText('Latest')).not.toBeInTheDocument();
  });

  it('is the anchor of the account menu link', () => {
    const { container } = render(<WhatsNewSection releases={releases} />);

    expect(container.querySelector('#whats-new')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "What's new" })).toBeInTheDocument();
  });

  it('keeps markup in an item as text', () => {
    const { container } = render(<WhatsNewSection releases={releases} />);

    expect(screen.getByText('<b>bold</b>')).toBeInTheDocument();
    expect(container.querySelector('b')).toBeNull();
  });
});
