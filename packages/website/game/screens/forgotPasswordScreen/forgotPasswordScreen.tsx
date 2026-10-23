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
import { requestPasswordReset } from '@game/lib/passwordReset/passwordReset';
import { gamePaths } from '@game/navigation/gamePaths';

// The same words whether or not the email has an account, so the form tells nobody who plays.
export const RESET_SENT_TEXT =
  'If an account uses that email, a link to choose a new password is on its way. Open it in this browser.';

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    setSending(true);
    const result = await requestPasswordReset(email);
    setSending(false);
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    setSent(true);
  };

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">Forgot Password</CardTitle>
          <CardDescription>We will email you a link to choose a new one</CardDescription>
        </CardHeader>
        <form onSubmit={(e) => void handleSubmit(e)}>
          <CardContent className="space-y-4">
            {error !== null && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {sent ? (
              <Alert variant="success">
                <AlertDescription>{RESET_SENT_TEXT}</AlertDescription>
              </Alert>
            ) : (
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
                  disabled={sending}
                />
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            {!sent && (
              <Button type="submit" variant="gradient" className="w-full" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Link'
                )}
              </Button>
            )}
            <Link
              href={gamePaths.login}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Back to Sign In
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
