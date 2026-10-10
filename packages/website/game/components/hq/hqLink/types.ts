import type { gamePaths } from '@game/navigation/gamePaths';

export interface HqLinkProps {
  to: typeof gamePaths.roster | typeof gamePaths.schedule | typeof gamePaths.standings;
  label: string;
}
