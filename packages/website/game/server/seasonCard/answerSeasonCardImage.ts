import 'server-only';

import { readPublicSeasonCard } from '@game/server/data/seasonCard/readPublicSeasonCard';

import { renderSeasonCardImage } from '@/lib/seasonCard/renderSeasonCardImage';
import { readSeasonCardFormat } from '@/lib/seasonCard/seasonCardFormats';

export async function answerSeasonCardImage(cardId: string, format: string): Promise<Response> {
  const size = readSeasonCardFormat(format);
  const card = size === null ? null : await readPublicSeasonCard(cardId);
  if (size === null || card === null) {
    return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
  }
  return renderSeasonCardImage(card.facts, size);
}
