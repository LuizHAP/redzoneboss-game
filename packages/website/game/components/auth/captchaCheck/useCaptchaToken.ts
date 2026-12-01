import { useCallback, useState } from 'react';

import type { CaptchaState } from './types';

import { env } from '@game/lib/env';

export function useCaptchaToken(): CaptchaState {
  const siteKey = env.turnstileSiteKey ?? null;
  const [token, setToken] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);
  const onToken = useCallback((value: string) => setToken(value), []);
  const onExpire = useCallback(() => setToken(null), []);
  const reset = useCallback(() => {
    setToken(null);
    setGeneration((current) => current + 1);
  }, []);
  return { required: siteKey !== null, siteKey, token, generation, onToken, onExpire, reset };
}
