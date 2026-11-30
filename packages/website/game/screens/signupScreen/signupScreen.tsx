'use client';

/**
 * Signup Page Route
 *
 * Provides user registration via email and password.
 */

import { Loader2, CheckCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, useCallback, useEffect, type FormEvent } from 'react';

import { signUpErrorText } from './signUpErrorText';
import type { SignupScreenProps } from './types';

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

export function SignupScreen({ providers = [] }: SignupScreenProps) {
  const { signUp, isLoading, error, clearError, isConfigured, user } = useAuth();
  const asked = useSearchParams().get('returnUrl');
  const returnUrl = isGameReturnUrl(asked) ? asked : undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (user) {
      loadPage(returnUrl ?? gamePaths.entry);
    }
  }, [user, returnUrl]);

  const handleSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setLocalError(null);
      setSuccessMessage(null);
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
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match');
        return;
      }

      const { error: signUpError } = await signUp(email, password, returnUrl);

      if (!signUpError) {
        setSuccessMessage(
          'Account created successfully! Please check your email to verify your account.'
        );
        // Clear form
        setEmail('');
        setPassword('');
        setConfirmPassword('');
      }
    },
    [email, password, confirmPassword, signUp, clearError, returnUrl]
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
          <CardTitle className="text-2xl text-primary">Create Account</CardTitle>
          <CardDescription>Join Redzone Boss and start your franchise</CardDescription>
        </CardHeader>
        <form
          onSubmit={(e) => {
            handleSubmit(e).catch((err) =>
              setLocalError(err instanceof Error ? err.message : 'Sign-up failed')
            );
          }}
        >
          <CardContent className="space-y-4">
            {(error || localError != null) && (
              <Alert variant="destructive">
                <AlertDescription>
                  {localError ?? (error ? signUpErrorText(error.message) : null)}
                </AlertDescription>
              </Alert>
            )}
            <OAuthButtons
              returnUrl={returnUrl ?? null}
              providers={providers}
              disabled={isLoading}
            />
            {successMessage != null && (
              <Alert variant="success">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>{successMessage}</AlertDescription>
              </Alert>
            )}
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
                data-testid="signup-email"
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
                placeholder="At least 6 characters"
                autoComplete="new-password"
                disabled={isLoading}
                data-testid="signup-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-muted-foreground">
                Confirm Password
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                autoComplete="new-password"
                disabled={isLoading}
                data-testid="signup-confirm-password"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              variant="gradient"
              className="w-full"
              disabled={isLoading}
              data-testid="signup-submit"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Already have an account?{' '}
              <Link
                href={returnUrl === undefined ? gamePaths.login : loginWithReturnUrl(returnUrl)}
                className="text-primary hover:underline font-medium"
                data-testid="login-link"
              >
                Sign in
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
