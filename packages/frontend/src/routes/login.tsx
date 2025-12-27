/**
 * Login Page Route
 *
 * Provides user authentication via email and password sign-in.
 */

import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, useCallback, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const Route = createFileRoute('/login')({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { signIn, isLoading, error, clearError, isConfigured, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  // Redirect if already authenticated
  if (user) {
    navigate({ to: '/' });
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
        navigate({ to: '/' });
      }
    },
    [email, password, signIn, navigate, clearError]
  );

  if (!isConfigured) {
    return (
      <div className="main-container">
        <Card className="w-full max-w-md bg-card/80 backdrop-blur">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-primary">Authentication Unavailable</CardTitle>
            <CardDescription>
              Supabase is not configured. Please set up your environment variables.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Link to="/" className="nav-link">
              Return Home
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="main-container">
      <Card className="w-full max-w-md bg-card/80 backdrop-blur">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to your Endzone Simulator account
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {(error || localError) && (
              <div className="error" role="alert">
                {localError || error?.message}
              </div>
            )}
            <div className="space-y-2">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-muted-foreground"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                disabled={isLoading}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                data-testid="login-email"
              />
            </div>
            <div className="space-y-2">
              <label
                htmlFor="password"
                className="block text-sm font-medium text-muted-foreground"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                disabled={isLoading}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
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
                <span className="flex items-center gap-2">
                  <span className="spinner h-4 w-4" />
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              Don't have an account?{' '}
              <Link
                to="/signup"
                className="text-primary hover:underline"
                data-testid="signup-link"
              >
                Sign up
              </Link>
            </p>
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
              Back to Home
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
