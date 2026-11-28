import type { SeasonCardLine, SeasonCardText } from '@endzone/shared/types/seasonCard';

import { CARD_COLORS } from './cardColors';
import { textLine } from './textLine';

const LABEL = {
  fontFamily: 'Oswald',
  fontSize: 36,
  fontWeight: 500,
  letterSpacing: 2.88,
  color: CARD_COLORS.muted,
} as const;
const COLUMN = {
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  gap: 4,
  padding: '24px 28px',
  background: CARD_COLORS.block,
} as const;

function pointsLine(points: SeasonCardLine, label: SeasonCardLine) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
      {textLine(points, {
        fontFamily: 'Oswald',
        fontSize: 54,
        fontWeight: 700,
        lineHeight: 1.15,
        color: CARD_COLORS.white,
      })}
      {textLine(label, { ...LABEL, letterSpacing: 0 })}
    </div>
  );
}

// Satori has no CSS grid: the artboard's two columns are a flex row over the rule colour.
export function statsBlock(text: SeasonCardText) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 2,
        border: `2px solid ${CARD_COLORS.rule}`,
        borderRadius: 8,
        background: CARD_COLORS.rule,
        overflow: 'hidden',
      }}
    >
      <div style={COLUMN}>
        {textLine(text.recordLabel, LABEL)}
        {textLine(text.record, {
          fontFamily: 'Oswald',
          fontSize: 96,
          fontWeight: 700,
          lineHeight: 1,
          color: CARD_COLORS.white,
        })}
      </div>
      <div style={COLUMN}>
        {textLine(text.pointsLabel, LABEL)}
        {pointsLine(text.pointsFor, text.pointsForLabel)}
        {pointsLine(text.pointsAgainst, text.pointsAgainstLabel)}
      </div>
    </div>
  );
}
