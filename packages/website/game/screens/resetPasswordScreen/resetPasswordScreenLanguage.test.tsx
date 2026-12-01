import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ResetPasswordScreen } from './resetPasswordScreen';

import { textsOutsideCopy } from '@game/__tests__/utils/textsOutsideCopy';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/navigation/loadPage', () => ({ loadPage: vi.fn() }));
const setNewPassword = vi.fn();
vi.mock('@game/lib/passwordReset/passwordReset', () => ({
  setNewPassword: (...args: unknown[]) => setNewPassword(...args),
}));

const auth = { user: { id: 'user-1' } as { id: string } | null, isLoading: false };
vi.mock('@game/lib/auth', () => ({ useAuth: () => auth }));

beforeEach(() => {
  auth.user = { id: 'user-1' };
  auth.isLoading = false;
  setNewPassword.mockReset().mockResolvedValue({ error: null });
});

async function save(password: string, confirm: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nova senha'), password);
  await user.type(screen.getByLabelText('Confirmar senha'), confirm);
  await user.click(screen.getByRole('button'));
  await screen.findByRole('alert');
}

describe('the new-password screen speaks only Portuguese', () => {
  it('while opening the link', () => {
    auth.isLoading = true;
    const { container } = render(<ResetPasswordScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('when the link expired', () => {
    auth.user = null;
    const { container } = render(<ResetPasswordScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('in the form', () => {
    const { container } = render(<ResetPasswordScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('while saving', async () => {
    setNewPassword.mockReturnValue(new Promise(() => {}));
    const { container } = render(<ResetPasswordScreen />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nova senha'), 'secret123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'secret123');
    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeDisabled();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['a short password', '123', '123'],
    ['two different passwords', 'secret123', 'secret124'],
  ])('with %s', async (_, password, confirm) => {
    const { container } = render(<ResetPasswordScreen />);
    await save(password, confirm);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['same_password', 'New password should be different from the old password.'],
    ['session_expired', 'Session expired'],
    ['brand_new_code', 'Something Supabase never said before'],
  ])('when Supabase answers %s', async (code, message) => {
    setNewPassword.mockResolvedValue({ error: { code, message } });
    const { container } = render(<ResetPasswordScreen />);
    await save('secret123', 'secret123');

    expect(textsOutsideCopy(container)).toEqual([]);
  });
});
