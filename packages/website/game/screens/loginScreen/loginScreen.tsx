'use client';

/**
 * Login Page Route
 *
 * Provides user authentication via email and password sign-in.
 */

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useCallback, useEffect, type FormEvent } from 'react';

import { oauthErrorText } from './oauthErrorText';
import type { LoginScreenProps } from './types';

import { OAuthButtons } from '@game/components/auth/oauthButtons/oauthButtons';
import { Alert, AlertDescription } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@game/components/ui/card/card';
import { Input } from '@game/components/ui/input/input';
import { Label } from '@game/components/ui/label/label';
import { useAuth } from '@game/lib/auth';
import { gamePaths, isGameReturnUrl, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { loadPage } from '@game/navigation/loadPage';
import { recordSignIn } from '@game/server/actions/me/recordSignIn';

export function LoginScreen({ providers = [] }: LoginScreenProps) {
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl');
  const oauthError = oauthErrorText(searchParams.get('oauthError'));
  const { signIn, isLoading, error, clearError, isConfigured, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Determine the redirect URL after successful login
  const getRedirectUrl = useCallback(() => {
    // Only allow redirects inside the game, never off-site
    if (isGameReturnUrl(returnUrl)) {
      return returnUrl;
    }
    return gamePaths.entry;
  }, [returnUrl]);

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      loadPage(getRedirectUrl());
    }
  }, [user, getRedirectUrl]);

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setLocalError(null);
      clearError();

      // Validate inputs
      if (!email.trim()) {
        setLocalError('Email is required');
        return;
      }
      if (!password) {
        setLocalError('Password is required');
        return;
      }

      const { error: signInError } = await signIn(email, password);

      if (!signInError) {
        await recordSignIn();
        loadPage(getRedirectUrl());
      }
    },
    [email, password, signIn, clearError, getRedirectUrl]
  );

  if (user) {
    return null;
  }

  if (!isConfigured) {
    return (
      <div className="main-container">
        <Card className="w-full max-w-md glass">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-primary">Authentication Unavailable</CardTitle>
            <CardDescription>
              Supabase is not configured. Please set up your environment variables.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Link href={gamePaths.site}>
              <Button variant="gradient">Return Home</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">Welcome Back</CardTitle>
          <CardDescription>Sign in to your Redzone Boss account</CardDescription>
        </CardHeader>
        <form
          onSubmit={(e) => {
            handleSubmit(e).catch((err) =>
              setLocalError(err instanceof Error ? err.message : 'Sign-in failed')
            );
          }}
        >
          <CardContent className="space-y-4">
            {(error || localError != null || oauthError != null) && (
              <Alert variant="destructive">
                <AlertDescription>{localError ?? error?.message ?? oauthError}</AlertDescription>
              </Alert>
            )}
            <OAuthButtons returnUrl={returnUrl} providers={providers} disabled={isLoading} />
            <div className="space-y-2">
              <Label htmlFor="email" className="text-muted-foreground">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={isLoading}
                data-testid="login-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-muted-foreground">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={isLoading}
                data-testid="login-password"
              />
              <Link
                href={gamePaths.forgotPassword}
                className="block text-right text-sm text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              variant="gradient"
              className="w-full"
              disabled={isLoading}
              data-testid="login-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Don't have an account?{' '}
              <Link
                href={
                  isGameReturnUrl(returnUrl)
                    ? loginWithReturnUrl(returnUrl, gamePaths.signup)
                    : gamePaths.signup
                }
                className="text-primary hover:underline font-medium"
                data-testid="signup-link"
              >
                Sign up
              </Link>
            </p>
            <Link
              href={gamePaths.site}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to Home
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
