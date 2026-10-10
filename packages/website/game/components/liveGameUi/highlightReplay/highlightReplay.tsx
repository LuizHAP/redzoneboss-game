/**
 * Highlight Replay
 *
 * Replays the last play's highlights over the field, one after the other: a badge with the
 * team and what happened, and the ball running the path of a scrimmage play.
 */

import * as React from 'react';

import { BallPath } from './components/ballPath/ballPath';

import { HIGHLIGHT_REPLAY_MS } from '@game/lib/gamePlay/fieldHighlights';
import { visualYardLine } from '@game/lib/gamePlay/fieldOrientation';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

export interface HighlightReplayProps {
  highlights: FieldHighlight[];
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

export function HighlightReplay({ highlights, homeTeam, awayTeam }: HighlightReplayProps) {
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    setIndex(0);
  }, [highlights]);

  React.useEffect(() => {
    if (index >= highlights.length) return;
    const timer = setTimeout(() => setIndex(index + 1), HIGHLIGHT_REPLAY_MS);
    return () => clearTimeout(timer);
  }, [index, highlights]);

  const highlight = highlights[index];
  if (!highlight) return null;

  const team = highlight.teamIsHome ? homeTeam : awayTeam;
  const color = team?.primaryColor ?? '#ffffff';
  const { path, offenseIsHome, quarter } = highlight;

  return (
    <div
      key={`${index}-${highlight.label}`}
      data-testid="highlight-replay"
      className="pointer-events-none absolute inset-0 z-30"
    >
      {path && (
        <BallPath
          from={visualYardLine(path.startYardLine, offenseIsHome, quarter)}
          to={visualYardLine(path.startYardLine + path.yardsGained, offenseIsHome, quarter)}
          color={color}
        />
      )}
      <div
        role="status"
        aria-live="polite"
        className="absolute left-1/2 top-[22%] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-md px-3 py-1.5 shadow-xl animate-in fade-in zoom-in-75 duration-300"
        style={{ backgroundColor: color }}
      >
        {team && <span className="text-xs font-bold text-white/80">{team.abbreviation}</span>}
        <span className="text-sm font-extrabold tracking-wide text-white sm:text-base">
          {highlight.label}
        </span>
      </div>
    </div>
  );
}
