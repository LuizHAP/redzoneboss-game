import type { PlayCaptionProps } from '../../types';

import { inkOn } from '@game/lib/teamColor/inkOn';

/** The play on the field under it: the offense's chip and the play as the server wrote it. */
export function PlayCaption({ caption, homeTeam, awayTeam }: PlayCaptionProps) {
  if (caption === null) return <p className="min-w-[200px] flex-1" />;
  const team = caption.offense === 'home' ? homeTeam : awayTeam;
  const ink = inkOn(team.primaryColor);

  return (
    <>
      <span
        data-testid="caption-chip"
        className="rounded border px-[7px] py-0.5 font-display text-xs tracking-[0.1em]"
        style={{ backgroundColor: team.primaryColor, borderColor: team.secondaryColor, color: ink }}
      >
        {team.abbreviation}
      </span>
      <p
        data-testid="caption-text"
        aria-live="polite"
        className="min-w-[200px] flex-1 text-[15px] font-medium text-broadcast-ink [text-wrap:pretty]"
      >
        {caption.description}
      </p>
    </>
  );
}
