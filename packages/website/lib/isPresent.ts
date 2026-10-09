// Same test as `value || fallback` on strings: undefined, null and '' all count as missing.
export function isPresent(value: string | null | undefined): value is string {
  return value !== undefined && value !== null && value !== '';
}
