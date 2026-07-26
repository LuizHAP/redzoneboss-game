/**
 * Login Page Route
 *
 * Provides user authentication via email and password sign-in.
 */

import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { useState, useCallback, type FormEvent } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { useAuth } from '@/lib/auth';

export interface LoginSearch {
  returnUrl?: string;
}

export const Route = createFileRoute('/login')({
  component: LoginPage,
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    return typeof search.returnUrl === 'string' ? { returnUrl: search.returnUrl } : {};
  },
});

function LoginPage() {
  const navigate = useNavigate();
  const { returnUrl } = Route.useSearch();
  const { signIn, isLoading, error, clearError, isConfigured, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Determine the redirect URL after successful login
  const getRedirectUrl = useCallback(() => {
    // Only allow internal redirects (starting with /)
    if (returnUrl && returnUrl.startsWith('/')) {
      return returnUrl;
    }
    return '/';
  }, [returnUrl]);

  // Redirect if already authenticated
  if (user) {
    void navigate({ to: getRedirectUrl() });
    return null;
  }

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
        void navigate({ to: getRedirectUrl() });
      }
    },
    [email, password, signIn, navigate, clearError, getRedirectUrl]
  );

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
            <Link to="/">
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
            {(error || localError) && (
              <Alert variant="destructive">
                <AlertDescription>{localError || error?.message}</AlertDescription>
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
                to="/signup"
                className="text-primary hover:underline font-medium"
                data-testid="signup-link"
              >
                Sign up
              </Link>
            </p>
            <Link
              to="/"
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
