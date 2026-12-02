const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const TIME_ZONE_MAX_LENGTH = 64;

export function parseDeadlineTime(input: string): number | null {
  const match = TIME_PATTERN.exec(input);
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function formatDeadlineTime(minutes: number): string {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0');
  return `${hours}:${String(minutes % 60).padStart(2, '0')}`;
}

export function isTimeZone(name: string): boolean {
  if (name.length === 0 || name.length > TIME_ZONE_MAX_LENGTH) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}
