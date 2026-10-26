import { receiveStatusChange } from '@admin/server/prospects/receiveStatusChange';

export async function POST(request: Request): Promise<Response> {
  return receiveStatusChange(request);
}
