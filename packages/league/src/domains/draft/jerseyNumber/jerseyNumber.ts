const RANGES: Record<string, [number, number][]> = {
  QB: [[1, 19]],
  RB: [[20, 49]],
  FB: [[30, 49]],
  WR: [
    [10, 19],
    [80, 89],
  ],
  TE: [
    [80, 89],
    [40, 49],
  ],
  LT: [[60, 79]],
  LG: [[60, 79]],
  C: [[60, 79]],
  RG: [[60, 79]],
  RT: [[60, 79]],
  DE: [
    [90, 99],
    [50, 59],
  ],
  DT: [
    [90, 99],
    [70, 79],
  ],
  NT: [[90, 99]],
  OLB: [
    [50, 59],
    [90, 99],
  ],
  ILB: [[50, 59]],
  MLB: [[50, 59]],
  CB: [[20, 39]],
  FS: [[20, 39]],
  SS: [[20, 39]],
  K: [[1, 19]],
  P: [[1, 19]],
  LS: [[40, 59]],
};

export function freeNumber(position: string, taken: ReadonlySet<number>): number {
  for (const [low, high] of RANGES[position] ?? []) {
    for (let number = low; number <= high; number++) if (!taken.has(number)) return number;
  }
  for (let number = 1; number <= 99; number++) if (!taken.has(number)) return number;
  return 0;
}
