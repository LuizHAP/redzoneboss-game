export interface DivisionOrderRow {
  wins?: number | null;
  pointsFor?: number | null;
  pointsAgainst?: number | null;
}

function pointDifferential(row: DivisionOrderRow): number {
  return (row.pointsFor ?? 0) - (row.pointsAgainst ?? 0);
}

/** The Standings screen's division order: wins, then point differential, then input order. */
export function divisionOrder(a: DivisionOrderRow, b: DivisionOrderRow): number {
  const winsA = a.wins ?? 0;
  const winsB = b.wins ?? 0;
  if (winsB !== winsA) return winsB - winsA;
  return pointDifferential(b) - pointDifferential(a);
}
