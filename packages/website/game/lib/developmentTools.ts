// The tools that create, reset or end the league everyone shares work only in development.
export function developmentToolsEnabled(): boolean {
  return process.env.NODE_ENV !== 'production';
}
