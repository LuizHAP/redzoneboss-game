import { Star } from 'lucide-react';

import type { PlayerHeaderProps } from './types';

import { OvrChip } from '@game/components/roster/ovrChip/ovrChip';
import {
  ratingTier,
  statusDescription,
} from '@game/components/roster/playerDetailsModal/playerActionOptions';
import { PlayerStatusChip } from '@game/components/roster/playerStatusChip/playerStatusChip';
import { DialogDescription, DialogTitle } from '@game/components/ui/dialog/dialog';

export function PlayerHeader({ player }: PlayerHeaderProps) {
  return (
    <div className="flex items-center gap-4 border-b px-5 pb-4 pt-5 pr-12">
      <span className="font-display text-4xl font-bold leading-none text-muted-foreground">
        {player.number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <DialogTitle className="font-display text-[26px] font-bold uppercase leading-tight">
          {`${player.firstName} ${player.lastName}`}
        </DialogTitle>
        <DialogDescription asChild>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            <span>{player.position}</span>
            <PlayerStatusChip status={player.status} />
            {player.isStarter && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                Starter
              </span>
            )}
            <span className="basis-full">{statusDescription(player.status)}</span>
          </div>
        </DialogDescription>
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <OvrChip rating={player.overallRating} size="lg" />
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {ratingTier(player.overallRating)}
        </span>
      </div>
    </div>
  );
}
