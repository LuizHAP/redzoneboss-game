import type { PlayoffBracketRead } from '@game/server/data/season/types';

export interface HqPageProps {
  bracket: PlayoffBracketRead | null;
}
