import { yardsToEndzone } from './yardsToEndzone';

/** Where the ball is, seen from the offense: its own half up to the 49, the other half from the 50. */
export function fieldPositionLabel(lineOfScrimmage: number): string {
  return lineOfScrimmage < 50
    ? `Own ${Math.round(lineOfScrimmage)}`
    : `Opp ${Math.round(yardsToEndzone(lineOfScrimmage))}`;
}
