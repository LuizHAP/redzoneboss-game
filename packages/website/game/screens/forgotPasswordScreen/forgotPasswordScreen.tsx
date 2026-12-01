'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { AuthErrorAlert } from '@game/components/auth/authErrorAlert/authErrorAlert';
import { CaptchaCheck } from '@game/components/auth/captchaCheck/captchaCheck';
import { useCaptchaToken } from '@game/components/auth/captchaCheck/useCaptchaToken';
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
import { authErrorText } from '@game/lib/authErrors/authErrorText';
import type { AuthErrorView } from '@game/lib/authErrors/types';
import { requestPasswordReset } from '@game/lib/passwordReset/passwordReset';
import { gamePaths } from '@game/navigation/gamePaths';

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<AuthErrorView | null>(null);
  const captcha = useCaptchaToken();
  const { common, forgotPassword, errors } = getAccountCopy();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError({ code: 'local_validation', text: errors.local.emailRequired });
      return;
    }
    if (captcha.required && captcha.token === null) {
      setError({ code: 'local_validation', text: errors.local.captchaIncomplete });
      return;
    }
    setSending(true);
    const result = await requestPasswordReset(email, captcha.token ?? undefined).catch(
      (thrown: unknown) => ({ error: thrown })
    );
    setSending(false);
    captcha.reset();
    if (result.error !== null) {
      setError(authErrorText(result.error));
      return;
    }
    setSent(true);
  };

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">{forgotPassword.title}</CardTitle>
          <CardDescription>{forgotPassword.description}</CardDescription>
        </CardHeader>
        <form onSubmit={(e) => void handleSubmit(e)}>
          <CardContent className="space-y-4">
            <AuthErrorAlert screen="forgot_password" error={error} />
            {sent ? (
              // The same words whether or not the email has an account, so the form tells nobody who plays.
              <Alert variant="success">
                <AlertDescription>{forgotPassword.sent}</AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="email" className="text-muted-foreground">
                  {common.emailLabel}
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={common.emailPlaceholder}
                  autoComplete="email"
                  disabled={sending}
                />
              </div>
            )}
            {!sent && <CaptchaCheck captcha={captcha} />}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            {!sent && (
              <Button type="submit" variant="gradient" className="w-full" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {forgotPassword.submitting}
                  </>
                ) : (
                  forgotPassword.submit
                )}
              </Button>
            )}
            <Link
              href={gamePaths.login}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {forgotPassword.backToLogin}
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
