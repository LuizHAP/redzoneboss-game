import type { HubKickoff } from '@endzone/shared/types/hub';

type Slot = { dayOffset: number; time: string };

const THURSDAY: Slot = { dayOffset: 0, time: '8:15 PM' };
const SUNDAY_NIGHT: Slot = { dayOffset: 3, time: '8:20 PM' };
const MONDAY_NIGHT: Slot = { dayOffset: 4, time: '8:15 PM' };

function sunday(time: string, count: number): Slot[] {
  return Array.from({ length: count }, () => ({ dayOffset: 3, time }));
}

export function slotsFor(gameCount: number): Slot[] {
  if (gameCount === 1) return sunday('6:30 PM', 1);
  if (gameCount === 2) return [...sunday('3:00 PM', 1), ...sunday('6:30 PM', 1)];
  const afternoon = gameCount - 3;
  const early = Math.ceil(afternoon * 0.6);
  const late = Math.ceil((afternoon - early) / 2);
  return [
    THURSDAY,
    ...sunday('1:00 PM', early),
    ...sunday('4:05 PM', afternoon - early - late),
    ...sunday('4:25 PM', late),
    SUNDAY_NIGHT,
    MONDAY_NIGHT,
  ];
}

export function kickoffOf(scheduledDate: string, slot: Slot): HubKickoff {
  const day = new Date(scheduledDate);
  day.setUTCDate(day.getUTCDate() + slot.dayOffset);
  return { date: day.toISOString().slice(0, 10), time: slot.time };
}
