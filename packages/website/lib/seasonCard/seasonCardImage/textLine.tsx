import type { SeasonCardLine } from '@endzone/shared/types/seasonCard';

import type { CardStyle } from './types';

export function textLine(line: SeasonCardLine, style: CardStyle) {
  return (
    <span style={{ ...style, ...(line.uppercase ? { textTransform: 'uppercase' } : {}) }}>
      {line.text}
    </span>
  );
}
