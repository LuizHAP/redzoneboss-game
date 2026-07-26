/**
 * Signup Page Route
 *
 * Provides user registration via email and password.
 */

import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Loader2, CheckCircle } from 'lucide-react';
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

export const Route = createFileRoute('/signup')({
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const { signUp, isLoading, error, clearError, isConfigured, user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Redirect if already authenticated
  if (user) {
    void navigate({ to: '/' });
    return null;
  }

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

      const { error: signUpError } = await signUp(email, password);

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
    [email, password, confirmPassword, signUp, clearError]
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
            {(error || localError) && (
              <Alert variant="destructive">
                <AlertDescription>{localError || error?.message}</AlertDescription>
              </Alert>
            )}
            {successMessage && (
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
                to="/login"
                className="text-primary hover:underline font-medium"
                data-testid="login-link"
              >
                Sign in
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
