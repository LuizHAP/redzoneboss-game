// Short addresses for the link field of each social profile, so the bio shows redzoneboss.com/x
// instead of a long address full of UTM values.
export const SHORT_LINKS = {
  '/x': 'x',
  '/ig': 'instagram',
} as const;

export function shortLinkRedirects() {
  return Object.entries(SHORT_LINKS).map(([source, utmSource]) => ({
    source,
    destination: `/?${new URLSearchParams({
      utm_source: utmSource,
      utm_medium: 'social',
      utm_campaign: 'perfil',
    })}`,
    // A permanent redirect stays cached in the browser, and these values change with the campaign.
    permanent: false,
  }));
}
