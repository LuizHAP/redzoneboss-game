import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';
import { createSeasonCard } from '@game/server/actions/seasonCard/createSeasonCard';

import { USERNAME_NOT_CHOSEN } from '@/lib/seasonCard/seasonCardRefusals';

const FAILED = 'The card was not created.';

export function CreateCardAction() {
  const [creating, setCreating] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [needsUsername, setNeedsUsername] = useState(false);

  async function create() {
    if (creating) return;
    setCreating(true);
    setFailure(null);
    setNeedsUsername(false);
    try {
      const result = await createSeasonCard();
      if (!result.ok) {
        setFailure(result.message ?? FAILED);
        setNeedsUsername(result.code === USERNAME_NOT_CHOSEN);
      }
    } catch {
      setFailure(FAILED);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-muted-foreground">
        The card shows your username and is public to anyone with its link.
      </p>
      <Button
        size="lg"
        className="h-12 w-full font-display text-base font-bold uppercase tracking-widest"
        onClick={() => void create()}
        disabled={creating}
      >
        {creating ? 'Creating card...' : 'Create card'}
      </Button>
      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      )}
      {needsUsername && (
        <Link href={gamePaths.username} className="text-sm font-semibold underline">
          Choose your username
        </Link>
      )}
    </div>
  );
}
