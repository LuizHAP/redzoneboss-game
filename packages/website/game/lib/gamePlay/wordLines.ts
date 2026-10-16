import type { PathSegment } from '@endzone/shared/types/playPath';

import { decisiveKickLine } from './decisiveKickLine';
import type { TeamSide, WordPart } from './replayTypes';
import { scoreParts } from './scoreParts';
import type { FieldHighlight } from './types';

const RETURNS: Record<string, string> = {
  'PICK SIX': 'INT RETURN',
  'FUMBLE RETURN TD': 'FUMBLE RETURN',
  'KICK RETURN TD': 'KICK RETURN',
  'PUNT RETURN TD': 'PUNT RETURN',
};

/** "24-YD PASS", "18-YD RUN", "92-YD KICK RETURN": the scoring play, from its path and its line. */
function scoringPlay({ kind, label, path, snap }: FieldHighlight): string | null {
  const segments = path?.segments ?? [];
  if (kind === 'return_touchdown') {
    const name = RETURNS[label] ?? 'RETURN';
    const run = segments.findLast((s) => s.kind === 'ground' && s.team === 'defense');
    return run ? `${Math.round(run.from - Math.max(0, run.to))}-YD ${name}` : name;
  }
  const first = segments[0];
  if (!first) return null;
  // The path starts behind the line, at the drop or the handoff; the yards count from the line
  const line = snap?.lineOfScrimmage ?? first.from;
  return `${Math.round(100 - line)}-YD ${first.kind === 'air' ? 'PASS' : 'RUN'}`;
}

/** A yard line in the offense's frame as the field reads it, "PIT 41": its side, then the number. */
function spotParts(yard: number, offense: TeamSide, defense: TeamSide): WordPart[] {
  const at = Math.min(99, Math.max(1, Math.round(yard)));
  if (at === 50) return ['MIDFIELD'];
  return at < 50 ? [{ team: offense }, ` ${at}`] : [{ team: defense }, ` ${100 - at}`];
}

const joined = (groups: (WordPart[] | null)[]): WordPart[] =>
  groups
    .filter((group): group is WordPart[] => group !== null)
    .flatMap((group, index) => (index === 0 ? group : [' · ', ...group]));

/**
 * The line under a big word, as the design writes it: "ATL · 24-YD PASS · ATL 21–17 CHI" under a
 * touchdown, "NYJ · RETURN TO PIT 41" under a pick, "CHI +2 · ATL 14–12 CHI" under a safety,
 * "ATL 7 – 3 CHI" at the quarter's end.
 */
export function wordLineOf(highlight: FieldHighlight): WordPart[] | undefined {
  const madeBy: TeamSide = highlight.teamIsHome ? 'home' : 'away';
  const offense: TeamSide = highlight.offenseIsHome ? 'home' : 'away';
  const defense: TeamSide = offense === 'home' ? 'away' : 'home';
  const { score } = highlight;
  const segments: PathSegment[] = highlight.path?.segments ?? [];
  const kick = segments.find(({ kind }) => kind === 'kick');

  switch (highlight.kind) {
    case 'touchdown':
    case 'return_touchdown': {
      const play = scoringPlay(highlight);
      if (play === null && !score) return undefined;
      return joined([
        [{ team: madeBy }],
        play !== null ? [play] : null,
        score ? scoreParts(score, madeBy) : null,
      ]);
    }
    case 'interception': {
      const end = segments.at(-1);
      return end
        ? joined([[{ team: madeBy }], ['RETURN TO ', ...spotParts(end.to, offense, defense)]])
        : undefined;
    }
    case 'fumble':
      return ['BALL IS LOOSE'];
    case 'safety':
      return joined([[{ team: madeBy }, ' +2'], score ? scoreParts(score, madeBy) : null]);
    case 'end_of_quarter':
      return score ? scoreParts(score, 'away', ' – ') : undefined;
    case 'field_goal':
    case 'missed_field_goal':
      return highlight.decisive && kick && score
        ? decisiveKickLine(highlight, kick, score)
        : undefined;
    default:
      return undefined;
  }
}
