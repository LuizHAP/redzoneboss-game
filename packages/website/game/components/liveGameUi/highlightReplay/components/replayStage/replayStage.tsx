import * as React from 'react';

import type { ReplayLayerProps } from '../../types';
import { BigWord } from '../bigWord/bigWord';
import { EndZoneLights } from '../endZoneLights/endZoneLights';
import { ReplayBadge } from '../replayBadge/replayBadge';
import { ReplayBall } from '../replayBall/replayBall';
import { ReplayMarks } from '../replayMarks/replayMarks';
import { ReplayShadowFilter } from '../replayShadowFilter/replayShadowFilter';
import { ReplayTrail } from '../replayTrail/replayTrail';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { useReplayClock } from '@game/hooks/useReplayClock/useReplayClock';
import { replayColorsOf } from '@game/lib/gamePlay/replayColors';
import { REPLAY_FALLBACK_SIZE, replayScaleOf } from '@game/lib/gamePlay/replayFieldSize';
import { replayMsOf } from '@game/lib/gamePlay/replayLength';
import { replaySceneOf } from '@game/lib/gamePlay/replayScene';
import { REST_OPACITY } from '@game/lib/gamePlay/replayTimeline';
import type { TeamSide } from '@game/lib/gamePlay/replayTypes';
import { stillSceneOf } from '@game/lib/gamePlay/stillScene';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';
import { wordLineText } from '@game/lib/gamePlay/wordLineText';

export interface ReplayStageProps {
  highlight: FieldHighlight;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
  /** The last replay has played out: the field's resting ball stands in for this one */
  resting?: boolean;
}

/** One highlight replayed over the whole field, end line to end line, then held at rest. */
export function ReplayStage({ highlight, homeTeam, awayTeam, resting = false }: ReplayStageProps) {
  const [ref, size] = useElementSize<HTMLDivElement>(REPLAY_FALLBACK_SIZE);
  const still = usePrefersReducedMotion();
  const length = replayMsOf(highlight);
  const time = useReplayClock(length, still);
  const scene = React.useMemo(
    () => (still ? stillSceneOf(replaySceneOf(highlight)) : replaySceneOf(highlight)),
    [highlight, still]
  );
  const filterId = `replay-shadow-${React.useId().replace(/[^\w-]/g, '')}`;

  const { teamOf, colorOf, fieldColorOf } = replayColorsOf(homeTeam, awayTeam);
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
    scale: replayScaleOf(size),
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
        <ReplayShadowFilter id={filterId} size={size} />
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
