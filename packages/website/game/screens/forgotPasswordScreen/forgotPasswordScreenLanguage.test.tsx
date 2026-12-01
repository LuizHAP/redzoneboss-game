import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ForgotPasswordScreen } from './forgotPasswordScreen';

import { textsOutsideCopy } from '@game/__tests__/utils/textsOutsideCopy';

vi.mock('@marsidev/react-turnstile', () => import('@game/__tests__/mocks/turnstile'));
const captchaEnv = vi.hoisted(() => ({ turnstileSiteKey: undefined as string | undefined }));
vi.mock('@game/lib/env', async (original) => ({
  env: Object.assign(captchaEnv, (await original<typeof import('@game/lib/env')>()).env, {
    turnstileSiteKey: undefined,
  }),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
const requestPasswordReset = vi.fn();
vi.mock('@game/lib/passwordReset/passwordReset', () => ({
  requestPasswordReset: (...args: unknown[]) => requestPasswordReset(...args),
}));

beforeEach(() => {
  captchaEnv.turnstileSiteKey = undefined;
  requestPasswordReset.mockReset().mockResolvedValue({ error: null });
});

async function send(email: string) {
  const user = userEvent.setup();
  if (email !== '') await user.type(screen.getByLabelText('E-mail'), email);
  await user.click(screen.getByRole('button'));
  await screen.findByRole('alert');
}

describe('the forgot-password screen speaks only Portuguese', () => {
  it('in the form', () => {
    const { container } = render(<ForgotPasswordScreen />);

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('while sending', async () => {
    requestPasswordReset.mockReturnValue(new Promise(() => {}));
    const { container } = render(<ForgotPasswordScreen />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('E-mail'), 'coach@example.com');
    await user.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeDisabled();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('after the link was sent', async () => {
    const { container } = render(<ForgotPasswordScreen />);
    await send('coach@example.com');

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with no email', async () => {
    const { container } = render(<ForgotPasswordScreen />);
    await send('');

    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it('with CAPTCHA on and the check not done', async () => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    const { container } = render(<ForgotPasswordScreen />);
    await send('coach@example.com');

    expect(screen.getByTestId('turnstile')).toBeInTheDocument();
    expect(textsOutsideCopy(container)).toEqual([]);
  });

  it.each([
    ['over_email_send_rate_limit', 'Email rate limit exceeded'],
    ['brand_new_code', 'Something Supabase never said before'],
  ])('when Supabase answers %s', async (code, message) => {
    requestPasswordReset.mockResolvedValue({ error: { code, message } });
    const { container } = render(<ForgotPasswordScreen />);
    await send('coach@example.com');

    expect(textsOutsideCopy(container)).toEqual([]);
  });
});
