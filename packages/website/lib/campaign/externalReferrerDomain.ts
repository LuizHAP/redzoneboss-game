const HOST = /^[a-z0-9.-]{1,253}$/;
// An address by IP names a machine, not a site; IPv6 hosts already fail HOST for their brackets.
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const OWN_DOMAINS = ['redzoneboss.com', 'localhost'];

function hostOf(address: string): string | null {
  try {
    const url = new URL(address);
    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.hostname.toLowerCase()
      : null;
  } catch {
    return null;
  }
}

function isOwn(host: string, ownHost: string): boolean {
  const own = ownHost.toLowerCase().split(':')[0];
  return [own, ...OWN_DOMAINS].some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isHostName(value: string): boolean {
  return HOST.test(value) && !IPV4.test(value);
}

export function externalReferrerDomain(referrer: string, ownHost: string): string | null {
  const host = hostOf(referrer);
  if (host === null || !isHostName(host) || isOwn(host, ownHost)) return null;
  return host;
}
