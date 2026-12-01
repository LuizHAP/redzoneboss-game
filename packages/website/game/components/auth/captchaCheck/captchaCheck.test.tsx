import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CaptchaCheck } from './captchaCheck';
import type { CaptchaState } from './types';
import { useCaptchaToken } from './useCaptchaToken';

import { forgetTurnstile, turnstile } from '@game/__tests__/mocks/turnstile';

vi.mock('@marsidev/react-turnstile', () => import('@game/__tests__/mocks/turnstile'));
const captchaEnv = vi.hoisted(() => ({ turnstileSiteKey: undefined as string | undefined }));
vi.mock('@game/lib/env', () => ({ env: captchaEnv }));

const seen = vi.fn<(state: CaptchaState) => void>();
function Probe() {
  const state = useCaptchaToken();
  seen(state);
  return <CaptchaCheck captcha={state} />;
}

function captcha(): CaptchaState {
  return seen.mock.lastCall![0];
}

beforeEach(() => {
  forgetTurnstile();
  seen.mockClear();
  captchaEnv.turnstileSiteKey = undefined;
});

describe('CaptchaCheck', () => {
  it('renders nothing and asks for nothing without a site key', () => {
    const { container } = render(<Probe />);

    expect(container).toBeEmptyDOMElement();
    expect(captcha().required).toBe(false);
    expect(captcha().token).toBeNull();
  });

  it("shows Cloudflare's widget in Portuguese with the site key", () => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    render(<Probe />);

    expect(screen.getByTestId('turnstile')).toBeInTheDocument();
    expect(captcha().required).toBe(true);
    expect(turnstile.props).toMatchObject({
      siteKey: '1x00000000000000000000AA',
      options: { language: 'pt-br', size: 'normal', theme: 'auto' },
    });
  });

  it('keeps the token once solved, drops it on expiry and on error, and mounts a fresh check on reset', () => {
    captchaEnv.turnstileSiteKey = '1x00000000000000000000AA';
    render(<Probe />);

    act(() => turnstile.props?.onSuccess?.('token-1'));
    expect(captcha().token).toBe('token-1');

    act(() => turnstile.props?.onExpire?.());
    expect(captcha().token).toBeNull();

    act(() => turnstile.props?.onSuccess?.('token-2'));
    act(() => turnstile.props?.onError?.());
    expect(captcha().token).toBeNull();

    act(() => turnstile.props?.onSuccess?.('token-3'));
    act(() => captcha().reset());
    expect(captcha().token).toBeNull();
    expect(turnstile.mounted).toHaveBeenCalledTimes(2);
  });
});
