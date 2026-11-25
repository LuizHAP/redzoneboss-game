import type { SceneWord, TeamSide } from './replayTypes';
import type { FieldHighlight } from './types';
import { wordLineOf } from './wordLines';

export type BigWord = Pick<SceneWord, 'text' | 'tone' | 'team' | 'line'>;

/**
 * The word a big moment puts across the field, in the color of the team that made it: a touchdown,
 * an interception, a safety, a field goal that decides the game; a fumble in amber, the ball loose;
 * the end of a quarter in neutral.
 */
export function bigWordOf(highlight: FieldHighlight): BigWord | null {
  const word = wordOf(highlight);
  const line = word ? wordLineOf(highlight) : undefined;
  return word && line ? { ...word, line } : word;
}

function wasBlocked(highlight: FieldHighlight): boolean {
  return (highlight.path?.segments ?? []).some((segment) => segment.blocked === true);
}

function wordOf(highlight: FieldHighlight): BigWord | null {
  const madeBy: TeamSide = highlight.teamIsHome ? 'home' : 'away';
  const decisive = highlight.decisive !== undefined;
  switch (highlight.kind) {
    case 'touchdown':
    case 'return_touchdown':
      return { text: 'TOUCHDOWN', tone: 'team', team: madeBy };
    case 'interception':
      return { text: 'INTERCEPTED', tone: 'team', team: madeBy };
    case 'turnover_on_downs':
      return {
        text: 'TURNOVER ON DOWNS',
        tone: 'team',
        team: highlight.offenseIsHome ? 'away' : 'home',
      };
    case 'safety':
      return { text: 'SAFETY', tone: 'team', team: madeBy };
    case 'fumble':
      return { text: 'FUMBLE', tone: 'amber', team: null };
    case 'field_goal':
      return decisive ? { text: "IT'S GOOD", tone: 'team', team: madeBy } : null;
    case 'missed_field_goal':
      if (!decisive) return null;
      return {
        text: wasBlocked(highlight) ? 'BLOCKED' : 'NO GOOD',
        tone: 'neutral',
        team: null,
      };
    case 'end_of_quarter':
    case 'final':
      return { text: highlight.label, tone: 'neutral', team: null };
    default:
      return null;
  }
}
