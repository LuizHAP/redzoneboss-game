export const ADMIN_PATHS = {
  invites: '/admin/invites',
  partners: '/admin/partners',
  partnersImport: '/admin/partners/import',
  partnersQueue: '/admin/partners/queue',
  partnerApplications: '/admin/partners/applications',
  partnerLinks: '/admin/partners/links',
  flags: '/admin/flags',
  careers: '/admin/careers',
  ideas: '/admin/ideas',
} as const;

export function adminCareerPath(careerId: string): string {
  return `${ADMIN_PATHS.careers}/${encodeURIComponent(careerId)}`;
}
