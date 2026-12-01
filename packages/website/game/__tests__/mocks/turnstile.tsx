import { useEffect } from 'react';
import { vi } from 'vitest';

interface TurnstileProps {
  siteKey: string;
  options?: Record<string, unknown>;
  onSuccess?: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
}

// Stands in for Cloudflare's widget, an iframe jsdom cannot run; a test solves it through `turnstile`.
export const turnstile = {
  rendered: vi.fn<(props: TurnstileProps) => void>(),
  mounted: vi.fn<() => void>(),
  get props(): TurnstileProps | null {
    return this.rendered.mock.lastCall?.[0] ?? null;
  },
};

export function Turnstile(props: TurnstileProps) {
  turnstile.rendered(props);
  useEffect(() => {
    turnstile.mounted();
  }, []);
  return <div data-testid="turnstile" />;
}

export function forgetTurnstile(): void {
  turnstile.rendered.mockClear();
  turnstile.mounted.mockClear();
}
