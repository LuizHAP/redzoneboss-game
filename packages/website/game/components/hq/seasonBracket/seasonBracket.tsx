import type { SeasonBracketProps } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { BracketGrid } from '@game/components/schedule/bracketGrid/bracketGrid';

export function SeasonBracket({ bracket, teamId }: SeasonBracketProps) {
  return (
    <HqBlock title="Playoff bracket" bodyClassName="p-0">
      <BracketGrid bracket={bracket} userTeamId={teamId} />
    </HqBlock>
  );
}
