'use client';

import { useEffect } from 'react';

import type { AuthErrorAlertProps } from './types';

import { Alert, AlertDescription } from '@game/components/ui/alert/alert';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function AuthErrorAlert({ screen, error }: AuthErrorAlertProps) {
  const code = error?.code ?? null;
  const text = error?.text ?? null;

  useEffect(() => {
    if (code !== null) trackEvent('auth_error_shown', { screen, code });
  }, [screen, code, text]);

  if (error === null) return null;
  return (
    <Alert variant="destructive">
      <AlertDescription>{error.text}</AlertDescription>
    </Alert>
  );
}
