import * as React from 'react';

import { BigWord } from '../../../highlightReplay/components/bigWord/bigWord';

import { useElementSize } from '@game/hooks/useElementSize/useElementSize';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { useReplayClock } from '@game/hooks/useReplayClock/useReplayClock';
import { replayColorsOf } from '@game/lib/gamePlay/replayColors';
import { REPLAY_FALLBACK_SIZE, replayScaleOf } from '@game/lib/gamePlay/replayFieldSize';
import { replayMsOf } from '@game/lib/gamePlay/replayLength';
import { replaySceneOf } from '@game/lib/gamePlay/replayScene';
import type { TeamSide } from '@game/lib/gamePlay/replayTypes';
import { stillSceneOf } from '@game/lib/gamePlay/stillScene';
import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';
import { wordLineText } from '@game/lib/gamePlay/wordLineText';

export interface SketchBigWordProps {
  highlight: FieldHighlight;
  homeTeam: TeamInfo | null;
  awayTeam: TeamInfo | null;
}

/** A big moment's word over a play drawn with its players, on the ball-only replay's clock. */
export function SketchBigWord({ highlight, homeTeam, awayTeam }: SketchBigWordProps) {
  const [ref, size] = useElementSize<HTMLDivElement>(REPLAY_FALLBACK_SIZE);
  const still = usePrefersReducedMotion();
  const time = useReplayClock(replayMsOf(highlight), still);
  const word = React.useMemo(() => {
    const scene = replaySceneOf(highlight);
    return (still ? stillSceneOf(scene) : scene).word;
  }, [highlight, still]);
  const { teamOf } = replayColorsOf(homeTeam, awayTeam);
  const abbreviationOf = (team: TeamSide) => teamOf(team)?.abbreviation;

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
            scale={replayScaleOf(size)}
            team={teamOf(word.team)}
            line={word.line ? wordLineText(word.line, abbreviationOf) : null}
          />
        </>
      )}
    </div>
  );
}
