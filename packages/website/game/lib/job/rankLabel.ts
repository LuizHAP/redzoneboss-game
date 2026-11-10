import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';

export function rankLabel(rank: number): string {
  return `${rank}${getOrdinalSuffix(rank)}`;
}
