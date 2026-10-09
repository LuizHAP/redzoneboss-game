// The strength comes from --team-tint so each theme can set its own with a class.
export function teamTint(color: string): string {
  return `linear-gradient(100deg, color-mix(in srgb, ${color} var(--team-tint, 30%), transparent) 0%, transparent 70%)`;
}
export const TEAM_TINT_CLASS = '[--team-tint:16%] dark:[--team-tint:45%]';
