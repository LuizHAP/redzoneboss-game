export function formatMoney(dollars: number): string {
  const sign = dollars < 0 ? '-' : '';
  return `${sign}$${(Math.abs(dollars) / 1_000_000).toFixed(2)}M`;
}

export function formatYears(years: number): string {
  return `${years} ${years === 1 ? 'yr' : 'yrs'}`;
}
