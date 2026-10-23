import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ForgotPasswordScreen, RESET_SENT_TEXT } from './forgotPasswordScreen';

const requestPasswordReset = vi.fn();
vi.mock('@game/lib/passwordReset/passwordReset', () => ({
  requestPasswordReset: (email: string) => requestPasswordReset(email),
}));

beforeEach(() => {
  requestPasswordReset.mockReset().mockResolvedValue({ error: null });
});

describe('the forgot password screen', () => {
  it('sends the link and says so the same way for any email', async () => {
    render(<ForgotPasswordScreen />);

    await userEvent.type(screen.getByLabelText('Email'), 'coach@example.test');
    await userEvent.click(screen.getByRole('button', { name: 'Send Link' }));

    expect(requestPasswordReset).toHaveBeenCalledWith('coach@example.test');
    expect(await screen.findByText(RESET_SENT_TEXT)).toBeInTheDocument();
    expect(RESET_SENT_TEXT).toMatch(/^If an account uses that email/);
  });

  it('asks for the email before sending anything', async () => {
    render(<ForgotPasswordScreen />);

    await userEvent.click(screen.getByRole('button', { name: 'Send Link' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Email is required');
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });
});
