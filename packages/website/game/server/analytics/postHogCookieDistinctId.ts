// The browser SDK keeps its state in `ph_<key>_posthog`, a URI-encoded JSON whose `distinct_id` is
// the account id once the game identified the player.
export function postHogCookieDistinctId(
  cookieHeader: string | string[] | undefined,
  key: string
): string | undefined {
  if (cookieHeader === undefined) return undefined;
  const cookies = Array.isArray(cookieHeader) ? cookieHeader.join('; ') : cookieHeader;
  const name = `ph_${key}_posthog=`;
  const value = cookies
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(name))
    ?.slice(name.length);
  if (value === undefined) return undefined;
  try {
    const distinctId: unknown = JSON.parse(decodeURIComponent(value)).distinct_id;
    return typeof distinctId === 'string' && distinctId !== '' ? distinctId : undefined;
  } catch {
    return undefined;
  }
}
