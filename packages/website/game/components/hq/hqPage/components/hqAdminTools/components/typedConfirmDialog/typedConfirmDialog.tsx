import { useRef, useState } from 'react';

import type { TypedConfirmDialogProps } from './types';

import { Alert } from '@game/components/ui/alert/alert';
import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';
import { Input } from '@game/components/ui/input/input';
import { Label } from '@game/components/ui/label/label';
import { cn } from '@game/lib/utils';

const FALLBACK_MESSAGE = 'Something went wrong. Try again.';

function ItemList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: 'bad' | 'good';
}) {
  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        tone === 'bad' ? 'border-red-500/60 bg-red-500/5' : 'bg-muted/40'
      )}
    >
      <p
        className={cn(
          'mb-1.5 text-xs font-bold uppercase tracking-wider',
          tone === 'bad' ? 'text-red-500' : 'text-green-600 dark:text-green-400'
        )}
      >
        {title}
      </p>
      <ul className="list-disc space-y-0.5 pl-5 text-sm">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function TypedConfirmDialog({
  tool,
  username,
  open,
  onOpenChange,
  run,
  onDone,
}: TypedConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const ready = username !== '' && typed.trim() === username;

  const confirm = async () => {
    if (!ready || running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    const result = await run();
    if (result.ok) {
      onDone();
      return;
    }
    running.current = false;
    setBusy(false);
    setError(result.message ?? FALLBACK_MESSAGE);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] max-w-[480px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl uppercase">{tool.dialog.title}</DialogTitle>
          <DialogDescription>{tool.dialog.description}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <ItemList title="Deleted for good" items={tool.dialog.deleted} tone="bad" />
          <ItemList title="Stays" items={tool.dialog.kept} tone="good" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="admin-tool-confirm">Type your username to confirm</Label>
          <Input
            id="admin-tool-confirm"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={username}
            autoComplete="off"
            disabled={busy}
            className={cn('h-11 text-base', ready && 'border-green-500')}
          />
        </div>
        {error !== null && <Alert variant="destructive">{error}</Alert>}
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            className="min-h-11"
            disabled={!ready || busy}
            onClick={() => {
              void confirm();
            }}
          >
            {busy ? 'Deleting...' : tool.dialog.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
