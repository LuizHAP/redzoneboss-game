import type { TeamMarkSize, TeamMarkTeam } from '../teamMark/types';

export interface TeamLabelProps {
  team: TeamMarkTeam;
  size?: Extract<TeamMarkSize, 'xs' | 'sm'>;
  className?: string;
  textClassName?: string;
}
