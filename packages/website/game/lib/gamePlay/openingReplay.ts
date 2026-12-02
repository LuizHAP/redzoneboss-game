import { followUpReplayOf } from './fieldHighlights';
import type { ServedKickoff } from './openingKickoff';
import type { FieldHighlight } from './types';

/** The opening kickoff on the field, as any other kickoff: run back, a touchback or a score. */
export function openingReplayOf(kickoff: ServedKickoff['kickoff']): FieldHighlight[] {
  const replay = followUpReplayOf(
    {
      playType: 'kickoff',
      result: kickoff.isReturnTouchdown
        ? 'return_touchdown'
        : kickoff.isTouchback
          ? 'touchback'
          : 'kickoff',
      description: kickoff.description,
      team: kickoff.kickingTeam,
      points: kickoff.isReturnTouchdown ? 6 : 0,
      ...(kickoff.isReturnTouchdown ? { scoringTeam: kickoff.receivingTeam } : {}),
      highlight: kickoff.highlight ?? null,
      path: kickoff.path ?? null,
      sketch: kickoff.sketch ?? null,
    },
    1,
    undefined
  );
  return replay ? [replay] : [];
}
