import { createGameSchema } from '@endzone/shared/schemas';

export function readRecapWeek(value: unknown): number | undefined {
  const week = createGameSchema.shape.week.safeParse(Number(value));
  return week.success ? week.data : undefined;
}
