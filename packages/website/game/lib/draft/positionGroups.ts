export const POSITION_GROUPS: Record<string, readonly string[] | null> = {
  All: null,
  QB: ['QB'],
  RB: ['RB', 'FB'],
  WR: ['WR'],
  TE: ['TE'],
  OL: ['LT', 'LG', 'C', 'RG', 'RT'],
  DL: ['DE', 'DT', 'NT'],
  LB: ['OLB', 'ILB', 'MLB'],
  DB: ['CB', 'FS', 'SS'],
  ST: ['K', 'P', 'LS'],
};

export function inGroup(group: string, position: string): boolean {
  const positions = POSITION_GROUPS[group] ?? null;
  return positions === null || positions.includes(position);
}
