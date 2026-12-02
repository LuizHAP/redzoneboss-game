import { LEAGUE_MIN_WEEK_HOURS } from '@endzone/shared/constants/leagues';

import type { NextDeadlineInput } from './types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

interface Wall {
  year: number;
  month: number;
  day: number;
  minutes: number;
}

function wallOf(instant: number, timeZone: string): Wall {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(new Date(instant));
  const read = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    minutes: read('hour') * 60 + read('minute'),
  };
}

const wallAsUtc = (wall: Wall) => Date.UTC(wall.year, wall.month - 1, wall.day, 0, wall.minutes);

function offsetAt(instant: number, timeZone: string): number {
  const floored = Math.floor(instant / MINUTE) * MINUTE;
  return wallAsUtc(wallOf(floored, timeZone)) - floored;
}

function instantOf(wall: Wall, timeZone: string): number {
  const guess = wallAsUtc(wall);
  const valid = [-DAY, DAY]
    .map((shift) => guess - offsetAt(guess + shift, timeZone))
    .filter((instant) => wallAsUtc(wallOf(instant, timeZone)) === guess);
  if (valid.length > 0) return Math.min(...valid);

  let low = guess - offsetAt(guess - DAY, timeZone);
  let high = guess - offsetAt(guess + DAY, timeZone);
  if (low > high) [low, high] = [high, low];
  const after = offsetAt(high, timeZone);
  while (high - low > MINUTE) {
    const middle = Math.floor((low + high) / 2 / MINUTE) * MINUTE;
    if (offsetAt(middle, timeZone) === after) high = middle;
    else low = middle;
  }
  return high;
}

export function nextDeadline({ openedAt, minutesOfDay, timeZone }: NextDeadlineInput): Date {
  const earliest = openedAt.getTime() + LEAGUE_MIN_WEEK_HOURS * 60 * MINUTE;
  const first = wallOf(earliest, timeZone);
  for (let days = 0; days < 3; days++) {
    const date = new Date(Date.UTC(first.year, first.month - 1, first.day + days));
    const instant = instantOf(
      {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        minutes: minutesOfDay,
      },
      timeZone
    );
    if (instant >= earliest) return new Date(instant);
  }
  throw new Error('no deadline found within three days');
}
