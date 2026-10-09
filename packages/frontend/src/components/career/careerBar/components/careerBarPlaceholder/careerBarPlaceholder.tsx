export function CareerBarPlaceholder() {
  return (
    <div
      data-testid="career-bar-placeholder"
      aria-hidden="true"
      className="flex items-center gap-3 pb-1 pt-3 sm:py-2.5"
    >
      <div className="h-9 w-9 animate-pulse rounded-md bg-muted" />
      <div className="space-y-1.5">
        <div className="h-4 w-44 animate-pulse rounded bg-muted" />
        <div className="h-3 w-32 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
