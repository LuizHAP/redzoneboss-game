export function highlightColumns(count: number): string {
  if (count <= 1) return 'grid grid-cols-1 gap-4 min-[760px]:grid-cols-[minmax(0,380px)]';
  if (count === 2) {
    return 'grid grid-cols-1 gap-4 min-[760px]:grid-cols-[repeat(2,minmax(0,380px))]';
  }
  return 'grid grid-cols-1 gap-4 min-[760px]:grid-cols-3';
}
