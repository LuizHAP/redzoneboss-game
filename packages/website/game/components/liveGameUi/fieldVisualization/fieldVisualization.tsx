import { HighlightReplay } from '../highlightReplay/highlightReplay';
import { DownAndDistanceBanner } from './components/downAndDistanceBanner/downAndDistanceBanner';
import { EndZone } from './components/endZone/endZone';
import { FieldLine } from './components/fieldLine/fieldLine';
import { FieldTurf } from './components/fieldTurf/fieldTurf';
import { RestingBall } from './components/restingBall/restingBall';
import type { FieldVisualizationProps } from './types';

import { useHighlightSequence } from '@game/hooks/useHighlightSequence/useHighlightSequence';
import { attacksRight, visualYardLine } from '@game/lib/gamePlay/fieldOrientation';
import { NO_HIGHLIGHTS } from '@game/lib/gamePlay/noHighlights';
import { replayedField } from '@game/lib/gamePlay/replayedField';
import { fieldColor } from '@game/lib/teamColor/fieldColor';
import { cn } from '@game/lib/utils';

/**
 * The live field, flat and seen from above: the end zones in each team's color, the line of
 * scrimmage and the first down, the ball, and the last play's replay; the down and distance under it.
 */
export function FieldVisualization({
  lineOfScrimmage,
  firstDownMarker,
  homeTeam,
  awayTeam,
  isHomePossession,
  down,
  distance,
  quarter,
  highlights = NO_HIGHLIGHTS,
  className,
}: FieldVisualizationProps) {
  const sequence = useHighlightSequence(highlights);
  const shown = replayedField(
    { quarter, lineOfScrimmage, firstDownMarker, isHomePossession },
    sequence
  );
  const homeOnLeft = attacksRight(true, shown.quarter);
  const offense = shown.isHomePossession ? homeTeam : awayTeam;
  const offenseColor = offense
    ? fieldColor(offense.primaryColor, offense.secondaryColor)
    : '#ffffff';
  const ballPosition = visualYardLine(shown.lineOfScrimmage, shown.isHomePossession, shown.quarter);
  const firstDownPosition =
    shown.firstDownMarker === null
      ? null
      : Math.min(
          100,
          Math.max(0, visualYardLine(shown.firstDownMarker, shown.isHomePossession, shown.quarter))
        );
  const showFirstDown =
    firstDownPosition !== null &&
    (attacksRight(shown.isHomePossession, shown.quarter)
      ? firstDownPosition > ballPosition
      : firstDownPosition < ballPosition);
  // A trail at rest stays only while the field keeps the side it was drawn on
  const { highlight } = sequence;
  const replayShown =
    highlight !== null &&
    (!sequence.resting || attacksRight(true, highlight.quarter) === homeOnLeft);

  return (
    // The room on top is for the high arcs of kicks and long passes
    <div className={cn('relative w-full pt-10', className)} data-testid="field-visualization">
      <div
        data-testid="field"
        className="relative h-[190px] [container-type:size] sm:h-[230px] lg:h-[260px]"
      >
        <div
          data-testid="field-turf"
          className="absolute inset-0 overflow-hidden rounded-lg border border-white/10"
          style={{ backgroundColor: '#2b6631' }}
        >
          <EndZone side="left" team={homeOnLeft ? homeTeam : awayTeam} />
          <EndZone side="right" team={homeOnLeft ? awayTeam : homeTeam} />
          <FieldTurf />
          <FieldLine position={ballPosition} color="#2f7bff" testId="line-of-scrimmage" />
          {showFirstDown && (
            <FieldLine position={firstDownPosition} color="#ffd60a" testId="first-down-line" />
          )}
          {!(replayShown && highlight.path && !sequence.resting) && (
            <RestingBall
              position={ballPosition}
              color={offenseColor}
              attacksRight={attacksRight(shown.isHomePossession, shown.quarter)}
            />
          )}
        </div>
        {replayShown && (
          <HighlightReplay sequence={sequence} homeTeam={homeTeam} awayTeam={awayTeam} />
        )}
      </div>
      <DownAndDistanceBanner
        offense={isHomePossession ? homeTeam : awayTeam}
        down={down}
        distance={distance}
        lineOfScrimmage={lineOfScrimmage}
      />
    </div>
  );
}
