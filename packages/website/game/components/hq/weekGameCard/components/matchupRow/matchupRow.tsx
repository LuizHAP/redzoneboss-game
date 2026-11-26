import type { MatchupRowProps } from './types';
import { TeamColumn } from '../teamColumn/teamColumn';

export function MatchupRow({ game, center }: MatchupRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 lg:gap-3">
      <TeamColumn side={game.away} label="Away" />
      <div className="flex flex-col items-center px-1">{center}</div>
      <TeamColumn side={game.home} label="Home" />
    </div>
  );
}
