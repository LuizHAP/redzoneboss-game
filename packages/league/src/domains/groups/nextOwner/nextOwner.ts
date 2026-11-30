export function nextOwner(members: { userId: string; joinedAt: string }[]): string | null {
  const [first] = [...members].sort(
    (a, b) => a.joinedAt.localeCompare(b.joinedAt) || a.userId.localeCompare(b.userId)
  );
  return first?.userId ?? null;
}
