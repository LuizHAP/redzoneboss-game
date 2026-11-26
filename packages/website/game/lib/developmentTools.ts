// The tools that create, reset or end the league everyone shares work only in development, and
// only for admins.
export function developmentToolsEnabled(isAdmin: boolean): boolean {
  return isAdmin && process.env.NODE_ENV !== 'production';
}
