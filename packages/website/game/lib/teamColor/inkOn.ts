import { contrastRatio } from './readableTeamColor';

const DARK_INK = '#0f0505';

/** White or a near black, whichever reads better on `background`: text laid on a team's color. */
export function inkOn(background: string): string {
  return contrastRatio('#ffffff', background) >= contrastRatio(DARK_INK, background)
    ? '#ffffff'
    : DARK_INK;
}
