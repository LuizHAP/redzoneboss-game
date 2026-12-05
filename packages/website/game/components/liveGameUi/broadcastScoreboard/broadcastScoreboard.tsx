import { LevelNotice } from './components/levelNotice/levelNotice';
import { LevelStrip } from './components/levelStrip/levelStrip';
import { ScoreboardClock } from './components/scoreboardClock/scoreboardClock';
import { ScoreboardTeam } from './components/scoreboardTeam/scoreboardTeam';
import type { BroadcastScoreboardProps } from './types';

/** The broadcast's scoreboard bar: the away team on the left, the home team on the right. */
export function BroadcastScoreboard({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  homeTimeouts,
  awayTimeouts,
  quarter,
  secondsLeft,
  possession,
  down,
  isFinal,
  aggressiveness = null,
  notice = null,
}: BroadcastScoreboardProps) {
  return (
    <div className="flex flex-col gap-2">
      <section
        aria-label="Scoreboard"
        data-testid="broadcast-scoreboard"
        className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch overflow-hidden rounded-lg border border-broadcast-line bg-broadcast-raised"
      >
        <ScoreboardTeam
          team={awayTeam}
          score={awayScore}
          timeouts={awayTimeouts}
          hasBall={possession === 'away'}
          side="left"
          level={aggressiveness?.away}
        />
        <ScoreboardClock
          quarter={quarter}
          secondsLeft={secondsLeft}
          down={down}
          isFinal={isFinal}
        />
        <ScoreboardTeam
          team={homeTeam}
          score={homeScore}
          timeouts={homeTimeouts}
          hasBall={possession === 'home'}
          side="right"
          level={aggressiveness?.home}
        />
      </section>
      {aggressiveness !== null && (
        <LevelStrip levels={aggressiveness} awayTeam={awayTeam} homeTeam={homeTeam} />
      )}
      {notice !== null && (
        <LevelNotice notice={notice} team={notice.team === 'home' ? homeTeam : awayTeam} />
      )}
    </div>
  );
}
