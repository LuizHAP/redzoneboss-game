const shown = new Set<string>();

export function wasShown(readId: string): boolean {
  return shown.has(readId);
}

// StrictMode runs a fresh effect twice in a row; marking one macrotask later keeps that rerun fresh.
export function markShown(readId: string): void {
  setTimeout(() => shown.add(readId), 0);
}
