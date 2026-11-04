import type { PlayCaptionProps } from '../../types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';

/** The play on the field under it: the offense's chip and the play as the server wrote it. */
export function PlayCaption({ caption, homeTeam, awayTeam }: PlayCaptionProps) {
  if (caption === null) return <p className="min-w-[200px] flex-1" />;
  const team = caption.offense === 'home' ? homeTeam : awayTeam;

  return (
    <>
      <span data-testid="caption-chip" className="inline-flex">
        <TeamLabel team={team} textClassName="font-display text-xs tracking-[0.1em]" />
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
