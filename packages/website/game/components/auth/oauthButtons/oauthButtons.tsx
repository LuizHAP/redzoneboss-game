'use client';

import { Loader2 } from 'lucide-react';
import { useState } from 'react';

import { ProviderMark } from './components/providerMark/providerMark';
import type { OAuthButtonsProps } from './types';

import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import { signInWithProvider } from '@game/lib/oauth/signInWithProvider';
import type { OAuthProvider } from '@game/lib/oauth/types';

const NAMES: Record<OAuthProvider, string> = {
  google: 'Google',
  apple: 'Apple',
  discord: 'Discord',
};

export function OAuthButtons({ returnUrl, providers, disabled = false }: OAuthButtonsProps) {
  const [leaving, setLeaving] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (providers.length === 0) return null;

  const start = async (provider: OAuthProvider) => {
    setError(null);
    setLeaving(provider);
    const result = await signInWithProvider(provider, returnUrl);
    // On success the browser is already on its way to the provider's page.
    if (result.error !== null) {
      setError(result.error);
      setLeaving(null);
    }
  };

  return (
    <div className="space-y-3">
      {error !== null && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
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
          Continue with {NAMES[provider]}
        </Button>
      ))}
      <div className="flex items-center gap-3 text-xs uppercase text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
