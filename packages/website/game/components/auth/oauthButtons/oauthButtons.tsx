'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import { ProviderMark } from './components/providerMark/providerMark';
import type { OAuthButtonsProps } from './types';

import { AuthErrorAlert } from '@game/components/auth/authErrorAlert/authErrorAlert';
import { Button } from '@game/components/ui/button/button';
import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import { authErrorText } from '@game/lib/authErrors/authErrorText';
import type { AuthErrorView } from '@game/lib/authErrors/types';
import { signInWithProvider } from '@game/lib/oauth/signInWithProvider';
import type { OAuthProvider } from '@game/lib/oauth/types';

export function OAuthButtons({
  returnUrl,
  providers,
  screen,
  disabled = false,
}: OAuthButtonsProps) {
  const [leaving, setLeaving] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<AuthErrorView | null>(null);
  const copy = getAccountCopy().providers;

  if (providers.length === 0) return null;

  const start = async (provider: OAuthProvider) => {
    setError(null);
    setLeaving(provider);
    const result = await signInWithProvider(provider, returnUrl);
    // On success the browser is already on its way to the provider's page.
    if (result.error !== null) {
      setError(authErrorText(result.error));
      setLeaving(null);
    }
  };

  return (
    <div className="space-y-3">
      <AuthErrorAlert screen={screen} error={error} />
      {providers.map((provider) => (
        <Button
          key={provider}
          type="button"
          variant="outline"
          className="w-full gap-2"
          disabled={disabled || leaving !== null}
          onClick={() => {
            void start(provider);
          }}
          data-testid={`oauth-${provider}`}
        >
          {leaving === provider ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <ProviderMark provider={provider} />
          )}
          {copy[provider]}
        </Button>
      ))}
      <div className="flex items-center gap-3 text-xs uppercase text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {copy.divider}
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
