import { getOrdinalSuffix } from '@game/lib/gamePlay/getOrdinalSuffix';

export function divisionPositionLabel(
  position: number | null,
  conference: string,
  division: string
): string | null {
  if (position === null) return null;
  return `${position}${getOrdinalSuffix(position)} in ${conference} ${division}`;
}
