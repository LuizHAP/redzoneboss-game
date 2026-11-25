export const sha = (n: number): string => n.toString(16).padStart(40, '0');

export function mainHistory(subjects: string[]) {
  return subjects.map((subject, i) => ({ sha: sha(i + 1), subject }));
}
