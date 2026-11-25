const TRACKING_PARAM = /^(utm_[a-z]+|fbclid|gclid|igshid|ref|ref_src|si)$/i;

/**
 * The key two links to the same place share: lower-case host without "www.", no tracking
 * parameters, no fragment, no trailing slash. Null when the text is not an http(s) link.
 */
export function normalizeProspectUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const kept = [...url.searchParams.entries()]
    .filter(([name]) => !TRACKING_PARAM.test(name))
    .sort(([a], [b]) => a.localeCompare(b));
  const query = new URLSearchParams(kept).toString();
  const path = url.pathname.replace(/\/+$/, '');
  return `${host}${path}${query ? `?${query}` : ''}`;
}

/** A handle for a prospect off X: lower-case letters, digits, "_" and "-", at most 60. */
export function prospectSlug(channel: string, name: string): string {
  const base = `${channel}-${name}`
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.slice(0, 60).replace(/-+$/, '');
}
