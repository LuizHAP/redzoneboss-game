import type { HubWeekRecap } from '@endzone/shared/types/hub';
import type { PlayoffRound } from '@endzone/shared/types/season';

import { RecapHighlights } from './components/recapHighlights/recapHighlights';
import { RecapTeamLine } from './components/recapTeamLine/recapTeamLine';
import type { WeekRecapProps } from './types';

import { LeagueGameRow } from '@game/components/hq/aroundTheLeague/components/leagueGameRow/leagueGameRow';
import { Button } from '@game/components/ui/button/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@game/components/ui/dialog/dialog';

const ROUND_TITLES: Record<PlayoffRound, string> = {
  wild_card: 'Wild Card final',
  divisional: 'Divisional final',
  conference: 'Conference final',
  super_bowl: 'Super Bowl final',
};

function recapTitle({ week, playoffRound }: Pick<HubWeekRecap, 'week' | 'playoffRound'>) {
  return playoffRound === null ? `Week ${week} final` : ROUND_TITLES[playoffRound];
}

export function WeekRecap({ recap, teamId, open, onContinue }: WeekRecapProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onContinue()}>
      <DialogContent className="flex max-h-[90dvh] max-w-2xl flex-col gap-0 p-0">
        <DialogHeader className="space-y-3 p-6 pb-4">
          <DialogTitle className="font-display text-3xl uppercase tracking-wide">
            {recapTitle(recap)}
          </DialogTitle>
          <DialogDescription>Your result and every other score of the week.</DialogDescription>
          <RecapTeamLine recap={recap} teamId={teamId} />
        </DialogHeader>
        {recap.highlights.length > 0 && <RecapHighlights highlights={recap.highlights} />}
        {recap.games.length > 0 && (
          <ul
            aria-label="Around the league"
            className="grid min-h-0 overflow-y-auto border-t sm:grid-cols-2 sm:[&>li:nth-child(odd)]:border-r"
          >
            {recap.games.map((game) => (
              <LeagueGameRow key={game.id} game={game} isOwnGame={false} />
            ))}
          </ul>
        )}
        <DialogFooter className="border-t p-4">
          <Button
            className="w-full font-display uppercase tracking-wide sm:w-auto"
            onClick={onContinue}
          >
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
