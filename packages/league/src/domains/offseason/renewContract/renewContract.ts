// A contract loses a year; one that runs out is renewed at the same salary until free agency
// exists, for fewer years the older the player.
export function renewContract(contractYears: number, age: number): number {
  const left = contractYears - 1;
  if (left > 0) return left;
  if (age <= 29) return 3;
  if (age <= 32) return 2;
  return 1;
}
