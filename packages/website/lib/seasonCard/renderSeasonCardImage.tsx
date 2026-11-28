import type { SeasonCardFacts, SeasonCardFormat } from '@endzone/shared/types/seasonCard';
import { seasonCardText } from '@endzone/shared/utils/seasonCardText';
import { ImageResponse } from 'next/og';

import { loadSeasonCardFonts } from './seasonCardFonts';
import { SEASON_CARD_SIZES } from './seasonCardFormats';
import { seasonCardImage } from './seasonCardImage/seasonCardImage';

// The CDN keeps a copy at most five minutes, so a deleted card's image does not outlive that;
// browsers revalidate every time.
const IMAGE_HEADERS = {
  'cache-control': 'public, max-age=0, s-maxage=300',
  'x-robots-tag': 'noindex',
};

export async function renderSeasonCardImage(
  facts: SeasonCardFacts,
  format: SeasonCardFormat
): Promise<ImageResponse> {
  const tree = seasonCardImage(seasonCardText(facts), facts.finish, format);
  return new ImageResponse(tree, {
    ...SEASON_CARD_SIZES[format],
    fonts: await loadSeasonCardFonts(),
    headers: IMAGE_HEADERS,
  });
}
