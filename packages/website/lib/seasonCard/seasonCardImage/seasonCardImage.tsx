import type {
  SeasonCardFinish,
  SeasonCardFormat,
  SeasonCardText,
} from '@endzone/shared/types/seasonCard';
import type { ReactElement } from 'react';

import { SEASON_CARD_SIZES } from '../seasonCardFormats';
import { CARD_COLORS } from './cardColors';
import { formatLayout } from './formatLayout';
import { resultStyle } from './resultStyle';
import { statsBlock } from './statsBlock';
import { textLine } from './textLine';

const BACKGROUND = [
  'repeating-linear-gradient(90deg, transparent 0px, transparent 134px, rgba(255,255,255,0.04) 134px, rgba(255,255,255,0.04) 135px)',
  'radial-gradient(ellipse 80% 45% at 50% 108%, rgba(220,38,38,0.38), transparent 70%)',
].join(', ');

function header(text: SeasonCardText) {
  const mark = { fontFamily: 'Oswald', fontSize: 38, fontWeight: 700, letterSpacing: 2.28 };
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', height: 56, color: CARD_COLORS.white }}>
        <div style={{ display: 'flex', alignItems: 'center', paddingRight: 12 }}>
          {textLine(text.wordmark[0], mark)}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '0 14px',
            borderRadius: 6,
            background: CARD_COLORS.red,
            boxShadow: `inset 0 -6px 0 ${CARD_COLORS.amber}`,
          }}
        >
          {textLine(text.wordmark[1], mark)}
        </div>
      </div>
      {textLine(text.season, {
        fontFamily: 'Oswald',
        fontSize: 40,
        fontWeight: 600,
        letterSpacing: 5.6,
        color: CARD_COLORS.amber,
      })}
    </div>
  );
}

function ranking(text: SeasonCardText) {
  if (!text.ranking) {
    return null;
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 36, height: 4, background: CARD_COLORS.amber }} />
      {textLine(text.ranking, {
        fontFamily: 'Barlow',
        fontSize: 44,
        fontWeight: 600,
        color: CARD_COLORS.amber,
      })}
    </div>
  );
}

function footer(text: SeasonCardText) {
  const line = { fontFamily: 'Barlow', fontSize: 36, lineHeight: 1.2 } as const;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        borderTop: `2px solid ${CARD_COLORS.rule}`,
        paddingTop: 24,
      }}
    >
      {textLine(text.footer, { ...line, fontWeight: 400, color: CARD_COLORS.muted })}
      {textLine(text.site, { ...line, fontWeight: 700, color: CARD_COLORS.white })}
    </div>
  );
}

export function seasonCardImage(
  text: SeasonCardText,
  finish: SeasonCardFinish,
  format: SeasonCardFormat
): ReactElement {
  const result = resultStyle(finish, format);
  const layout = formatLayout(format);
  return (
    <div
      style={{
        ...SEASON_CARD_SIZES[format],
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: layout.padding,
        backgroundColor: CARD_COLORS.page,
        backgroundImage: BACKGROUND,
        color: CARD_COLORS.text,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 14,
          background: result.accent,
        }}
      />
      {header(text)}
      <div style={{ display: 'flex', flexDirection: 'column', gap: layout.gap }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {textLine(text.city, {
            fontFamily: 'Oswald',
            fontSize: 60,
            fontWeight: 600,
            lineHeight: 1.05,
            color: CARD_COLORS.white,
          })}
          {textLine(text.coach, {
            fontFamily: 'Barlow',
            fontSize: 44,
            fontWeight: 500,
            color: CARD_COLORS.muted,
          })}
        </div>
        {textLine(text.result, {
          fontFamily: 'Oswald',
          fontSize: result.fontSize,
          fontWeight: 700,
          lineHeight: 1.2,
          color: result.color,
        })}
        {statsBlock(text)}
        {ranking(text)}
      </div>
      {footer(text)}
    </div>
  );
}
