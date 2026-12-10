import { MVD_CID_PARAM } from './mvdConfig';

export function appendMvdCid(path: string, cid: string): string {
  const url = new URL(path, 'https://redzoneboss.invalid');
  url.searchParams.set(MVD_CID_PARAM, cid);
  return `${url.pathname}${url.search}${url.hash}`;
}
