import { receiveProspectRound } from '@admin/server/prospects/receiveProspectRound';

export async function POST(request: Request): Promise<Response> {
  return receiveProspectRound(request);
}
