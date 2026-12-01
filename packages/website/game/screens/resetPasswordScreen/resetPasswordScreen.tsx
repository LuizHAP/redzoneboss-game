'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { AuthErrorAlert } from '@game/components/auth/authErrorAlert/authErrorAlert';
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
import { authErrorText } from '@game/lib/authErrors/authErrorText';
import type { AuthErrorView } from '@game/lib/authErrors/types';
import { setNewPassword } from '@game/lib/passwordReset/passwordReset';
import { gamePaths } from '@game/navigation/gamePaths';
import { loadPage } from '@game/navigation/loadPage';

/** Opened from the reset email, which signs the player in: they choose the new password here. */
export function ResetPasswordScreen() {
  const { user, isLoading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<AuthErrorView | null>(null);
  const { resetPassword, errors } = getAccountCopy();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError({ code: 'local_validation', text: errors.local.passwordTooShort });
      return;
    }
    if (password !== confirmPassword) {
      setError({ code: 'local_validation', text: errors.local.passwordsDiffer });
      return;
    }
    setSaving(true);
    const result = await setNewPassword(password).catch((thrown: unknown) => ({ error: thrown }));
    setSaving(false);
    if (result.error !== null) {
      setError(authErrorText(result.error));
      return;
    }
    loadPage(gamePaths.entry);
  };

  if (isLoading) {
    return (
      <div className="main-container">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label={resetPassword.opening} />
      </div>
    );
  }

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">{resetPassword.title}</CardTitle>
          <CardDescription>{resetPassword.description}</CardDescription>
        </CardHeader>
        {user === null ? (
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertDescription>{resetPassword.expiredLink}</AlertDescription>
            </Alert>
            <Link href={gamePaths.forgotPassword} className="text-primary hover:underline">
              {resetPassword.newLink}
            </Link>
          </CardContent>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)}>
            <CardContent className="space-y-4">
              <AuthErrorAlert screen="reset_password" error={error} />
              <div className="space-y-2">
                <Label htmlFor="password" className="text-muted-foreground">
                  {resetPassword.newPasswordLabel}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={saving}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-muted-foreground">
                  {resetPassword.confirmLabel}
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={saving}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" variant="gradient" className="w-full" disabled={saving}>
                {saving ? resetPassword.submitting : resetPassword.submit}
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
