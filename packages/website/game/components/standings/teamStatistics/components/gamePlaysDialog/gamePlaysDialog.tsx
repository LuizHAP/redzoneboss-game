import type { GamePlaysDialogProps } from './types';
import { teamGameScore } from '../../teamGameResult';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@game/components/ui/dialog/dialog';
import { cn } from '@game/lib/utils';

export function GamePlaysDialog({
  team,
  game,
  open,
  onOpenChange,
  plays,
  isLoading,
  trigger,
}: GamePlaysDialogProps) {
  const score = teamGameScore(game);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[80vh] max-w-4xl overflow-y-auto"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display uppercase">
            <TeamMark team={team} size="xs" className="h-6 w-6" />
            Week {game.week} {game.isHomeGame ? 'vs' : '@'} {game.opponentName}
            {score !== null && <span className="font-normal tabular-nums">({score})</span>}
          </DialogTitle>
        </DialogHeader>
        {isLoading || plays === null ? (
          <div className="flex justify-center py-8">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : plays.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No plays recorded for this game</p>
        ) : (
          <ol className="overflow-hidden rounded-lg border">
            {plays.map((play) => (
              <li
                key={play.id}
                className={cn(
                  'border-t px-4 py-2.5 first:border-t-0',
                  play.isScoring && 'bg-amber-500/10'
                )}
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-3">
                    <span className="font-display font-semibold tabular-nums">
                      Q{play.quarter} {play.time}
                    </span>
                    <span className="text-muted-foreground">
                      {play.down && play.distance
                        ? `${play.down} & ${play.distance} @ ${play.yardLine}`
                        : play.description.split(' ').slice(0, 3).join(' ')}
                    </span>
                  </span>
                  {play.yardsGained !== null && play.yardsGained !== 0 && (
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        play.yardsGained > 0
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      )}
                    >
                      {play.yardsGained > 0 ? '+' : ''}
                      {play.yardsGained} yards
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{play.description}</p>
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
