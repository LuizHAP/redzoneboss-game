import Link from 'next/link';

import type { PlayersLeaveDialogProps } from './types';

import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';
import { formatMoney } from '@game/lib/market/formatMoney';
import { gamePaths } from '@game/navigation/gamePaths';

export function PlayersLeaveDialog({
  open,
  leaving,
  year,
  onCancel,
  onConfirm,
}: PlayersLeaveDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()}>
      <DialogContent className="max-w-lg gap-0 p-0" data-testid="players-leave-dialog">
        <div className="p-4">
          <DialogTitle className="font-display text-2xl font-bold uppercase leading-tight">
            {leaving.length} {leaving.length === 1 ? 'player' : 'players'} will leave
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-sm">
            Their contracts end and you did not renew them. When you start the {year} season they go
            to free agency and leave your roster and depth chart. You can still offer them a
            contract there, at the market price.
          </DialogDescription>
        </div>
        <ul className="max-h-72 overflow-y-auto border-t">
          {leaving.map((player) => (
            <li
              key={player.playerId}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-2.5 first:border-t-0"
            >
              <span className="font-display text-base font-semibold uppercase">{player.name}</span>
              <span className="text-[13px] text-muted-foreground">
                {player.position} · {player.overall} · age {player.age}
              </span>
              <span className="ml-auto text-[13px] tabular-nums">
                {formatMoney(player.salary)} now
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2 border-t p-4">
          <Button asChild variant="outline" className="min-h-11">
            <Link href={gamePaths.renewals}>Back to renewals</Link>
          </Button>
          <Button className="min-h-11 font-bold" onClick={onConfirm}>
            Start the {year} season
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
