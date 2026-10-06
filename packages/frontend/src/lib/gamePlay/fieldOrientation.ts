/** Teams switch ends every quarter: home attacks to the right in odd quarters, left in even. */
export function attacksRight(offenseIsHome: boolean, quarter: number): boolean {
  return offenseIsHome === (quarter % 2 === 1);
}

/** Where an offense's yard line (0 its goal line, 100 the other) falls on the drawn field. */
export function visualYardLine(yardLine: number, offenseIsHome: boolean, quarter: number): number {
  return attacksRight(offenseIsHome, quarter) ? yardLine : 100 - yardLine;
}
