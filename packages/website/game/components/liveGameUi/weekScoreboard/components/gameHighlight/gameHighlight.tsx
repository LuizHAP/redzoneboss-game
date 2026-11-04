import type { WeekGame } from '../../types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';

/** The latest highlight of a game being played, under its row of the week's scoreboard. */
export function GameHighlight({ game }: { game: WeekGame }) {
  const highlight = game.lastHighlight;
  if (game.status !== 'in_progress' || !highlight) return null;

  const team = highlight.team === 'home' ? game.homeTeam : game.awayTeam;

  return (
    <div
      data-testid="game-highlight"
      className="flex items-center justify-center gap-1.5 text-[10px] leading-tight text-broadcast-amber"
    >
      <TeamLabel team={team} textClassName="font-bold" />
      <span className="font-semibold tracking-wide">{highlight.label}</span>
      <span className="text-broadcast-muted">
        Q{highlight.quarter} {highlight.time}
      </span>
    </div>
  );
}
