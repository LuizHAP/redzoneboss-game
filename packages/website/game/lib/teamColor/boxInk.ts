import { inkOn } from './inkOn';
import { contrastRatio } from './readableTeamColor';

const READABLE = 4.5;

/** The text in a team's box: its second color when that reads on the first, as the design draws CHI. */
export function boxInk(primary: string, secondary: string): string {
  return contrastRatio(secondary, primary) >= READABLE ? secondary : inkOn(primary);
}
