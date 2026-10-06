/**
 * Yards from the line of scrimmage to the end zone the offense attacks. The live game's line
 * of scrimmage is the offense's own, 0 its goal line and 100 the other, whichever team has it.
 */
export function yardsToEndzone(lineOfScrimmage: number): number {
  return 100 - lineOfScrimmage;
}
