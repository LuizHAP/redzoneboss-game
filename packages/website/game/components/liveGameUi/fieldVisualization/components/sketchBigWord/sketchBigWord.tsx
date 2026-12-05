import * as React from 'react';

import { KICK_FORMATIONS } from './kickFormations';
import { BigWord } from '../../../highlightReplay/components/bigWord/bigWord';
import { ReplayBadge } from '../../../highlightReplay/components/replayBadge/replayBadge';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { useReplayClock } from '@game/hooks/useReplayClock/useReplayClock';
import { badgeParts } from '@game/lib/gamePlay/badgeParts';
import { replayColorsOf } from '@game/lib/gamePlay/replayColors';
import { REPLAY_FALLBACK_SIZE, replayScaleOf } from '@game/lib/gamePlay/replayFieldSize';
import { replayMsOf } from '@game/lib/gamePlay/replayLength';
import { replaySceneOf } from '@game/lib/gamePlay/replayScene';
import { stillSceneOf } from '@game/lib/gamePlay/stillScene';
import type { FieldHighlight, SimulationSpeed, TeamInfo } from '@game/lib/gamePlay/types';
import { wordLineText } from '@game/lib/gamePlay/wordLineText';

const isKick = (highlight: FieldHighlight) =>
  highlight.sketch !== undefined && KICK_FORMATIONS.includes(highlight.sketch.formation);

export interface SketchBigWordProps {
  highlight: FieldHighlight;
  speed: SimulationSpeed;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

/**
 * A big moment's word over a play drawn with its players, on the ball-only replay's clock; a kick
 * also gets its scene's badge.
 */
export function SketchBigWord({ highlight, speed, homeTeam, awayTeam }: SketchBigWordProps) {
  const [ref, size] = useElementSize<HTMLDivElement>(REPLAY_FALLBACK_SIZE);
  const still = usePrefersReducedMotion();
  const sceneMs = replayMsOf(highlight);
  const length = replayMsOf(highlight, speed);
  // The word's timeline is the scene's; a longer line-up stretches it to the sketch's length
  const time = useReplayClock(length, still) * (sceneMs / length);
  const scene = React.useMemo(() => {
    const built = replaySceneOf(highlight);
    return still ? stillSceneOf(built) : built;
  }, [highlight, still]);
  const { word, badge } = scene;
  const { teamOf, colorOf, fieldColorOf } = replayColorsOf(homeTeam, awayTeam);
  const wordShows = word !== null && time >= word.start && time < word.end;
  const kickBadge = badge !== null && !wordShows && isKick(highlight) ? badgeParts(badge) : null;
  const scale = replayScaleOf(size);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0 z-30">
      {word && (
        <>
          <span role="status" aria-live="polite" className="sr-only">
            {word.text}
          </span>
          <BigWord
            word={word}
            time={time}
            size={size}
            scale={scale}
            team={teamOf(word.team)}
            teamOf={teamOf}
            line={word.line ?? null}
          />
        </>
      )}
      {badge && kickBadge ? (
        <>
          <span role="status" aria-live="polite" className="sr-only">
            {wordLineText(kickBadge, (team) => teamOf(team)?.abbreviation).trim()}
          </span>
          <ReplayBadge
            scene={scene}
            time={time}
            size={size}
            scale={scale}
            colorOf={colorOf}
            fieldColorOf={fieldColorOf}
            parts={kickBadge}
            teamOf={teamOf}
            team={badge.team}
          />
        </>
      ) : null}
    </div>
  );
}
