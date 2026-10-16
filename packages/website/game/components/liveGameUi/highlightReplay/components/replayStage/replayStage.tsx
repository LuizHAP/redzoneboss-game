import * as React from 'react';

import type { ReplayLayerProps } from '../../types';
import { BigWord } from '../bigWord/bigWord';
import { EndZoneLights } from '../endZoneLights/endZoneLights';
import { ReplayBadge } from '../replayBadge/replayBadge';
import { ReplayBall } from '../replayBall/replayBall';
import { ReplayMarks } from '../replayMarks/replayMarks';
import { ReplayTrail } from '../replayTrail/replayTrail';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { useReplayClock } from '@game/hooks/useReplayClock/useReplayClock';
import { replayMsOf } from '@game/lib/gamePlay/replayLength';
import { replaySceneOf } from '@game/lib/gamePlay/replayScene';
import { REST_OPACITY } from '@game/lib/gamePlay/replayTimeline';
import type { TeamSide } from '@game/lib/gamePlay/replayTypes';
import { stillSceneOf } from '@game/lib/gamePlay/stillScene';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';
import { wordLineText } from '@game/lib/gamePlay/wordLineText';
import { fieldColor } from '@game/lib/teamColor/fieldColor';

export interface ReplayStageProps {
  highlight: FieldHighlight;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  /** The last replay has played out: the field's resting ball stands in for this one */
  resting?: boolean;
}

// 10 px a yard: the size the replay draws at before the field has a layout
const FALLBACK_SIZE = { width: 1200, height: 260 };
const PHONE_WIDTH = 560;
const NEUTRAL = '#0f0505';

/** One highlight replayed over the whole field, end line to end line, then held at rest. */
export function ReplayStage({ highlight, homeTeam, awayTeam, resting = false }: ReplayStageProps) {
  const [ref, size] = useElementSize<HTMLDivElement>(FALLBACK_SIZE);
  const still = usePrefersReducedMotion();
  const length = replayMsOf(highlight);
  const time = useReplayClock(length, still);
  const scene = React.useMemo(
    () => (still ? stillSceneOf(replaySceneOf(highlight)) : replaySceneOf(highlight)),
    [highlight, still]
  );
  const filterId = `replay-shadow-${React.useId().replace(/[^\w-]/g, '')}`;

  const teamOf = (team: TeamSide | null) =>
    team === 'home' ? homeTeam : team === 'away' ? awayTeam : null;
  const colorOf = (team: TeamSide | null) =>
    team === null ? NEUTRAL : (teamOf(team)?.primaryColor ?? '#ffffff');
  const fieldColorOf = (team: TeamSide | null) => {
    const info = teamOf(team);
    return info ? fieldColor(info.primaryColor, info.secondaryColor) : colorOf(team);
  };
  const { badge, word } = scene;
  const badgeTeam = badge ? teamOf(badge.team) : null;
  const abbreviationOf = (team: TeamSide) => teamOf(team)?.abbreviation;
  const badgeText =
    badge === null
      ? null
      : badge.parts
        ? wordLineText(badge.parts, abbreviationOf)
        : badge.withAbbreviation && badgeTeam
          ? `${badgeTeam.abbreviation} ${badge.label}`
          : badge.label;
  const wordShows = word !== null && time >= word.start && time < word.end;
  const wordLine = word?.line ? wordLineText(word.line, abbreviationOf) : null;
  const layer: ReplayLayerProps = {
    scene,
    time,
    size,
    scale: size.width < PHONE_WIDTH ? 0.75 : 1,
    colorOf,
    fieldColorOf,
  };

  return (
    <div
      ref={ref}
      data-testid="highlight-replay"
      className="pointer-events-none absolute inset-0 z-30"
    >
      <span role="status" aria-live="polite" className="sr-only">
        {badgeText ?? word?.text}
      </span>
      <svg
        aria-hidden="true"
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          <filter
            id={filterId}
            filterUnits="userSpaceOnUse"
            x={-size.width * 0.1}
            y={-size.height}
            width={size.width * 1.2}
            height={size.height * 3}
          >
            <feDropShadow
              dx={0}
              dy={1}
              stdDeviation={1.5}
              floodColor="#000000"
              floodOpacity={0.55}
            />
          </filter>
        </defs>
        <EndZoneLights {...layer} />
        <g data-testid="replay-trail" opacity={time >= length ? REST_OPACITY : 1}>
          <ReplayTrail {...layer} filterId={filterId} />
          <ReplayMarks {...layer} />
        </g>
        {!resting && <ReplayBall {...layer} />}
      </svg>
      {badge !== null && badgeText !== null && !wordShows ? (
        <ReplayBadge {...layer} text={badgeText} team={badge.team} />
      ) : null}
      {word ? (
        <BigWord
          word={word}
          time={time}
          size={size}
          scale={layer.scale}
          team={teamOf(word.team)}
          line={wordLine}
        />
      ) : null}
    </div>
  );
}
