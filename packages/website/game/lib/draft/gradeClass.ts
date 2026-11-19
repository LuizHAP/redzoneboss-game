export function gradeClass(grade: string): string {
  switch (grade.charAt(0)) {
    case 'A':
      return 'bg-green-500/15 text-green-700 dark:text-green-400';
    case 'B':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-400';
    case 'C':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400';
    default:
      return 'bg-muted text-muted-foreground';
  }
}
