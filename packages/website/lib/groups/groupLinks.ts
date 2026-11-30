export function groupInvitePath(code: string): string {
  return `/group/${code}`;
}

export function groupInviteUrl(origin: string, code: string, groupId: string): string {
  const query = new URLSearchParams({
    utm_source: 'group',
    utm_medium: 'invite',
    utm_campaign: groupId,
  });
  return `${origin}${groupInvitePath(code)}?${query.toString()}`;
}
