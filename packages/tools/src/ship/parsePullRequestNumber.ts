export function parsePullRequestNumber(argument: string | undefined): number | undefined {
  if (argument === undefined || !/^[1-9]\d*$/.test(argument)) return undefined;
  const number = Number(argument);
  return Number.isSafeInteger(number) ? number : undefined;
}
