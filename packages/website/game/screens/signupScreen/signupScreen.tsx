'use client';

import { CheckCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import type { SignupScreenProps } from './types';
import { useSignupForm } from './useSignupForm';

import { AuthErrorAlert } from '@game/components/auth/authErrorAlert/authErrorAlert';
import { AuthUnavailableCard } from '@game/components/auth/authUnavailableCard/authUnavailableCard';
import { CaptchaCheck } from '@game/components/auth/captchaCheck/captchaCheck';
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
import { getAccountCopy } from '@game/lib/accountCopy/getAccountCopy';
import { useAuth } from '@game/lib/auth';
import { gamePaths, isGameReturnUrl, loginWithReturnUrl } from '@game/navigation/gamePaths';
import { loadPage } from '@game/navigation/loadPage';

export function SignupScreen({ providers = [] }: SignupScreenProps) {
  const { isConfigured, user } = useAuth();
  const asked = useSearchParams().get('returnUrl');
  const returnUrl = isGameReturnUrl(asked) ? asked : undefined;
  const form = useSignupForm(returnUrl);
  const { common, signup } = getAccountCopy();

  useEffect(() => {
    if (user) {
      loadPage(returnUrl ?? gamePaths.entry);
    }
  }, [user, returnUrl]);

  if (user) {
    return null;
  }

  if (!isConfigured) {
    return <AuthUnavailableCard />;
  }

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">{signup.title}</CardTitle>
          <CardDescription>{signup.description}</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit}>
          <CardContent className="space-y-4">
            <AuthErrorAlert screen="signup" error={form.error} />
            <OAuthButtons
              returnUrl={returnUrl ?? null}
              providers={providers}
              screen="signup"
              disabled={form.isLoading}
            />
            {form.succeeded && (
              <Alert variant="success">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>{signup.success}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-muted-foreground">
                {common.emailLabel}
              </Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => form.setEmail(e.target.value)}
                placeholder={common.emailPlaceholder}
                autoComplete="email"
                disabled={form.isLoading}
                data-testid="signup-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-muted-foreground">
                {signup.passwordLabel}
              </Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => form.setPassword(e.target.value)}
                placeholder={signup.passwordPlaceholder}
                autoComplete="new-password"
                disabled={form.isLoading}
                data-testid="signup-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-muted-foreground">
                {signup.confirmLabel}
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={form.confirmPassword}
                onChange={(e) => form.setConfirmPassword(e.target.value)}
                placeholder={signup.confirmPlaceholder}
                autoComplete="new-password"
                disabled={form.isLoading}
                data-testid="signup-confirm-password"
              />
            </div>
            <CaptchaCheck captcha={form.captcha} />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              variant="gradient"
              className="w-full"
              disabled={form.isLoading}
              data-testid="signup-submit"
            >
              {form.isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {signup.submitting}
                </>
              ) : (
                signup.submit
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              {signup.haveAccount}{' '}
              <Link
                href={returnUrl === undefined ? gamePaths.login : loginWithReturnUrl(returnUrl)}
                className="text-primary hover:underline font-medium"
                data-testid="login-link"
              >
                {signup.loginLink}
              </Link>
            </p>
            <Link
              href={gamePaths.site}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {common.backHome}
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
