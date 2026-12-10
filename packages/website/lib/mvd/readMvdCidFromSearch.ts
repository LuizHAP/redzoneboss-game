import { isMvdCid } from './isMvdCid';
import { MVD_CID_PARAM } from './mvdConfig';

export function readMvdCidFromSearch(search: string): string | null {
  const values = new URLSearchParams(search).getAll(MVD_CID_PARAM);
  const [only] = values;
  return values.length === 1 && isMvdCid(only) ? only : null;
}
