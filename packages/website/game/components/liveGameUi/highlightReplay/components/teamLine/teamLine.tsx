import * as React from 'react';

import { TeamLogo } from './components/teamLogo/teamLogo';
import type { TeamLineProps } from './types';

/** A badge's or big word's line, each team as its logo, or in letters without one. */
export function TeamLine({ parts, teamOf }: TeamLineProps) {
  return (
    <>
      {parts.map((part, index) => {
        if (typeof part === 'string') return <React.Fragment key={index}>{part}</React.Fragment>;
        const team = teamOf(part.team);
        return team ? <TeamLogo key={`${index}-${team.id}`} team={team} /> : null;
      })}
    </>
  );
}
