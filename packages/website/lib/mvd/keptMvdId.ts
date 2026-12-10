import { isMvdCid } from './isMvdCid';

// conv.js is unpublished: these names are its observed behaviour, and this is the only file that knows them.
const MVD_STORAGE_NAME = 'mvd_cid';
const CONVERSION_SENT_NAME = 'rzb_mvd_conversion_sent';

function readStored(): string | null {
  try {
    return localStorage.getItem(MVD_STORAGE_NAME);
  } catch {
    return null;
  }
}

function readCookie(): string | null {
  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${MVD_STORAGE_NAME}=([^;]*)`));
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function hasKeptMvdId(): boolean {
  return isMvdCid(readStored()) || isMvdCid(readCookie());
}

export function forgetKeptMvdId(): void {
  try {
    localStorage.removeItem(MVD_STORAGE_NAME);
  } catch {
    // storage blocked: nothing to remove
  }
  try {
    document.cookie = `${MVD_STORAGE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
  } catch {
    // cookies blocked: nothing to remove
  }
}

export function wasMvdConversionSent(): boolean {
  try {
    return localStorage.getItem(CONVERSION_SENT_NAME) !== null;
  } catch {
    return false;
  }
}

export function rememberMvdConversionSent(): void {
  try {
    localStorage.setItem(CONVERSION_SENT_NAME, '1');
  } catch {
    // storage blocked: the kept id is already gone, so nothing re-sends from this page
  }
}
