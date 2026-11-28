import { cleanAccountOrigin } from './readAccountOrigin';
import type { AccountOrigin } from './types';

export const ACCOUNT_ORIGIN_COOKIE = 'rzb_origin';
export const ACCOUNT_ORIGIN_MAX_AGE_SECONDS = 2_592_000;

export function encodeAccountOrigin(origin: AccountOrigin): string {
  return encodeURIComponent(JSON.stringify(origin));
}

export function decodeAccountOrigin(value: string | undefined): AccountOrigin | null {
  if (value === undefined) return null;
  try {
    // Next hands the server the cookie already decoded; the browser reads it as written.
    return cleanAccountOrigin(
      JSON.parse(value.startsWith('{') ? value : decodeURIComponent(value))
    );
  } catch {
    return null;
  }
}

export function hasAccountOriginCookie(): boolean {
  return document.cookie.split('; ').some((part) => part.startsWith(`${ACCOUNT_ORIGIN_COOKIE}=`));
}

export function keepFirstAccountOrigin(origin: AccountOrigin): void {
  if (hasAccountOriginCookie()) return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${ACCOUNT_ORIGIN_COOKIE}=${encodeAccountOrigin(origin)}; Path=/; Max-Age=${ACCOUNT_ORIGIN_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function forgetAccountOrigin(): void {
  document.cookie = `${ACCOUNT_ORIGIN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
