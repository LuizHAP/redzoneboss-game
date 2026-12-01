'use client';

import { CheckCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { oauthErrorText } from './oauthErrorText';
import type { LoginScreenProps } from './types';
import { useLinkNote } from './useLinkNote';
import { useLoginForm } from './useLoginForm';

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

export function LoginScreen({ providers = [] }: LoginScreenProps) {
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get('returnUrl');
  // Only allow redirects inside the game, never off-site
  const redirectUrl = isGameReturnUrl(returnUrl) ? returnUrl : gamePaths.entry;
  const oauthError = oauthErrorText(searchParams.get('oauthError'));
  const linkNote = useLinkNote(searchParams);
  const { isConfigured, user } = useAuth();
  const form = useLoginForm(redirectUrl);
  const { common, login } = getAccountCopy();

  useEffect(() => {
    if (user) {
      loadPage(redirectUrl);
    }
  }, [user, redirectUrl]);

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
          <CardTitle className="text-2xl text-primary">{login.title}</CardTitle>
          <CardDescription>{login.description}</CardDescription>
        </CardHeader>
        <form onSubmit={form.handleSubmit}>
          <CardContent className="space-y-4">
            <AuthErrorAlert screen="login" error={form.error ?? oauthError ?? linkNote.error} />
            {linkNote.emailConfirmed && (
              <Alert variant="success">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>{login.emailConfirmed}</AlertDescription>
              </Alert>
            )}
            <OAuthButtons
              returnUrl={returnUrl}
              providers={providers}
              screen="login"
              disabled={form.isLoading}
            />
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
                data-testid="login-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-muted-foreground">
                {login.passwordLabel}
              </Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => form.setPassword(e.target.value)}
                placeholder={login.passwordPlaceholder}
                autoComplete="current-password"
                disabled={form.isLoading}
                data-testid="login-password"
              />
              <Link
                href={gamePaths.forgotPassword}
                className="block text-right text-sm text-primary hover:underline"
              >
                {login.forgotLink}
              </Link>
            </div>
            <CaptchaCheck captcha={form.captcha} />
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button
              type="submit"
              variant="gradient"
              className="w-full"
              disabled={form.isLoading}
              data-testid="login-submit"
            >
              {form.isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {login.submitting}
                </>
              ) : (
                login.submit
              )}
            </Button>
            <p className="text-sm text-muted-foreground text-center">
              {login.noAccount}{' '}
              <Link
                href={
                  isGameReturnUrl(returnUrl)
                    ? loginWithReturnUrl(returnUrl, gamePaths.signup)
                    : gamePaths.signup
                }
                className="text-primary hover:underline font-medium"
                data-testid="signup-link"
              >
                {login.signupLink}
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
