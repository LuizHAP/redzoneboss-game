import type { HubPlayoffSeed } from '@endzone/shared/types/hub';
import type { PlayoffFinish, PlayoffRound } from '@endzone/shared/types/season';

const SHORT: Record<PlayoffFinish, string> = {
  wild_card: 'WC',
  divisional: 'DIV',
  conference: 'CONF',
  super_bowl: 'SB',
  champion: 'Champion',
};

export function playoffStatus(row: HubPlayoffSeed, round: PlayoffRound): string {
  if (row.finish !== null)
    return row.finish === 'champion' ? 'Champion' : `Out · ${SHORT[row.finish]}`;
  return round === 'wild_card' && row.seed === 1 ? 'Bye' : 'Alive';
}
