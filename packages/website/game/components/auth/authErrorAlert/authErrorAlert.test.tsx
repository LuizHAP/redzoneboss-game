import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthErrorAlert } from './authErrorAlert';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const WRONG = { code: 'invalid_credentials', text: 'E-mail ou senha incorretos.' };
const LIMITED = {
  code: 'over_request_rate_limit',
  text: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',
};

beforeEach(() => {
  trackEvent.mockClear();
});

describe('AuthErrorAlert', () => {
  it('shows the text in a destructive alert and records it once', () => {
    const { rerender } = render(<AuthErrorAlert screen="login" error={WRONG} />);
    rerender(<AuthErrorAlert screen="login" error={{ ...WRONG }} />);

    expect(screen.getByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    expect(trackEvent.mock.calls).toEqual([
      ['auth_error_shown', { screen: 'login', code: 'invalid_credentials' }],
    ]);
  });

  it('records again when another error takes its place', () => {
    const { rerender } = render(<AuthErrorAlert screen="signup" error={WRONG} />);
    rerender(<AuthErrorAlert screen="signup" error={LIMITED} />);

    expect(trackEvent.mock.calls).toEqual([
      ['auth_error_shown', { screen: 'signup', code: 'invalid_credentials' }],
      ['auth_error_shown', { screen: 'signup', code: 'over_request_rate_limit' }],
    ]);
  });

  it('renders and records nothing without an error', () => {
    render(<AuthErrorAlert screen="login" error={null} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
