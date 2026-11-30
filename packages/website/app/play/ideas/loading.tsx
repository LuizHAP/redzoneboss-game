import { ideaMessages } from '@/lib/ideas/ideaMessages';

const ROWS = [70, 58, 46];

export default function IdeasLoading() {
  return (
    <div className="page">
      <main className="page-content mx-auto w-full max-w-[1040px]">
        <div role="status" aria-busy="true" className="rounded-lg border bg-card p-4 sm:p-5">
          <p className="mb-3 text-sm text-muted-foreground">{ideaMessages.loading}</p>
          {ROWS.map((width) => (
            <div key={width} className="flex gap-3 border-t py-2.5 first:border-t-0">
              <div className="h-[52px] w-[52px] shrink-0 rounded-lg bg-muted" />
              <div className="flex-1">
                <div className="mb-2 h-3.5 rounded bg-muted" style={{ width: `${width}%` }} />
                <div className="h-2.5 w-[92%] rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
