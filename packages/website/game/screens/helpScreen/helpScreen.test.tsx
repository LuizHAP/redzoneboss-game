import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HelpScreen } from './helpScreen';

vi.mock('@game/server/actions/me/replayGuidedGame', () => ({ replayGuidedGame: vi.fn() }));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/components/onboarding/quickStartGuide', () => ({
  QuickStartGuide: () => <div data-testid="quick-start-guide" />,
}));

describe('the Help screen', () => {
  it('keeps its title and back link and puts the guided game card before the Quick Start Guide', () => {
    render(<HelpScreen />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Help & Quick Start Guide');
    expect(screen.getByRole('link', { name: /Back to Dashboard/ })).toHaveAttribute(
      'href',
      '/play/dashboard'
    );
    const card = screen.getByRole('heading', { name: 'Primeira partida guiada' });
    const guide = screen.getByTestId('quick-start-guide');
    expect(card.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
