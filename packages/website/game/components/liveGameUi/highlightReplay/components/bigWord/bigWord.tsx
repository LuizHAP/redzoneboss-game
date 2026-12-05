import { TeamLine } from '../teamLine/teamLine';
import type { TeamOf } from '../teamLine/types';

import type { ReplaySize } from '@game/lib/gamePlay/replayGeometry';
import { clamp01, easeOut } from '@game/lib/gamePlay/replayTimeline';
import type { SceneWord, WordPart } from '@game/lib/gamePlay/replayTypes';
import type { TeamInfo } from '@game/lib/gamePlay/types';
import { inkOn } from '@game/lib/teamColor/inkOn';

export interface BigWordProps {
  word: SceneWord;
  time: number;
  size: ReplaySize;
  scale: number;
  team: TeamInfo | null;
  teamOf: TeamOf;
  line: WordPart[] | null;
}

const AMBER = '#fbbf24';
const NEAR_BLACK = '#0f0505';

function colorsOf(word: SceneWord, team: TeamInfo | null) {
  if (word.tone === 'amber') return { band: AMBER, edge: NEAR_BLACK, ink: NEAR_BLACK };
  if (word.tone === 'neutral' || !team) {
    return { band: 'rgba(15,5,5,0.9)', edge: AMBER, ink: '#ffffff' };
  }
  return { band: team.primaryColor, edge: team.secondaryColor, ink: inkOn(team.primaryColor) };
}

/**
 * A big moment's word across the field: the band opens in 180 ms from its team's side, the word
 * slides 30 px in over 240 ms from 80 ms later, slanted, and all of it goes out in its last 200 ms.
 */
export function BigWord({ word, time, size, scale, team, teamOf, line }: BigWordProps) {
  if (time < word.start || time >= word.end) return null;

  const since = time - word.start;
  const opening = easeOut(clamp01(since / 180));
  const writing = easeOut(clamp01((since - 80) / 240));
  const phone = scale < 1;
  const fontSize = Math.round(Math.min(size.height * 0.34, size.width * 0.115, 88) * word.size);
  const lineSize = phone ? 11 : 14;
  const height = Math.round(fontSize * 1.12 + lineSize * 1.5 + (phone ? 14 : 22));
  const edge = `${phone ? 3 : 4}px solid`;
  const slide = (word.origin === 'right' ? 1 : -1) * (1 - writing) * 30;
  const colors = colorsOf(word, team);

  return (
    <div
      data-testid="big-word"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-lg"
      style={{ opacity: clamp01((word.end - time) / 200) }}
    >
      <div
        data-testid="big-word-band"
        className="absolute inset-x-0 top-1/2 box-border shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
        style={{
          height,
          marginTop: -height / 2,
          backgroundColor: colors.band,
          borderTop: `${edge} ${colors.edge}`,
          borderBottom: `${edge} ${colors.edge}`,
          transform: `scaleX(${opening.toFixed(3)})`,
          transformOrigin: word.origin,
        }}
      />
      <div
        data-testid="big-word-text"
        className="relative flex flex-col items-center"
        style={{ opacity: writing, transform: `translateX(${slide.toFixed(1)}px)` }}
      >
        <div
          className="whitespace-nowrap font-display font-bold leading-none tracking-[0.03em]"
          style={{ fontSize, color: colors.ink, transform: 'skewX(-8deg)' }}
        >
          {word.text}
        </div>
        {line !== null && line.length > 0 ? (
          <div
            data-testid="big-word-line"
            className="whitespace-nowrap font-semibold uppercase tracking-[0.12em]"
            style={{ fontSize: lineSize, color: colors.ink, marginTop: phone ? 4 : 6 }}
          >
            <TeamLine parts={line} teamOf={teamOf} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
