import { DriveSummary } from './components/driveSummary/driveSummary';
import { PlayByPlayList } from './components/playByPlayList/playByPlayList';
import { TeamStatsSummary } from './components/teamStatsSummary/teamStatsSummary';
import type { BroadcastPanelsProps } from './types';

import { currentDrive, lastPlayClock } from '@game/lib/gamePlay/currentDrive';

/** The game's story under the field: the play-by-play on one side, the drive and the totals on the other. */
export function BroadcastPanels({
  plays,
  gameState,
  homeTeam,
  awayTeam,
  caption,
  homeTeamStats,
  awayTeamStats,
}: BroadcastPanelsProps) {
  const possession = gameState?.possession ?? null;
  const quarter = gameState?.clock.quarter ?? 1;
  const live = { quarter, secondsLeft: gameState?.clock.timeRemaining ?? 900 };
  // After Sim to End the game's clock reads 0:00 while the log stops where the browser left it
  const now = (gameState?.phase === 'game_over' ? lastPlayClock(plays) : null) ?? live;
  const drive = currentDrive(plays, possession?.teamId ?? null, now);

  return (
    <div
      data-testid="broadcast-panels"
      className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))] items-start gap-4"
    >
      <PlayByPlayList
        plays={plays}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        quarter={quarter}
        caption={caption}
      />
      <div className="flex flex-col gap-4">
        <DriveSummary
          team={possession ? (possession.isHome ? homeTeam : awayTeam) : null}
          drive={drive}
        />
        <TeamStatsSummary
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          homeStats={homeTeamStats}
          awayStats={awayTeamStats}
        />
      </div>
    </div>
  );
}
