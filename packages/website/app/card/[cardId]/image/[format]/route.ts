import { answerSeasonCardImage } from '@game/server/seasonCard/answerSeasonCardImage';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ cardId: string; format: string }> }
): Promise<Response> {
  // The CDN keys its copy on the whole address: a query would make a new render per value.
  const url = new URL(request.url);
  if (url.search !== '') {
    url.search = '';
    return Response.redirect(url, 308);
  }
  const { cardId, format } = await params;
  return answerSeasonCardImage(cardId, format);
}
