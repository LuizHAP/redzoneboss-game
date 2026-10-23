'use client';

import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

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
import { setNewPassword } from '@game/lib/passwordReset/passwordReset';
import { gamePaths } from '@game/navigation/gamePaths';
import { loadPage } from '@game/navigation/loadPage';

export const EXPIRED_LINK_TEXT =
  'This link has expired or was opened in another browser. Ask for a new one.';

/** Opened from the reset email, which signs the player in: they choose the new password here. */
export function ResetPasswordScreen() {
  const { user, isLoading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSaving(true);
    const result = await setNewPassword(password);
    setSaving(false);
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    loadPage(gamePaths.entry);
  };

  if (isLoading) {
    return (
      <div className="main-container">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Opening your link" />
      </div>
    );
  }

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">Choose a New Password</CardTitle>
          <CardDescription>You will sign in with it from now on</CardDescription>
        </CardHeader>
        {user === null ? (
          <CardContent className="space-y-4">
            <Alert variant="destructive">
              <AlertDescription>{EXPIRED_LINK_TEXT}</AlertDescription>
            </Alert>
            <Link href={gamePaths.forgotPassword} className="text-primary hover:underline">
              Send a new link
            </Link>
          </CardContent>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)}>
            <CardContent className="space-y-4">
              {error !== null && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="password" className="text-muted-foreground">
                  New Password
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
                  Confirm Password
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
                {saving ? 'Saving...' : 'Save Password'}
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
