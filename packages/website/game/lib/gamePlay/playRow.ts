import type { SimulationEvent } from '@endzone/shared/types/simulation';

import { downLabel } from './downLabel';
import { spotParts } from './fieldSpot';
import type { TeamSide } from './replayTypes';
import type { TeamInfo } from './types';
import { wordLineText } from './wordLineText';

/** One play as the broadcast's play-by-play shows it. */
export interface PlayRow {
  clock: string;
  /** "1ST & 10 · ATL 27"; "KICKOFF", "EXTRA POINT", "2-PT TRY" for the follow-ups */
  situation: string;
  tag: string;
  tone: 'highlight' | 'loss' | 'plain' | 'injury';
  team: TeamSide | null;
  description: string;
}

const MINUS = '−';
const FOLLOW_UPS: Record<string, string> = {
  kickoff: 'KICKOFF',
  extra_point: 'EXTRA POINT',
  two_point_conversion: '2-PT TRY',
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');
const count = (value: unknown) => (typeof value === 'number' ? value : 0);

function yardsTag(yards: number): string {
  return yards > 0 ? `+${yards}` : yards < 0 ? `${MINUS}${-yards}` : '0';
}

/** The short tag at the row's end: the gain, or what the play came to. */
function tagOf(details: Record<string, unknown>, isScoring: boolean): string {
  const playType = text(details.playType);
  const result = text(details.result);
  const yards = count(details.yardsGained);
  if (playType === 'extra_point') return result === 'extra_point_good' ? 'XP' : 'NO GOOD';
  if (playType === 'two_point_conversion') return result === 'two_point_good' ? '2-PT' : 'NO GOOD';
  if (playType === 'kickoff') {
    if (result === 'touchback') return 'TB';
    if (isScoring) return 'TD';
    return `RET ${count(details.returnYards)}`;
  }
  if (isScoring && (result === 'touchdown' || result === 'return_touchdown')) return 'TD';
  if (result === 'safety') return 'SAFETY';
  if (playType === 'field_goal') return result === 'field_goal' ? 'FG' : 'NO GOOD';
  if (playType === 'punt') return 'PUNT';
  if (result === 'interception') return 'INT';
  if (result === 'fumble') return 'FUM';
  if (result === 'incomplete') return 'INC';
  if (playType === 'kneel') return 'KNEEL';
  if (playType === 'spike') return 'SPIKE';
  return yardsTag(yards);
}

/** A play-by-play row from a play of the game's log, the teams' abbreviations where they go. */
export function playRowOf(event: SimulationEvent, homeTeam: TeamInfo, awayTeam: TeamInfo): PlayRow {
  const { details } = event;
  if (details.injury === true) {
    const side = details.side === 'home' || details.side === 'away' ? details.side : null;
    return {
      clock: /\d{1,2}:\d{2}/.exec(event.time)?.[0] ?? event.time,
      situation: '',
      tag: 'INJURY',
      tone: 'injury',
      team: side,
      description: event.description,
    };
  }
  const offenseId = text(details.offenseTeamId);
  const team: TeamSide | null =
    offenseId === homeTeam.id ? 'home' : offenseId === awayTeam.id ? 'away' : null;
  const abbreviation = (side: TeamSide) => (side === 'home' ? homeTeam : awayTeam).abbreviation;
  const isScoring = details.isScoring === true;
  const down = count(details.down);
  const followUp = FOLLOW_UPS[text(details.playType)];

  let situation = followUp ?? '';
  if (followUp === undefined && down > 0 && team !== null) {
    const yardLine = count(details.yardLine);
    const distance = count(details.distance);
    const spot = spotParts(yardLine, team, team === 'home' ? 'away' : 'home');
    situation = `${downLabel(down, distance, yardLine + distance)} · ${wordLineText(spot, abbreviation)}`;
  }
  const tag = tagOf(details, isScoring);
  const loss = details.isSack === true || count(details.yardsGained) < 0;

  return {
    clock: /\d{1,2}:\d{2}/.exec(event.time)?.[0] ?? event.time,
    situation,
    tag,
    tone:
      details.highlight != null ? 'highlight' : loss && tag.startsWith(MINUS) ? 'loss' : 'plain',
    team,
    description: event.description,
  };
}
