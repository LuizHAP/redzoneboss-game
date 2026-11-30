import { Loader2 } from 'lucide-react';

import type { PlayerActionsProps } from './types';

import { Button } from '@game/components/ui/button/button';

export function PlayerActions({ actions, busy, onAction }: PlayerActionsProps) {
  if (actions.length === 0) return null;
  return (
    <div className="flex flex-col gap-2.5 border-t px-5 pb-5 pt-3.5">
      <h3 className="font-display text-[13px] font-semibold uppercase tracking-wider">
        Player Actions
      </h3>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.action}
            variant={action.variant}
            onClick={() => onAction(action.action)}
            disabled={busy}
            title={action.description}
            className="gap-2"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <action.icon className="h-4 w-4" />
            )}
            {action.label}
          </Button>
        ))}
      </div>
      {actions.map((action) =>
        action.hint !== undefined ? (
          <p key={action.action} className="text-xs text-muted-foreground">
            {action.hint}
          </p>
        ) : null
      )}
    </div>
  );
}
