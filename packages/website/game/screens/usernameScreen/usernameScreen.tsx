'use client';

import { Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';

import type { UsernameScreenProps } from './types';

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
import { gamePaths } from '@game/navigation/gamePaths';
import { loadPage } from '@game/navigation/loadPage';
import { chooseUsername } from '@game/server/actions/me/chooseUsername';

export function UsernameScreen({ username: suggested, returnUrl }: UsernameScreenProps) {
  const [username, setUsername] = useState(suggested);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    const result = await chooseUsername({ username: username.trim() });
    if (result.ok) {
      loadPage(returnUrl ?? gamePaths.entry);
      return;
    }
    setError(result.message ?? "Couldn't save your username. Please try again.");
    setSaving(false);
  };

  return (
    <div className="main-container">
      <Card className="w-full max-w-md glass">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-primary">Choose your username</CardTitle>
          <CardDescription>
            This is how other coaches see you. You can change it later in your profile.
          </CardDescription>
        </CardHeader>
        <form
          onSubmit={(event) => {
            void save(event);
          }}
        >
          <CardContent className="space-y-4">
            {error !== null && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-muted-foreground">
                Username
              </Label>
              <Input
                id="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                maxLength={20}
                disabled={saving}
                data-testid="username-input"
              />
              <p className="text-xs text-muted-foreground">
                3 to 20 letters, numbers or underscores.
              </p>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" variant="gradient" className="w-full" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Continue'
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
