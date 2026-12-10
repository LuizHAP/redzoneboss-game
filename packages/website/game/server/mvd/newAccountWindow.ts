export const MVD_CONVERSION_WINDOW_MS = 24 * 60 * 60 * 1000;

// A negative age counts as inside: the database and the server clocks can disagree by a little.
export function isWithinNewAccountWindow(signupCountedAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - signupCountedAt.getTime() < MVD_CONVERSION_WINDOW_MS;
}
