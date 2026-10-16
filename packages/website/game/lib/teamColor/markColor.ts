import { readableTeamColor } from './readableTeamColor';

/** WCAG's least contrast for what isn't text */
const SHOWS = 3;

/**
 * A team's color for a bar or a border on a panel: its own main color, lightened on a dark panel
 * or darkened on a light one only until it shows. Its second color was gold for GB and MIN, which
 * read as the highlight's amber.
 */
export function markColor(primaryColor: string, panel: string): string {
  return readableTeamColor(primaryColor, panel, 0, SHOWS);
}
